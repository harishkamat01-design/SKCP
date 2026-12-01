
import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import MobilePagination from "../../components/common/MobilePagination";

const SORT_OPTIONS = [
    { value: "paymentAllocationId", label: "Allocation ID" },
    { value: "allocationDate", label: "Allocation Date" },
    { value: "customerName", label: "Customer" },
    { value: "paymentId", label: "Payment ID" },
    { value: "orderId", label: "Order ID" },
    { value: "allocatedAmount", label: "Allocated Amount" },
    { value: "allocationStatus", label: "Status" },
];

const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatNumber = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(`${date}`.slice(0, 10));

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString("en-IN");
};

const formatDateForFilename = () => {
    const date = new Date();

    return [
        String(date.getDate()).padStart(2, "0"),
        String(date.getMonth() + 1).padStart(2, "0"),
        date.getFullYear(),
    ].join("-");
};

const loadLogo = () =>
    new Promise((resolve) => {
        const image = new Image();
        image.src = "/assets/skcp-logo.png";

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
    });

function PaymentAllocationList({
    allocations = [],
    onView,
    onEdit,
    onDelete,
    onNotify,
}) {
    const [searchKeyword, setSearchKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [dateFilterError, setDateFilterError] = useState("");

    const [sortBy, setSortBy] = useState("paymentAllocationId");
    const [sortOrder, setSortOrder] = useState("desc");

    const [statusPickerOpen, setStatusPickerOpen] = useState(false);
    const [sortPickerOpen, setSortPickerOpen] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortBy)?.label ||
        "Allocation ID";

    const statusOptions = useMemo(() => {
        return [
            ...new Set(
                allocations
                    .map((allocation) => allocation.allocationStatus || "ALLOCATED")
                    .filter(Boolean)
            ),
        ].sort();
    }, [allocations]);

    const closePickers = () => {
        setStatusPickerOpen(false);
        setSortPickerOpen(false);
    };

    // Search and filter
    const filteredAllocations = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return allocations.filter((allocation) => {
            const matchesSearch =
                !keyword ||
                [
                    allocation.paymentAllocationId,
                    allocation.customerName,
                    allocation.paymentId,
                    allocation.orderId,
                    allocation.allocationStatus,
                    allocation.allocationDate,
                    allocation.allocatedAmount,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const matchesStatus =
                !statusFilter ||
                (allocation.allocationStatus || "ALLOCATED") === statusFilter;

            const allocationDate = String(
                allocation.allocationDate || ""
            ).slice(0, 10);

            const matchesFrom =
                !dateFrom || allocationDate >= dateFrom;

            const matchesTo =
                !dateTo || allocationDate <= dateTo;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesFrom &&
                matchesTo
            );
        });
    }, [
        allocations,
        searchKeyword,
        statusFilter,
        dateFrom,
        dateTo,
    ]);

    // Sorting
    const sortedAllocations = useMemo(() => {
        const records = [...filteredAllocations];

        records.sort((a, b) => {
            const first = a?.[sortBy];
            const second = b?.[sortBy];

            let comparison = 0;

            if (
                [
                    "paymentAllocationId",
                    "paymentId",
                    "orderId",
                    "allocatedAmount",
                ].includes(sortBy)
            ) {
                comparison = Number(first || 0) - Number(second || 0);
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

            return sortOrder === "asc" ? comparison : -comparison;
        });

        return records;
    }, [filteredAllocations, sortBy, sortOrder]);

    // Summary
    const totalAllocatedAmount = useMemo(
        () =>
            filteredAllocations.reduce(
                (total, allocation) =>
                    total + Number(allocation.allocatedAmount || 0),
                0
            ),
        [filteredAllocations]
    );

    // Pagination
    const totalPages = Math.max(
        1,
        Math.ceil(sortedAllocations.length / pageSize)
    );

    const paginatedAllocations = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedAllocations.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [sortedAllocations, currentPage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        statusFilter,
        dateFrom,
        dateTo,
        sortBy,
        sortOrder,
    ]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // Date validation
    const handleDateChange = (type, value) => {
        if (type === "from") {
            setDateFrom(value);

            if (value && dateTo && value > dateTo) {
                setDateFilterError(
                    "From date cannot be later than To date."
                );
            } else {
                setDateFilterError("");
            }
        } else {
            setDateTo(value);

            if (value && dateFrom && dateFrom > value) {
                setDateFilterError(
                    "To date cannot be earlier than From date."
                );
            } else {
                setDateFilterError("");
            }
        }
    };

    // Clear filters
    const clearFilters = () => {
        setSearchKeyword("");
        setStatusFilter("");
        setDateFrom("");
        setDateTo("");
        setDateFilterError("");
        setSortBy("paymentAllocationId");
        setSortOrder("desc");
        setCurrentPage(1);
        closePickers();
    };

    // PDF export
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
            doc.setFontSize(14);

            doc.text(
                "SHREE KUNDODARI CEMENT PRODUCTS",
                pageWidth / 2,
                15,
                { align: "center" }
            );

            doc.setFontSize(12);

            doc.text(
                "SKCP Payment Allocation List",
                pageWidth / 2,
                23,
                { align: "center" }
            );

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

            if (statusFilter) {
                filterDescriptions.push(`Status: ${statusFilter}`);
            }

            if (dateFrom) {
                filterDescriptions.push(`From: ${formatDate(dateFrom)}`);
            }

            if (dateTo) {
                filterDescriptions.push(`To: ${formatDate(dateTo)}`);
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
                { label: "ID", key: "paymentAllocationId", width: 18 },
                { label: "DATE", key: "allocationDate", width: 25 },
                { label: "CUSTOMER", key: "customerName", width: 42 },
                { label: "PAYMENT", key: "paymentId", width: 22 },
                { label: "ORDER", key: "orderId", width: 22 },
                { label: "STATUS", key: "allocationStatus", width: 27 },
                { label: "AMOUNT", key: "allocatedAmount", width: 34 },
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

            if (!sortedAllocations.length) {
                doc.setFontSize(10);

                doc.text(
                    "No payment allocations found.",
                    pageWidth / 2,
                    y + 10,
                    { align: "center" }
                );
            } else {
                drawTableHeader();

                sortedAllocations.forEach((allocation, index) => {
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
                        let value = allocation[column.key] ?? "-";

                        if (column.key === "allocationDate") {
                            value = formatDate(value);
                        }

                        if (column.key === "allocatedAmount") {
                            value = formatAmount(value);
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

                y += 4;

                doc.setFont("helvetica", "bold");
                doc.setFontSize(9);

                doc.text(
                    `Total Records: ${filteredAllocations.length}`,
                    margin,
                    y
                );

                doc.text(
                    `Total Allocated Amount: ${formatAmount(totalAllocatedAmount)}`,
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

            doc.save(
                `SKCP_Payment_Allocation_List_${formatDateForFilename()}.pdf`
            );
        } catch (error) {
            onNotify?.(
                `Unable to generate PDF: ${
                    error?.message || "Something went wrong."
                }`
            );
        }
    };

    return (
        <div className="mobile-allocation-page">

            {/* HEADER / SEARCH AND FILTER TILE */}
            <div className="mobile-allocation-toolbar">

                <input
                    type="search"
                    className="mobile-allocation-search"
                    placeholder="Search allocation ID, customer, payment, order..."
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                />

                <div className="mobile-allocation-filters">

                    <button
                        type="button"
                        className="mobile-allocation-picker-trigger"
                        onClick={() => {
                            setSortPickerOpen(false);
                            setStatusPickerOpen(true);
                        }}
                        aria-label="Filter by allocation status"
                        aria-haspopup="dialog"
                        aria-expanded={statusPickerOpen}
                    >
                        <span>
                            {statusFilter || "All Statuses"}
                        </span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <div className="mobile-allocation-date-filters">

                        <label>
                            <span>From</span>

                            <input
                                type="date"
                                value={dateFrom}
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
                                value={dateTo}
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
                        <p className="mobile-allocation-filter-error">
                            {dateFilterError}
                        </p>
                    )}

                    <button
                        type="button"
                        className="mobile-allocation-clear-button"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>

                </div>

                {/* SORT */}
                <div className="mobile-allocation-sort-row">

                    <button
                        type="button"
                        className="mobile-allocation-picker-trigger"
                        onClick={() => {
                            setStatusPickerOpen(false);
                            setSortPickerOpen(true);
                        }}
                        aria-label="Sort payment allocations by"
                        aria-haspopup="dialog"
                        aria-expanded={sortPickerOpen}
                    >
                        <span>{selectedSortLabel}</span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-allocation-sort-direction"
                        onClick={() =>
                            setSortOrder((previous) =>
                                previous === "asc" ? "desc" : "asc"
                            )
                        }
                        aria-label={`Sort ${
                            sortOrder === "asc" ? "descending" : "ascending"
                        }`}
                    >
                        {sortOrder === "asc" ? "↑" : "↓"}
                    </button>

                </div>

                {/* PDF */}
                <div className="mobile-allocation-pdf-row">

                    <button
                        type="button"
                        className="mobile-allocation-pdf-button"
                        onClick={handleDownloadPDF}
                        disabled={sortedAllocations.length === 0}
                    >
                        Download Payment Allocation List PDF
                    </button>

                </div>

            </div>

            {/* SUMMARY */}
            <div className="mobile-allocation-summary">

                <div>
                    <span>Total Records </span>
                    <strong>{filteredAllocations.length}</strong>
                </div>

                <div>
                    <span>Total Allocated Amount </span>
                    <strong>
                        {formatAmount(totalAllocatedAmount)}
                    </strong>
                </div>

            </div>

            {/* ALLOCATION RECORDS */}
            {paginatedAllocations.length === 0 ? (
                <div className="mobile-allocation-empty">
                    <p>No payment allocations found.</p>
                </div>
            ) : (
                <div className="mobile-allocation-list">

                    {paginatedAllocations.map((allocation) => (
                        <article
                            className="mobile-allocation-card"
                            key={allocation.paymentAllocationId}
                        >

                            <div className="mobile-allocation-card-header">

                                <div>
                                    <span className="mobile-allocation-label">
                                        Allocation #
                                    </span>

                                    <strong>
                                        {allocation.paymentAllocationId}
                                    </strong>
                                </div>

                                <span className="mobile-allocation-status">
                                    {allocation.allocationStatus || "ALLOCATED"}
                                </span>

                            </div>

                            <div className="mobile-allocation-customer">
                                {allocation.customerName || "Customer not available"}
                            </div>

                            <div className="mobile-allocation-details">

                                <div>
                                    <span>Payment ID</span>
                                    <strong>
                                        {allocation.paymentId ?? "—"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Order ID</span>
                                    <strong>
                                        {allocation.orderId ?? "—"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Allocation Date</span>
                                    <strong>
                                        {formatDate(allocation.allocationDate)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Allocated Amount</span>
                                    <strong className="mobile-allocation-amount">
                                        {formatAmount(allocation.allocatedAmount)}
                                    </strong>
                                </div>

                            </div>

                            {(onView || onEdit || onDelete) && (
                                <div className="mobile-allocation-actions">

                                    {onView && (
                                        <button
                                            type="button"
                                            onClick={() => onView(allocation)}
                                        >
                                            View
                                        </button>
                                    )}

                                    {onEdit && (
                                        <button
                                            type="button"
                                            onClick={() => onEdit(allocation)}
                                        >
                                            Edit
                                        </button>
                                    )}

                                    {onDelete && (
                                        <button
                                            type="button"
                                            className="mobile-allocation-delete"
                                            onClick={() => onDelete(allocation)}
                                        >
                                            Delete
                                        </button>
                                    )}

                                </div>
                            )}

                        </article>
                    ))}

                </div>
            )}

            {/* PAGINATION */}
            <div className="mobile-allocation-pagination">

                <MobilePagination
                    totalRecords={sortedAllocations.length}
                    currentPage={currentPage}
                    pageSize={pageSize}
                    onPageChange={setCurrentPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setCurrentPage(1);
                    }}
                />

            </div>

            {/* STATUS PICKER */}
            {statusPickerOpen && (
                <div
                    className="mobile-allocation-picker-backdrop"
                    onClick={() => setStatusPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-allocation-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Filter by allocation status"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div className="mobile-allocation-picker-heading">

                            <h3>Select Allocation Status</h3>

                            <button
                                type="button"
                                onClick={() => setStatusPickerOpen(false)}
                                aria-label="Close status selector"
                            >
                                ×
                            </button>

                        </div>

                        <div className="mobile-allocation-picker-options">

                            <button
                                type="button"
                                className={!statusFilter ? "selected" : ""}
                                onClick={() => {
                                    setStatusFilter("");
                                    setStatusPickerOpen(false);
                                }}
                            >
                                All Statuses
                            </button>

                            {statusOptions.map((status) => (
                                <button
                                    type="button"
                                    key={status}
                                    className={
                                        statusFilter === status ? "selected" : ""
                                    }
                                    onClick={() => {
                                        setStatusFilter(status);
                                        setStatusPickerOpen(false);
                                    }}
                                >
                                    {status}
                                </button>
                            ))}

                        </div>

                    </div>
                </div>
            )}

            {/* SORT PICKER */}
            {sortPickerOpen && (
                <div
                    className="mobile-allocation-picker-backdrop"
                    onClick={() => setSortPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-allocation-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sort payment allocations by"
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div className="mobile-allocation-picker-heading">

                            <h3>Sort Payment Allocations By</h3>

                            <button
                                type="button"
                                onClick={() => setSortPickerOpen(false)}
                                aria-label="Close sort selector"
                            >
                                ×
                            </button>

                        </div>

                        <div className="mobile-allocation-picker-options">

                            {SORT_OPTIONS.map((option) => (
                                <button
                                    type="button"
                                    key={option.value}
                                    className={
                                        sortBy === option.value ? "selected" : ""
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
}

export default PaymentAllocationList;
