
import { useCallback, useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "purchaseId", label: "Purchase ID" },
    { value: "purchaseDate", label: "Purchase Date" },
    { value: "invoiceNumber", label: "Invoice Number" },
    { value: "supplierName", label: "Supplier" },
    { value: "totalAmount", label: "Total Amount" },
    { value: "paymentStatus", label: "Payment Status" },
    { value: "status", label: "Status" },
];

const getPurchaseItems = (purchase) =>
    Array.isArray(purchase?.purchaseItems)
        ? purchase.purchaseItems
        : Array.isArray(purchase?.items)
            ? purchase.items
            : [];

const calculateItemTotal = (item) => {
    const total = Number(item?.quantity || 0) * Number(item?.unitPrice || 0);
    return Number.isFinite(total) ? total : 0;
};

const calculatePurchaseTotal = (purchase) => {
    if (
        purchase?.totalAmount !== null &&
        purchase?.totalAmount !== undefined &&
        purchase?.totalAmount !== ""
    ) {
        return Number(purchase.totalAmount) || 0;
    }

    return getPurchaseItems(purchase).reduce(
        (total, item) => total + calculateItemTotal(item),
        0
    );
};

const formatCurrency = (value) =>
    `INR ${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB");
};

const getDateInputValue = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getSupplierName = (purchase) =>
    purchase?.supplierName ||
    purchase?.supplier?.supplierName ||
    "-";

const formatPaymentStatus = (value) => {
    if (value === "PENDING") return "SKCP-PENDING";
    if (value === "PAID") return "SKCP-PAID";
    return value || "-";
};

const safePdfFileName = (value) =>
    String(value || "").replace(/[<>:"/\\|?*]/g, "_").replace(/\s+/g, "-");

const getTodayDate = () => new Date();

const getTodayFileDate = () => {
    const date = getTodayDate();

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
};

const loadPdfLogo = async () => {
    const response = await fetch("/assets/skcp-logo.png");

    if (!response.ok) {
        throw new Error("Unable to load company logo.");
    }

    const blob = await response.blob();

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read company logo."));

        reader.readAsDataURL(blob);
    });
};

const drawPdfTable = (doc, rows, columns, widths, startY) => {
    const left = 14;
    const headerHeight = 9;
    const rowHeight = 8;
    const tableWidth = widths.reduce((total, width) => total + width, 0);

    let y = startY;

    const drawHeader = () => {
        doc.setFillColor(230, 230, 230);
        doc.rect(left, y, tableWidth, headerHeight, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);

        let x = left;

        columns.forEach((column, index) => {
            doc.rect(x, y, widths[index], headerHeight);

            doc.text(
                String(column).substring(0, 35),
                x + 1.5,
                y + 5.8
            );

            x += widths[index];
        });

        y += headerHeight;
    };

    drawHeader();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);

    rows.forEach((row) => {
        if (y + rowHeight > 282) {
            doc.addPage();
            y = 14;
            drawHeader();

            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
        }

        let x = left;

        row.forEach((value, index) => {
            doc.rect(x, y, widths[index], rowHeight);

            const text = String(value ?? "-").substring(0, 35);

            doc.text(text, x + 1.5, y + 5.2);

            x += widths[index];
        });

        y += rowHeight;
    });

    return y;
};

export default function PurchaseList({ onAdd, onView, onEdit }) {
    const [purchases, setPurchases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [sortKey, setSortKey] = useState("purchaseId");
    const [sortDirection, setSortDirection] = useState("desc");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deletingPurchaseId, setDeletingPurchaseId] = useState(null);

    const [toast, setToast] = useState("");

    const fetchPurchases = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/purchases");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setPurchases(records);
        } catch (err) {
            setError(err?.message || "Unable to load purchase records.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPurchases();
    }, [fetchPurchases]);

    const filteredPurchases = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return purchases.filter((purchase) => {
            const matchesKeyword =
                !keyword ||
                [
                    purchase.purchaseId,
                    purchase.invoiceNumber,
                    getSupplierName(purchase),
                    purchase.paymentStatus,
                    purchase.status,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const purchaseDate = getDateInputValue(purchase.purchaseDate);

            const matchesFromDate =
                !fromDate || (purchaseDate && purchaseDate >= fromDate);

            const matchesToDate =
                !toDate || (purchaseDate && purchaseDate <= toDate);

            return (
                matchesKeyword &&
                matchesFromDate &&
                matchesToDate
            );
        });
    }, [purchases, searchKeyword, fromDate, toDate]);

    const sortedPurchases = useMemo(() => {
        return [...filteredPurchases].sort((a, b) => {
            let first;
            let second;

            if (sortKey === "supplierName") {
                first = getSupplierName(a);
                second = getSupplierName(b);
            } else if (sortKey === "totalAmount") {
                first = calculatePurchaseTotal(a);
                second = calculatePurchaseTotal(b);
            } else {
                first = a?.[sortKey];
                second = b?.[sortKey];
            }

            let comparison;

            if (
                sortKey === "purchaseId" ||
                sortKey === "totalAmount"
            ) {
                comparison = Number(first || 0) - Number(second || 0);
            } else if (sortKey === "purchaseDate") {
                comparison =
                    new Date(first || 0).getTime() -
                    new Date(second || 0).getTime();
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    undefined,
                    {
                        numeric: true,
                        sensitivity: "base",
                    }
                );
            }

            return sortDirection === "asc"
                ? comparison
                : -comparison;
        });
    }, [filteredPurchases, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(sortedPurchases.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedPurchases = sortedPurchases.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        fromDate,
        toDate,
        sortKey,
        sortDirection,
        pageSize,
    ]);

    const handleClearFilters = () => {
        setSearchKeyword("");
        setFromDate("");
        setToDate("");
        setCurrentPage(1);
    };

    const handlePageSizeChange = (newPageSize) => {
        setPageSize(Number(newPageSize));
        setCurrentPage(1);
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    const handleDelete = async () => {
        if (!deleteTarget || deletingPurchaseId !== null) return;

        const purchaseId = deleteTarget.purchaseId;

        setDeletingPurchaseId(purchaseId);

        try {
            await apiDelete(`/api/purchases/${purchaseId}`);

            setPurchases((previous) =>
                previous.map((purchase) =>
                    String(purchase.purchaseId) === String(purchaseId)
                        ? { ...purchase, status: "INACTIVE" }
                        : purchase
                )
            );

            setDeleteTarget(null);
            setToast("Purchase deleted successfully.");
        } catch (err) {
            setToast(
                err?.message || "Unable to delete purchase record."
            );
        } finally {
            setDeletingPurchaseId(null);
        }
    };

    const handleDownloadPdf = async () => {
        try {
            const doc = new jsPDF("p", "mm", "a4");

            try {
                const logo = await loadPdfLogo();
                doc.addImage(logo, "PNG", 14, 10, 20, 20);
            } catch (logoError) {
                console.warn("Purchase PDF logo unavailable:", logoError);
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(13);
            doc.text("SHREE KUNDODARI CEMENT PRODUCTS", 46, 17);

            doc.setFontSize(11);
            doc.text("SKCP Purchase List", 46, 24);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.text(`Generated: ${formatDate(getTodayDate())}`, 46, 30);

            let startY = 40;

            const activeFilters = [];

            if (searchKeyword.trim()) {
                activeFilters.push(`Search: ${searchKeyword.trim()}`);
            }

            if (fromDate) {
                activeFilters.push(`From: ${formatDate(fromDate)}`);
            }

            if (toDate) {
                activeFilters.push(`To: ${formatDate(toDate)}`);
            }

            if (activeFilters.length > 0) {
                doc.setFontSize(8);
                doc.text(
                    `Filters: ${activeFilters.join(" | ")}`,
                    14,
                    startY
                );

                startY += 7;
            }

            const rows = sortedPurchases.map((purchase) => [
                purchase.purchaseId ?? "-",
                formatDate(purchase.purchaseDate),
                purchase.invoiceNumber || "-",
                getSupplierName(purchase),
                formatCurrency(calculatePurchaseTotal(purchase)),
                formatPaymentStatus(purchase.paymentStatus),
                purchase.status || "-",
            ]);

            if (rows.length === 0) {
                doc.setFontSize(10);
                doc.text("No purchase records found.", 14, startY + 8);
            } else {
                startY = drawPdfTable(
                    doc,
                    rows,
                    [
                        "ID",
                        "DATE",
                        "INVOICE",
                        "SUPPLIER",
                        "TOTAL",
                        "PAYMENT",
                        "STATUS",
                    ],
                    [7, 23, 45, 35, 25, 28, 20],
                    startY
                );
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(9);

            if (startY + 8 > 282) {
                doc.addPage();
                startY = 14;
            }

            doc.text(
                `Total Records: ${sortedPurchases.length}`,
                14,
                startY + 8
            );

            doc.save(
                `SKCP_Purchase_List_${getTodayFileDate()}.pdf`
            );
        } catch (err) {
            console.error("Purchase PDF generation failed:", err);
            setToast("Unable to generate purchase PDF.");
        }
    };

    const hasActiveFilters =
        Boolean(searchKeyword.trim()) ||
        Boolean(fromDate) ||
        Boolean(toDate);

    return (
        <div className="mobile-purchase-page">
            <div className="mobile-purchase-page-header">
                <div>
                    <h2>Purchases</h2>
                    <p>Manage purchase records</p>
                </div>

                <button
                    type="button"
                    className="mobile-purchase-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <div className="mobile-purchase-toolbar">
                <div className="mobile-purchase-filter-heading">
                    <span>Search Purchases</span>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            className="mobile-purchase-clear-filter"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <input
                    className="mobile-purchase-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, invoice, supplier, status..."
                />

                <div className="mobile-purchase-date-filters">
                    <div>
                        <label htmlFor="purchase-from-date">
                            From Date
                        </label>

                        <input
                            id="purchase-from-date"
                            type="date"
                            value={fromDate}
                            max={toDate || undefined}
                            onChange={(event) =>
                                setFromDate(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="purchase-to-date">
                            To Date
                        </label>

                        <input
                            id="purchase-to-date"
                            type="date"
                            value={toDate}
                            min={fromDate || undefined}
                            onChange={(event) =>
                                setToDate(event.target.value)
                            }
                        />
                    </div>
                </div>

                <div className="mobile-purchase-sort-row">
                    <label htmlFor="purchase-sort">
                        Sort by
                    </label>

                    <select
                        id="purchase-sort"
                        value={sortKey}
                        onChange={(event) =>
                            setSortKey(event.target.value)
                        }
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="mobile-purchase-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={`Sort ${
                            sortDirection === "asc"
                                ? "descending"
                                : "ascending"
                        }`}
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                </div>
            </div>

            <div className="mobile-purchase-pdf-row">
                <button
                    type="button"
                    className="mobile-purchase-pdf-button"
                    onClick={handleDownloadPdf}
                    disabled={loading || sortedPurchases.length === 0}
                >
                    Download Purchase List PDF
                </button>
            </div>

            {error && (
                <div className="mobile-purchase-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={fetchPurchases}
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-purchase-state">
                    Loading purchase records...
                </div>
            ) : paginatedPurchases.length === 0 ? (
                <div className="mobile-purchase-empty">
                    <div>🧾</div>

                    <strong>
                        {hasActiveFilters
                            ? "No matching purchases found"
                            : "No purchase records found"}
                    </strong>

                    <p>
                        {hasActiveFilters
                            ? "Try changing your search or date filters."
                            : "Add a purchase record to get started."}
                    </p>

                    {!hasActiveFilters && (
                        <button
                            type="button"
                            onClick={onAdd}
                        >
                            + Add Purchase
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-purchase-results">
                        {paginatedPurchases.map((purchase) => {
                            const status = String(
                                purchase.status || ""
                            ).toUpperCase();

                            const paymentStatus = String(
                                purchase.paymentStatus || ""
                            ).toUpperCase();

                            const isDeleting =
                                String(deletingPurchaseId) ===
                                String(purchase.purchaseId);

                            return (
                                <article
                                    className="mobile-purchase-card"
                                    key={purchase.purchaseId}
                                >
                                    <div className="mobile-purchase-card-heading">
                                        <div className="mobile-purchase-identity">
                                            <div className="mobile-purchase-avatar">
                                                🧾
                                            </div>

                                            <div className="mobile-purchase-identity-text">
                                                <strong>
                                                    {purchase.invoiceNumber || "Purchase"}
                                                </strong>

                                                <span>
                                                    ID: {purchase.purchaseId ?? "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-purchase-status ${
                                                status === "ACTIVE"
                                                    ? "is-active"
                                                    : status === "INACTIVE"
                                                        ? "is-inactive"
                                                        : "is-unknown"
                                            }`}
                                        >
                                            {status || "UNKNOWN"}
                                        </span>
                                    </div>

                                    <div className="mobile-purchase-card-details">
                                        <div>
                                            <span>Purchase Date</span>
                                            <strong>
                                                {formatDate(purchase.purchaseDate)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Supplier</span>
                                            <strong>
                                                {getSupplierName(purchase)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Total Amount</span>
                                            <strong>
                                                {formatCurrency(
                                                    calculatePurchaseTotal(purchase)
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Payment Status</span>

                                            <strong
                                                className={`mobile-purchase-payment ${
                                                    paymentStatus === "PAID"
                                                        ? "is-paid"
                                                        : paymentStatus === "PENDING"
                                                            ? "is-pending"
                                                            : ""
                                                }`}
                                            >
                                                {formatPaymentStatus(
                                                    purchase.paymentStatus
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-purchase-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(purchase)}
                                            disabled={isDeleting}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit(purchase)}
                                            disabled={isDeleting}
                                        >
                                            Edit
                                        </button>

                                        {status === "ACTIVE" ? (
                                            <button
                                                type="button"
                                                className="delete"
                                                onClick={() =>
                                                    setDeleteTarget(purchase)
                                                }
                                                disabled={isDeleting}
                                            >
                                                Delete
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <MobilePagination
                        totalRecords={sortedPurchases.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-purchase-total">
                {sortedPurchases.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete Purchase"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete this purchase? ${
                              deleteTarget.invoiceNumber ||
                              `Purchase #${deleteTarget.purchaseId}`
                          }`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deletingPurchaseId !== null}
                danger
            />

            {toast && (
                <div className="mobile-purchase-toast">
                    <span>{toast}</span>

                    <button
                        type="button"
                        onClick={() => setToast("")}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
}
