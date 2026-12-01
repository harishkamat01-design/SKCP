
import { useCallback, useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const SIZE_OPTIONS = ["4-inch", "6-inch", "8-inch", "1 foot"];

const SORT_OPTIONS = [
    { value: "productionId", label: "Production ID" },
    { value: "productionDate", label: "Production Date" },
    { value: "productName", label: "Product" },
    { value: "productSize", label: "Size" },
    { value: "quantityProduced", label: "Quantity" },
    { value: "totalCementBags", label: "Cement Bags" },
    { value: "assetName", label: "Asset" },
    { value: "status", label: "Status" },
];

const unwrapArray = (response) => {
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response)) return response;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(`${value}`.slice(0, 10));

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-GB");
};

const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
    });

const formatDateForFilename = () => {
    const date = new Date();
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
};

const loadLogo = () =>
    new Promise((resolve) => {
        const image = new Image();
        image.src = "/assets/skcp-logo.png";

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
    });

const ProductionList = ({ onAdd, onView, onEdit, onNotify }) => {
    const [productions, setProductions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [productionSizeFilter, setProductionSizeFilter] = useState("");
    const [productionDateFrom, setProductionDateFrom] = useState("");
    const [productionDateTo, setProductionDateTo] = useState("");
    const [dateFilterError, setDateFilterError] = useState("");

    const [sortBy, setSortBy] = useState("productionId");
    const [sortOrder, setSortOrder] = useState("desc");

    const [sizePickerOpen, setSizePickerOpen] = useState(false);
    const [sortPickerOpen, setSortPickerOpen] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deletingProduction, setDeletingProduction] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortBy)?.label ||
        "Production ID";

    const closePickers = () => {
        setSizePickerOpen(false);
        setSortPickerOpen(false);
    };

    const fetchProductions = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await apiGet("/api/productions");
            setProductions(unwrapArray(response));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProductions();
    }, [fetchProductions]);

    const filteredProductions = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return productions.filter((production) => {
            const matchesSearch =
                !keyword ||
                [
                    production.productionId,
                    production.productionDate,
                    production.productName,
                    production.productSize,
                    production.assetName,
                    production.status,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const matchesSize =
                !productionSizeFilter ||
                production.productSize === productionSizeFilter;

            const productionDate = String(
                production.productionDate || ""
            ).slice(0, 10);

            const matchesFrom =
                !productionDateFrom ||
                productionDate >= productionDateFrom;

            const matchesTo =
                !productionDateTo ||
                productionDate <= productionDateTo;

            return (
                matchesSearch &&
                matchesSize &&
                matchesFrom &&
                matchesTo
            );
        });
    }, [
        productions,
        searchKeyword,
        productionSizeFilter,
        productionDateFrom,
        productionDateTo,
    ]);

    const sortedProductions = useMemo(() => {
        const records = [...filteredProductions];

        records.sort((a, b) => {
            const first = a?.[sortBy];
            const second = b?.[sortBy];

            let comparison = 0;

            if (sortBy === "productionId") {
                comparison = Number(first || 0) - Number(second || 0);
            } else if (
                ["quantityProduced", "totalCementBags"].includes(sortBy)
            ) {
                comparison = Number(first || 0) - Number(second || 0);
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    undefined,
                    { numeric: true, sensitivity: "base" }
                );
            }

            return sortOrder === "asc" ? comparison : -comparison;
        });

        return records;
    }, [filteredProductions, sortBy, sortOrder]);

    const totalQuantity = useMemo(
        () =>
            filteredProductions.reduce(
                (total, production) =>
                    total + Number(production.quantityProduced || 0),
                0
            ),
        [filteredProductions]
    );

    const totalCementBags = useMemo(
        () =>
            filteredProductions.reduce(
                (total, production) =>
                    total + Number(production.totalCementBags || 0),
                0
            ),
        [filteredProductions]
    );

    const totalPages = Math.max(
        1,
        Math.ceil(sortedProductions.length / pageSize)
    );

    const paginatedProductions = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedProductions.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [sortedProductions, currentPage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        productionSizeFilter,
        productionDateFrom,
        productionDateTo,
        sortBy,
        sortOrder,
    ]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const handleDateChange = (type, value) => {
        if (type === "from") {
            setProductionDateFrom(value);

            if (value && productionDateTo && value > productionDateTo) {
                setDateFilterError(
                    "From date cannot be later than To date."
                );
            } else {
                setDateFilterError("");
            }
        } else {
            setProductionDateTo(value);

            if (
                value &&
                productionDateFrom &&
                productionDateFrom > value
            ) {
                setDateFilterError(
                    "To date cannot be earlier than From date."
                );
            } else {
                setDateFilterError("");
            }
        }
    };

    const clearFilters = () => {
        setSearchKeyword("");
        setProductionSizeFilter("");
        setProductionDateFrom("");
        setProductionDateTo("");
        setDateFilterError("");
        setSortBy("productionId");
        setSortOrder("desc");
        setCurrentPage(1);
        closePickers();
    };

    const handleDelete = async () => {
        if (!deletingProduction?.productionId) return;

        try {
            setDeleteLoading(true);

            await apiDelete(
                `/api/productions/${deletingProduction.productionId}`
            );

            const deletedId = deletingProduction.productionId;

            setDeletingProduction(null);

            onNotify?.(
                `Production #${deletedId} deleted successfully.`
            );

            await fetchProductions();
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleteLoading(false);
        }
    };

    const handleDownloadPDF = async () => {
        try {
            const doc = new jsPDF("p", "mm", "a4");
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 10;
            const logo = await loadLogo();

            if (logo) {
                doc.addImage(logo, "PNG", margin, 9, 20, 20);
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);
            doc.text(
                "SHREE KUNDODARI CEMENT PRODUCTS",
                pageWidth / 2,
                15,
                { align: "center" }
            );

            doc.setFontSize(13);
            doc.text("SKCP Production List", pageWidth / 2, 23, {
                align: "center",
            });

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.text(
                `Generated on: ${formatDate(new Date().toISOString())}`,
                pageWidth / 2,
                29,
                { align: "center" }
            );

            doc.setLineWidth(0.4);
            doc.line(margin, 34, pageWidth - margin, 34);

            let y = 41;

            const filterDescriptions = [];

            if (productionSizeFilter) {
                filterDescriptions.push(`Size: ${productionSizeFilter}`);
            }

            if (productionDateFrom) {
                filterDescriptions.push(
                    `From: ${formatDate(productionDateFrom)}`
                );
            }

            if (productionDateTo) {
                filterDescriptions.push(
                    `To: ${formatDate(productionDateTo)}`
                );
            }

            if (searchKeyword.trim()) {
                filterDescriptions.push(
                    `Search: ${searchKeyword.trim()}`
                );
            }

            if (filterDescriptions.length) {
                doc.setFontSize(8);
                doc.text(filterDescriptions.join(" | "), margin, y);
                y += 7;
            }

            const columns = [
                { label: "ID", key: "productionId", width: 13 },
                { label: "DATE", key: "productionDate", width: 23 },
                { label: "PRODUCT", key: "productName", width: 30 },
                { label: "SIZE", key: "productSize", width: 19 },
                { label: "QTY", key: "quantityProduced", width: 16 },
                { label: "CEMENT", key: "totalCementBags", width: 19 },
                { label: "ASSET", key: "assetName", width: 27 },
                { label: "STATUS", key: "status", width: 23 },
            ];

            const tableWidth = columns.reduce(
                (total, column) => total + column.width,
                0
            );

            const startX = (pageWidth - tableWidth) / 2;
            const rowHeight = 8;

            const drawTableHeader = () => {
                doc.setFillColor(225, 240, 225);
                doc.rect(startX, y - 5, tableWidth, rowHeight, "F");

                doc.setFont("helvetica", "bold");
                doc.setFontSize(6.5);

                let x = startX;

                columns.forEach((column) => {
                    doc.text(column.label, x + 1, y);
                    x += column.width;
                });

                doc.setFont("helvetica", "normal");
                y += rowHeight;
            };

            if (!sortedProductions.length) {
                doc.setFontSize(10);
                doc.text(
                    "No production records found.",
                    pageWidth / 2,
                    y + 10,
                    { align: "center" }
                );
            } else {
                drawTableHeader();

                sortedProductions.forEach((production, index) => {
                    if (y > pageHeight - 25) {
                        doc.addPage();
                        y = 15;
                        drawTableHeader();
                    }

                    if (index % 2 === 0) {
                        doc.setFillColor(248, 248, 248);
                        doc.rect(
                            startX,
                            y - 5,
                            tableWidth,
                            rowHeight,
                            "F"
                        );
                    }

                    doc.setFontSize(6.5);

                    let x = startX;

                    columns.forEach((column) => {
                        let value = production[column.key] ?? "-";

                        if (column.key === "productionDate") {
                            value = formatDate(value);
                        } else if (
                            [
                                "quantityProduced",
                                "totalCementBags",
                            ].includes(column.key)
                        ) {
                            value = formatNumber(value);
                        }

                        const text = doc.splitTextToSize(
                            String(value),
                            column.width - 2
                        )[0];

                        doc.text(text || "-", x + 1, y);
                        x += column.width;
                    });

                    y += rowHeight;
                });

                if (y > pageHeight - 28) {
                    doc.addPage();
                    y = 18;
                }

                y += 3;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(8);
                doc.text(
                    `Total Quantity: ${formatNumber(totalQuantity)}`,
                    margin,
                    y
                );
                doc.text(
                    `Total Cement Bags: ${formatNumber(totalCementBags)}`,
                    pageWidth - margin,
                    y,
                    { align: "right" }
                );
            }

            const pageCount = doc.internal.getNumberOfPages();

            for (let page = 1; page <= pageCount; page += 1) {
                doc.setPage(page);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8);
                doc.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth / 2,
                    pageHeight - 8,
                    { align: "center" }
                );
            }

            const sizeSuffix = productionSizeFilter
                ? `_${productionSizeFilter.replace(/\s+/g, "_")}`
                : "";

            doc.save(
                `SKCP_Production_List${sizeSuffix}_${formatDateForFilename()}.pdf`
            );
        } catch (err) {
            onNotify?.(
                `Unable to generate PDF: ${getErrorMessage(err)}`
            );
        }
    };

    const handleDownloadProductionPDF = async (production) => {
        try {
            const response = await apiGet(
                `/api/productions/${production.productionId}`
            );

            const record =
                response?.data?.data ||
                response?.data ||
                response ||
                production;

            const doc = new jsPDF("p", "mm", "a4");
            const pageWidth = doc.internal.pageSize.getWidth();
            const margin = 14;
            const logo = await loadLogo();

            if (logo) {
                doc.addImage(logo, "PNG", margin, 10, 22, 22);
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);
            doc.text(
                "SHREE KUNDODARI CEMENT PRODUCTS",
                pageWidth / 2,
                17,
                { align: "center" }
            );

            doc.setFontSize(13);
            doc.text(
                "SKCP Production Details",
                pageWidth / 2,
                27,
                { align: "center" }
            );

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(
                "Production Information",
                pageWidth / 2,
                34,
                { align: "center" }
            );

            doc.line(margin, 40, pageWidth - margin, 40);

            const details = [
                ["Production ID", record.productionId],
                ["Production Date", formatDate(record.productionDate)],
                ["Product", record.productName],
                ["Size", record.productSize],
                ["Quantity Produced", formatNumber(record.quantityProduced)],
                ["Morning Cement Bags", formatNumber(record.morningCementBags)],
                ["Afternoon Cement Bags", formatNumber(record.afternoonCementBags)],
                ["Total Cement Bags", formatNumber(record.totalCementBags)],
                ["Asset", record.assetName],
                ["Asset ID", record.assetId],
                ["Record Status", record.status],
                [
                    "Created At",
                    record.createdAt
                        ? new Date(record.createdAt).toLocaleString("en-IN")
                        : "-",
                ],
            ];

            let y = 51;

            details.forEach(([label, value]) => {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(9);
                doc.text(`${label}:`, margin, y);

                doc.setFont("helvetica", "normal");
                const text = doc.splitTextToSize(
                    String(value ?? "-"),
                    pageWidth - margin * 2 - 55
                );

                doc.text(text, margin + 55, y);
                y += Math.max(8, text.length * 5);
            });

            if (record.remarks) {
                y += 3;
                doc.setFont("helvetica", "bold");
                doc.text("Remarks:", margin, y);

                y += 6;
                doc.setFont("helvetica", "normal");

                const remarks = doc.splitTextToSize(
                    String(record.remarks),
                    pageWidth - margin * 2
                );

                doc.text(remarks, margin, y);
            }

            const datePart = String(
                record.productionDate || "Production"
            ).replaceAll("-", "");

            doc.save(
                `SKCP_Production_${datePart}_${record.productionId}.pdf`
            );
        } catch (err) {
            onNotify?.(
                `Unable to generate PDF: ${getErrorMessage(err)}`
            );
        }
    };

    return (
        <div className="mobile-production-page">
            <div className="mobile-production-header">
                <div>
                    <h2>Production</h2>
                    <p>Manage daily production records</p>
                </div>

                <button
                    type="button"
                    className="mobile-production-add-button"
                    onClick={onAdd}
                >
                    + Add
                </button>
            </div>

            <div className="mobile-production-toolbar">
                <input
                    type="search"
                    className="mobile-production-search"
                    placeholder="Search ID, product, asset, status..."
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                />

                <div className="mobile-production-filters">
                    <button
                        type="button"
                        className="mobile-production-picker-trigger"
                        onClick={() => {
                            setSortPickerOpen(false);
                            setSizePickerOpen(true);
                        }}
                        aria-label="Filter by production size"
                        aria-haspopup="dialog"
                        aria-expanded={sizePickerOpen}
                    >
                        <span>
                            {productionSizeFilter || "All Sizes"}
                        </span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <div className="mobile-production-date-filters">
                        <label>
                            <span>From</span>
                            <input
                                type="date"
                                value={productionDateFrom}
                                onChange={(event) =>
                                    handleDateChange(
                                        "from",
                                        event.target.value
                                    )
                                }
                            />
                        </label>

                        <label>
                            <span>To</span>
                            <input
                                type="date"
                                value={productionDateTo}
                                onChange={(event) =>
                                    handleDateChange(
                                        "to",
                                        event.target.value
                                    )
                                }
                            />
                        </label>
                    </div>

                    {dateFilterError && (
                        <p className="mobile-production-filter-error">
                            {dateFilterError}
                        </p>
                    )}

                    <button
                        type="button"
                        className="mobile-production-clear-button"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>
                </div>

                <div className="mobile-production-sort-row">
                    <button
                        type="button"
                        className="mobile-production-picker-trigger"
                        onClick={() => {
                            setSizePickerOpen(false);
                            setSortPickerOpen(true);
                        }}
                        aria-label="Sort production records by"
                        aria-haspopup="dialog"
                        aria-expanded={sortPickerOpen}
                    >
                        <span>{selectedSortLabel}</span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-production-sort-direction"
                        onClick={() =>
                            setSortOrder((previous) =>
                                previous === "asc" ? "desc" : "asc"
                            )
                        }
                        aria-label={`Sort ${sortOrder === "asc" ? "descending" : "ascending"}`}
                    >
                        {sortOrder === "asc" ? "↑" : "↓"}
                    </button>
                </div>

                <div className="mobile-production-pdf-row">
                    <button
                        type="button"
                        className="mobile-production-pdf-button"
                        onClick={handleDownloadPDF}
                        disabled={loading || sortedProductions.length === 0}
                    >
                        Download Production List PDF
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="mobile-production-message">
                    Loading production records...
                </div>
            ) : error ? (
                <div className="mobile-production-error">
                    <p>{error}</p>
                    <button type="button" onClick={fetchProductions}>
                        Retry
                    </button>
                </div>
            ) : (
                <>
                    <div className="mobile-production-summary">
                        <div
                            style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: "4px",
                            }}
                        >
                            <span>Total Records</span>
                            <strong>{filteredProductions.length}</strong>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: "4px",
                            }}
                        >
                            <span>Total Quantity</span>
                            <strong>{formatNumber(totalQuantity)}</strong>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: "4px",
                            }}
                        >
                            <span>Total Cement Bags</span>
                            <strong>{formatNumber(totalCementBags)}</strong>
                        </div>
                    </div>

                    {paginatedProductions.length === 0 ? (
                        <div className="mobile-production-empty">
                            No production records found.
                        </div>
                    ) : (
                        <div className="mobile-production-list">
                            {paginatedProductions.map((production) => (
                                <article
                                    className="mobile-production-card"
                                    key={production.productionId}
                                >
                                    <div className="mobile-production-card-header">
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "baseline",
                                                gap: "8px",
                                                flexWrap: "nowrap",
                                            }}
                                        >
                                            <strong style={{ whiteSpace: "nowrap" }}>
                                                Production #{production.productionId}
                                            </strong>

                                            <span style={{ whiteSpace: "nowrap" }}>
                                                {formatDate(production.productionDate)}
                                            </span>
                                        </div>

                                        <span
                                            className={`mobile-production-status ${
                                                production.status === "COMPLETED"
                                                    ? "completed"
                                                    : production.status === "CANCELLED"
                                                        ? "cancelled"
                                                        : "other"
                                            }`}
                                        >
                                            {production.status || "UNKNOWN"}
                                        </span>
                                    </div>

                                    <div className="mobile-production-card-body">
                                        <div>
                                            <span>Product</span>
                                            <strong>
                                                {production.productName || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Size</span>
                                            <strong>
                                                {production.productSize || "-"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Quantity Produced</span>
                                            <strong>
                                                {formatNumber(
                                                    production.quantityProduced
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Total Cement Bags</span>
                                            <strong>
                                                {formatNumber(
                                                    production.totalCementBags
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Asset</span>
                                            <strong>
                                                {production.assetName || "-"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-production-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(production)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit(production)}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDownloadProductionPDF(
                                                    production
                                                )
                                            }
                                        >
                                            PDF
                                        </button>

                                        {production.status !== "CANCELLED" && (
                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() =>
                                                    setDeletingProduction(
                                                        production
                                                    )
                                                }
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <div className="mobile-production-pagination">
                        <MobilePagination
                            totalRecords={sortedProductions.length}
                            currentPage={currentPage}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={(size) => {
                                setPageSize(size);
                                setCurrentPage(1);
                            }}
                        />
                    </div>
                </>
            )}

            <MobileConfirmDialog
                open={Boolean(deletingProduction)}
                title="Delete production record?"
                message={
                    deletingProduction
                        ? `Are you sure you want to delete Production #${deletingProduction.productionId}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeletingProduction(null)}
                loading={deleteLoading}
                danger
            />

            {sizePickerOpen && (
                <div
                    className="mobile-production-picker-backdrop"
                    onClick={() => setSizePickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-production-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Filter by production size"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-production-picker-heading">
                            <h3>Select Production Size</h3>
                            <button
                                type="button"
                                onClick={() => setSizePickerOpen(false)}
                                aria-label="Close size selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-production-picker-options">
                            <button
                                type="button"
                                className={!productionSizeFilter ? "selected" : ""}
                                onClick={() => {
                                    setProductionSizeFilter("");
                                    setSizePickerOpen(false);
                                }}
                            >
                                All Sizes
                            </button>

                            {SIZE_OPTIONS.map((size) => (
                                <button
                                    type="button"
                                    key={size}
                                    className={
                                        productionSizeFilter === size
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() => {
                                        setProductionSizeFilter(size);
                                        setSizePickerOpen(false);
                                    }}
                                >
                                    {size}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {sortPickerOpen && (
                <div
                    className="mobile-production-picker-backdrop"
                    onClick={() => setSortPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-production-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sort production records by"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-production-picker-heading">
                            <h3>Sort Production By</h3>
                            <button
                                type="button"
                                onClick={() => setSortPickerOpen(false)}
                                aria-label="Close sort selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-production-picker-options">
                            {SORT_OPTIONS.map((option) => (
                                <button
                                    type="button"
                                    key={option.value}
                                    className={
                                        sortBy === option.value
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() => {
                                        setSortBy(option.value);
                                        setSortPickerOpen(false);
                                    }}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductionList;
