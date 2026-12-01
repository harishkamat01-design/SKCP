
import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";

const APPROVED_MATERIALS = [
    "Cement",
    "Sand",
    "Water",
    "Hardner",
    "Jelly",
    "Fly Ash",
];

const normalizeMaterialName = (name) => {
    const value = String(name || "").trim();

    if (value.toLowerCase() === "hardener") {
        return "Hardner";
    }

    return value;
};

const getStockId = (stock) =>
    stock?.rawMaterialStockId ??
    stock?.raw_material_stock_id ??
    stock?.id;

const getMaterialName = (stock) =>
    normalizeMaterialName(
        stock?.rawMaterial?.materialName ??
        stock?.rawMaterial?.name ??
        stock?.materialName ??
        stock?.rawMaterialName ??
        ""
    );

const getStockDate = (stock) =>
    stock?.stockDate ??
    stock?.stock_date ??
    "";

const getRecordStatus = (stock) =>
    String(stock?.recordStatus ?? stock?.status ?? "ACTIVE").toUpperCase();

const getCurrentStock = (stock) =>
    Number(
        stock?.currentStockLevel ??
        stock?.current_stock_level ??
        0
    );

const getMinimumStock = (stock) => {
    const value =
        stock?.minimumStockLevel ??
        stock?.minimum_stock_level;

    return value === null || value === undefined || value === ""
        ? null
        : Number(value);
};

const getUnit = (stock) =>
    stock?.unit ??
    stock?.rawMaterial?.unit ??
    stock?.unitOfMeasurement ??
    "—";

const getStockStatus = (stock) => {
    const minimum = getMinimumStock(stock);

    if (minimum === null || Number.isNaN(minimum)) {
        return "Not Set";
    }

    return getCurrentStock(stock) <= minimum
        ? "Low Stock"
        : "In Stock";
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getResponseRecords = (response) => {
    const body = response?.data ?? response;

    if (Array.isArray(body)) return body;
    if (Array.isArray(body?.data)) return body.data;
    if (Array.isArray(body?.content)) return body.content;
    if (Array.isArray(body?.data?.content)) return body.data.content;

    return [];
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

export default function RawMaterialStockList({
    onAdd,
    onView,
    onEdit,
}) {
    const [stocks, setStocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [materialFilter, setMaterialFilter] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [sortKey, setSortKey] = useState("rawMaterialStockId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState("");

    const fetchStocks = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/raw-material-stock");

            const records = getResponseRecords(response)
                .filter((stock) => getRecordStatus(stock) === "ACTIVE")
                .map((stock) => ({
                    ...stock,
                    rawMaterialName: getMaterialName(stock),
                }))
                .filter((stock) =>
                    APPROVED_MATERIALS.includes(stock.rawMaterialName)
                );

            setStocks(records);
        } catch (err) {
            setError(
                getErrorMessage(err, "Unable to load raw material stock.")
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStocks();
    }, []);

    const filteredStocks = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return stocks.filter((stock) => {
            const stockId = String(getStockId(stock) ?? "");
            const materialName = getMaterialName(stock);
            const stockDate = getStockDate(stock);
            const currentStock = String(getCurrentStock(stock));
            const minimumStock = getMinimumStock(stock);
            const unit = getUnit(stock);
            const notes = String(stock?.notes ?? "");

            const matchesSearch =
                !keyword ||
                [
                    stockId,
                    materialName,
                    stockDate,
                    currentStock,
                    minimumStock ?? "",
                    unit,
                    notes,
                    getStockStatus(stock),
                ].some((value) =>
                    String(value).toLowerCase().includes(keyword)
                );

            const matchesMaterial =
                !materialFilter || materialName === materialFilter;

            const matchesFromDate =
                !fromDate || stockDate >= fromDate;

            const matchesToDate =
                !toDate || stockDate <= toDate;

            return (
                matchesSearch &&
                matchesMaterial &&
                matchesFromDate &&
                matchesToDate
            );
        });
    }, [stocks, search, materialFilter, fromDate, toDate]);

    const sortedStocks = useMemo(() => {
        const records = [...filteredStocks];

        records.sort((a, b) => {
            let first;
            let second;

            switch (sortKey) {
                case "stockDate":
                    first = getStockDate(a);
                    second = getStockDate(b);
                    break;

                case "rawMaterialName":
                    first = getMaterialName(a).toLowerCase();
                    second = getMaterialName(b).toLowerCase();
                    break;

                case "currentStockLevel":
                    first = getCurrentStock(a);
                    second = getCurrentStock(b);
                    break;

                case "minimumStockLevel":
                    first = getMinimumStock(a) ?? -1;
                    second = getMinimumStock(b) ?? -1;
                    break;

                default:
                    first = Number(getStockId(a) ?? 0);
                    second = Number(getStockId(b) ?? 0);
            }

            if (first < second) {
                return sortDirection === "asc" ? -1 : 1;
            }

            if (first > second) {
                return sortDirection === "asc" ? 1 : -1;
            }

            return 0;
        });

        return records;
    }, [filteredStocks, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(sortedStocks.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedStocks = sortedStocks.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [
        search,
        materialFilter,
        fromDate,
        toDate,
        sortKey,
        sortDirection,
        pageSize,
    ]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const hasActiveFilters = Boolean(
        search.trim() ||
        materialFilter ||
        fromDate ||
        toDate
    );

    const handleSortChange = (event) => {
        setSortKey(event.target.value);
    };

    const toggleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    const clearFilters = () => {
        setSearch("");
        setMaterialFilter("");
        setFromDate("");
        setToDate("");
        setSortKey("rawMaterialStockId");
        setSortDirection("desc");
        setCurrentPage(1);
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        const stockId = getStockId(deleteTarget);

        if (stockId === null || stockId === undefined) {
            setError("Unable to identify the stock record.");
            setDeleteTarget(null);
            return;
        }

        setDeleting(true);
        setError("");

        try {
            await apiDelete(`/api/raw-material-stock/${stockId}`);

            setStocks((previous) =>
                previous.filter(
                    (stock) => String(getStockId(stock)) !== String(stockId)
                )
            );

            setDeleteTarget(null);
            setToast("Stock record deleted successfully.");
        } catch (err) {
            setError(
                getErrorMessage(err, "Unable to delete stock record.")
            );
        } finally {
            setDeleting(false);
        }
    };

    const downloadPdf = () => {
        try {
            const doc = new jsPDF({
                orientation: "landscape",
                unit: "mm",
                format: "a4",
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const margin = 12;

            const columns = [
                { label: "ID", width: 17 },
                { label: "Date", width: 27 },
                { label: "Material", width: 32 },
                { label: "Unit", width: 22 },
                { label: "Current", width: 25 },
                { label: "Minimum", width: 25 },
                { label: "Stock Status", width: 32 },
                { label: "Record Status", width: 32 },
            ];

            doc.setFontSize(16);
            doc.text("Raw Material Stock Report", margin, 16);

            doc.setFontSize(9);
            doc.text(
                `Generated: ${new Date().toLocaleDateString("en-IN")}`,
                margin,
                22
            );

            doc.text(
                `Records: ${sortedStocks.length}`,
                pageWidth - margin,
                22,
                { align: "right" }
            );

            let y = 31;
            let x = margin;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);

            columns.forEach((column) => {
                doc.text(column.label, x + 1, y);
                x += column.width;
            });

            y += 3;
            doc.line(margin, y, pageWidth - margin, y);
            y += 6;

            doc.setFont("helvetica", "normal");

            sortedStocks.forEach((stock) => {
                if (y > 190) {
                    doc.addPage();
                    y = 18;
                }

                const values = [
                    String(getStockId(stock) ?? "—"),
                    formatDate(getStockDate(stock)),
                    getMaterialName(stock) || "—",
                    getUnit(stock),
                    String(getCurrentStock(stock)),
                    getMinimumStock(stock) ?? "—",
                    getStockStatus(stock),
                    getRecordStatus(stock),
                ];

                x = margin;

                values.forEach((value, index) => {
                    const text = doc.splitTextToSize(
                        String(value),
                        columns[index].width - 2
                    );

                    doc.text(text[0] || "—", x + 1, y);
                    x += columns[index].width;
                });

                y += 7;
            });

            doc.save("raw-material-stock-report.pdf");
        } catch (err) {
            setError("Unable to generate the PDF report.");
        }
    };

    return (
        <div className="mobile-raw-material-stock-page">
            <div className="mobile-raw-material-stock-page-header">
                <div>
                    <h2>Raw Material Stock</h2>
                    <p>Manage raw material stock records</p>
                </div>

                <button
                    type="button"
                    className="mobile-raw-material-stock-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <section className="mobile-raw-material-stock-toolbar">
                <div className="mobile-raw-material-stock-filter-heading">
                    <span>Search Raw Material Stock</span>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <input
                    type="search"
                    className="mobile-raw-material-stock-search"
                    placeholder="Search ID, material, date, notes..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />

                <label className="mobile-raw-material-stock-filter-field">
                    <span>Raw Material</span>

                    <select
                        value={materialFilter}
                        onChange={(event) =>
                            setMaterialFilter(event.target.value)
                        }
                    >
                        <option value="">All Materials</option>

                        {APPROVED_MATERIALS.map((material) => (
                            <option key={material} value={material}>
                                {material}
                            </option>
                        ))}
                    </select>
                </label>

                <div className="mobile-raw-material-stock-date-filters">
                    <label>
                        <span>From Date</span>

                        <input
                            type="date"
                            value={fromDate}
                            max={toDate || undefined}
                            onChange={(event) =>
                                setFromDate(event.target.value)
                            }
                        />
                    </label>

                    <label>
                        <span>To Date</span>

                        <input
                            type="date"
                            value={toDate}
                            min={fromDate || undefined}
                            onChange={(event) =>
                                setToDate(event.target.value)
                            }
                        />
                    </label>
                </div>

                <div className="mobile-raw-material-stock-sort-row">
                    <label htmlFor="raw-stock-sort">Sort by</label>

                    <select
                        id="raw-stock-sort"
                        value={sortKey}
                        onChange={handleSortChange}
                    >
                        <option value="rawMaterialStockId">Stock ID</option>
                        <option value="stockDate">Stock Date</option>
                        <option value="rawMaterialName">Material</option>
                        <option value="currentStockLevel">Current Stock</option>
                        <option value="minimumStockLevel">Minimum Stock</option>
                    </select>

                    <button
                        type="button"
                        className="mobile-raw-material-stock-sort-direction"
                        onClick={toggleSortDirection}
                        aria-label={`Sort ${sortDirection === "asc" ? "descending" : "ascending"}`}
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                </div>
            </section>

            <div className="mobile-raw-material-stock-pdf-row">
                <button
                    type="button"
                    className="mobile-raw-material-stock-pdf-button"
                    onClick={downloadPdf}
                    disabled={sortedStocks.length === 0}
                >
                    Download Stock Report PDF
                </button>
            </div>

            {error && (
                <div className="mobile-raw-material-stock-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-raw-material-stock-state">
                    Loading raw material stock...
                </div>
            ) : sortedStocks.length === 0 ? (
                <div className="mobile-raw-material-stock-empty-state">
                    <strong>No stock records found</strong>

                    <p>
                        {stocks.length === 0
                            ? "Add a stock record to get started."
                            : "Try changing or clearing your filters."}
                    </p>
                </div>
            ) : (
                <>
                    <div className="mobile-raw-material-stock-results">
                        Showing {paginatedStocks.length} of {sortedStocks.length} records
                    </div>

                    {paginatedStocks.map((stock) => {
                        const stockId = getStockId(stock);
                        const materialName = getMaterialName(stock);
                        const minimumStock = getMinimumStock(stock);
                        const stockStatus = getStockStatus(stock);

                        return (
                            <article
                                className="mobile-raw-material-stock-card"
                                key={stockId}
                            >
                                <div className="mobile-raw-material-stock-card-heading">
                                    <div className="mobile-raw-material-stock-identity">
                                        <div className="mobile-raw-material-stock-avatar">
                                            {materialName.charAt(0) || "S"}
                                        </div>

                                        <div className="mobile-raw-material-stock-identity-text">
                                            <strong>
                                                {materialName || "Raw Material"}
                                            </strong>

                                            <span>
                                                Stock ID: {stockId ?? "—"}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={`mobile-raw-material-stock-status ${
                                            stockStatus === "Low Stock"
                                                ? "low"
                                                : stockStatus === "In Stock"
                                                  ? "available"
                                                  : "unset"
                                        }`}
                                    >
                                        {stockStatus}
                                    </span>
                                </div>

                                <div className="mobile-raw-material-stock-card-details">
                                    <div>
                                        <span>Stock Date</span>
                                        <strong>
                                            {formatDate(getStockDate(stock))}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Unit</span>
                                        <strong>{getUnit(stock)}</strong>
                                    </div>

                                    <div>
                                        <span>Current Stock</span>
                                        <strong>{getCurrentStock(stock)}</strong>
                                    </div>

                                    <div>
                                        <span>Minimum Stock</span>
                                        <strong>{minimumStock ?? "Not Set"}</strong>
                                    </div>
                                </div>

                                {stock.notes && (
                                    <div className="mobile-raw-material-stock-notes">
                                        <span>Notes</span>
                                        <p>{stock.notes}</p>
                                    </div>
                                )}

                                <div className="mobile-raw-material-stock-card-actions">
                                    <button
                                        type="button"
                                        onClick={() => onView(stock)}
                                    >
                                        View
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onEdit(stock)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="delete"
                                        onClick={() => setDeleteTarget(stock)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        );
                    })}

                    <MobilePagination
                        totalRecords={sortedStocks.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={(newPageSize) => {
                            setPageSize(newPageSize);
                            setCurrentPage(1);
                        }}
                    />
                </>
            )}

            {deleteTarget && (
                <div className="mobile-raw-material-stock-dialog-backdrop">
                    <div
                        className="mobile-raw-material-stock-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="raw-stock-delete-title"
                    >
                        <h3 id="raw-stock-delete-title">
                            Delete Stock Record?
                        </h3>

                        <p>
                            Are you sure you want to delete stock record #
                            {getStockId(deleteTarget)}? This action will
                            deactivate the record.
                        </p>

                        <div className="mobile-raw-material-stock-dialog-actions">
                            <button
                                type="button"
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="delete"
                                disabled={deleting}
                                onClick={handleDelete}
                            >
                                {deleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className="mobile-raw-material-stock-toast">
                    <span>{toast}</span>

                    <button
                        type="button"
                        onClick={() => setToast("")}
                        aria-label="Dismiss message"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
}
