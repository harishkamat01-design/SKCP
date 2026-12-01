
import { useCallback, useEffect, useMemo, useState } from "react";
import "./Delivery.css";
import { apiGet, apiDelete } from "../../../services/api";

import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "deliveryId", label: "Delivery ID" },
    { value: "orderId", label: "Order ID" },
    { value: "customerName", label: "Customer" },
    { value: "deliveryDate", label: "Delivery Date" },
    { value: "tripNumber", label: "Trip Number" },
    { value: "vehicleNumber", label: "Vehicle Number" },
    { value: "transportCost", label: "Transport Cost" },
    { value: "deliveryStatus", label: "Delivery Status" },
];

const getErrorMessage = (error) =>
    error?.message || "Something went wrong. Please try again.";

function formatDate(dateValue) {
    if (!dateValue) return "-";

    const date = new Date(`${String(dateValue).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatCurrency(amount) {
    if (amount === null || amount === undefined || amount === "") {
        return "-";
    }

    return `₹ ${Number(amount).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function getStatusClass(status) {
    switch (String(status || "").toUpperCase()) {
        case "DELIVERED":
            return "delivered";

        case "IN_PROGRESS":
            return "in-progress";

        case "CANCELLED":
            return "cancelled";

        case "PENDING":
        default:
            return "pending";
    }
}

function compareValues(a, b) {
    if (a === null || a === undefined) return 1;
    if (b === null || b === undefined) return -1;

    const numberA = Number(a);
    const numberB = Number(b);

    if (
        String(a).trim() !== "" &&
        String(b).trim() !== "" &&
        Number.isFinite(numberA) &&
        Number.isFinite(numberB)
    ) {
        return numberA - numberB;
    }

    return String(a).localeCompare(String(b), undefined, {
        numeric: true,
        sensitivity: "base",
    });
}

function DeliveryList({
    onAdd,
    onView,
    onEdit,
    onNotify,
    refreshKey = 0,
}) {
    const [deliveries, setDeliveries] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Search and date filters
    const [searchKeyword, setSearchKeyword] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [filterError, setFilterError] = useState("");

    // Sorting
    const [sortKey, setSortKey] = useState("deliveryId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [showSortPicker, setShowSortPicker] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // Delete confirmation
    const [deletingId, setDeletingId] = useState(null);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // FETCH DELIVERIES
    const fetchDeliveries = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await apiGet("/api/deliveries");

            const records = Array.isArray(result?.data)
                ? result.data
                : Array.isArray(result)
                    ? result
                    : [];

            setDeliveries(records);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDeliveries();
    }, [fetchDeliveries, refreshKey]);

    // DATE FILTER VALIDATION
    const handleDateFromChange = (value) => {
        setDateFrom(value);
        setCurrentPage(1);

        if (value && dateTo && value > dateTo) {
            setFilterError("From date cannot be later than To date.");
        } else {
            setFilterError("");
        }
    };

    const handleDateToChange = (value) => {
        setDateTo(value);
        setCurrentPage(1);

        if (dateFrom && value && dateFrom > value) {
            setFilterError("From date cannot be later than To date.");
        } else {
            setFilterError("");
        }
    };

    // SEARCH AND FILTER
    const filteredDeliveries = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        if (dateFrom && dateTo && dateFrom > dateTo) {
            return [];
        }

        return deliveries.filter((delivery) => {
            const searchableValues = [
                delivery.deliveryId,
                delivery.orderId,
                delivery.customerName,
                delivery.deliveryDate,
                delivery.tripNumber,
                delivery.totalTrips,
                delivery.vehicleType,
                delivery.vehicleNumber,
                delivery.driverName,
                delivery.transportMode,
                delivery.transportCost,
                delivery.deliveryStatus,
                delivery.remarks,
            ];

            const searchableText = searchableValues
                .filter((value) => value !== null && value !== undefined)
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                !keyword || searchableText.includes(keyword);

            const deliveryDate = delivery.deliveryDate
                ? String(delivery.deliveryDate).slice(0, 10)
                : "";

            const matchesFrom = !dateFrom || deliveryDate >= dateFrom;
            const matchesTo = !dateTo || deliveryDate <= dateTo;

            return matchesSearch && matchesFrom && matchesTo;
        });
    }, [deliveries, searchKeyword, dateFrom, dateTo]);

    // SORTING
    const sortedDeliveries = useMemo(() => {
        return [...filteredDeliveries].sort((a, b) => {
            const comparison = compareValues(a[sortKey], b[sortKey]);

            return sortDirection === "asc" ? comparison : -comparison;
        });
    }, [filteredDeliveries, sortKey, sortDirection]);

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
        setCurrentPage(1);
    };

    const handleSortChange = (value) => {
        setSortKey(value);
        setShowSortPicker(false);
        setCurrentPage(1);
    };

    // PAGINATION
    const totalRecords = sortedDeliveries.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));

    const paginatedDeliveries = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedDeliveries.slice(startIndex, startIndex + pageSize);
    }, [sortedDeliveries, currentPage, pageSize]);

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const handlePageSizeChange = (size) => {
        setPageSize(Number(size));
        setCurrentPage(1);
    };

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    // CLEAR FILTERS
    const clearFilters = () => {
        setSearchKeyword("");
        setDateFrom("");
        setDateTo("");
        setFilterError("");
        setSortKey("deliveryId");
        setSortDirection("desc");
        setCurrentPage(1);
    };

    // DELETE
    const openDeleteDialog = (deliveryId) => {
        setDeletingId(deliveryId);
        setShowDeleteDialog(true);
    };

    const closeDeleteDialog = () => {
        if (deleting) return;

        setShowDeleteDialog(false);
        setDeletingId(null);
    };

    const confirmDelete = async () => {
        if (!deletingId) return;

        try {
            setDeleting(true);

            await apiDelete(`/api/deliveries/${deletingId}`);

            setShowDeleteDialog(false);
            setDeletingId(null);

            await fetchDeliveries();

            onNotify?.(`Delivery #${deletingId} deleted successfully.`);
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    // LOADING
    if (loading) {
        return (
            <div className="mobile-deliveries-page">
                <div className="mobile-deliveries-state">
                    <div className="mobile-deliveries-loader" />
                    <p>Loading delivery records...</p>
                </div>
            </div>
        );
    }

    // RENDER
    return (
        <div className="mobile-deliveries-page">
            {/* HEADER */}
            <div className="mobile-deliveries-header">
                <div>
                    <h2>Deliveries</h2>
                    <p>Manage customer delivery and transport records.</p>
                </div>

                <button
                    type="button"
                    className="mobile-deliveries-add-btn"
                    onClick={onAdd}
                >
                    + Add
                </button>
            </div>

            {/* SEARCH AND FILTER TOOLBAR */}
            <section className="mobile-deliveries-toolbar">
                <div className="mobile-deliveries-search">
                    <label htmlFor="deliverySearch">
                        Search Deliveries
                    </label>

                    <input
                        id="deliverySearch"
                        type="search"
                        value={searchKeyword}
                        onChange={(event) => {
                            setSearchKeyword(event.target.value);
                            setCurrentPage(1);
                        }}
                        placeholder="Customer, Delivery ID, Order ID, vehicle, driver..."
                    />
                </div>

                {/* DELIVERY DATE FILTERS */}
                <div className="mobile-deliveries-date-filters">
                    <div className="mobile-deliveries-field">
                        <label htmlFor="deliveryDateFrom">Date From</label>
                        <input
                            id="deliveryDateFrom"
                            type="date"
                            value={dateFrom}
                            onChange={(event) =>
                                handleDateFromChange(event.target.value)
                            }
                        />
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="deliveryDateTo">Date To</label>
                        <input
                            id="deliveryDateTo"
                            type="date"
                            value={dateTo}
                            onChange={(event) =>
                                handleDateToChange(event.target.value)
                            }
                        />
                    </div>
                </div>

                {/* SORT */}
                <div className="mobile-deliveries-sort-row">
                    <button
                        type="button"
                        className="mobile-deliveries-sort-btn"
                        onClick={() => setShowSortPicker(true)}
                        aria-label={`Sort by ${
                            SORT_OPTIONS.find(
                                (option) => option.value === sortKey
                            )?.label || "Delivery ID"
                        }`}
                    >
                        <span>
                            Sort:{" "}
                            {SORT_OPTIONS.find(
                                (option) => option.value === sortKey
                            )?.label}
                        </span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-deliveries-sort-direction"
                        onClick={handleSortDirection}
                        title={`Current order: ${
                            sortDirection === "asc"
                                ? "Ascending"
                                : "Descending"
                        }. Click to reverse.`}
                        aria-label={`Current sort direction is ${
                            sortDirection === "asc"
                                ? "ascending"
                                : "descending"
                        }. Click to reverse.`}
                    >
                        <span aria-hidden="true">
                            {sortDirection === "asc" ? "↑" : "↓"}
                        </span>
                    </button>
                </div>

                <button
                    type="button"
                    className="mobile-deliveries-clear-btn"
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>

                {filterError && (
                    <p className="mobile-deliveries-filter-error">
                        {filterError}
                    </p>
                )}
            </section>

            {/* ERROR */}
            {error && (
                <div className="mobile-deliveries-error">
                    <p>{error}</p>
                    <button type="button" onClick={fetchDeliveries}>
                        Retry
                    </button>
                </div>
            )}

            {/* SUMMARY */}
            <div className="mobile-deliveries-summary">
                <div className="mobile-deliveries-summary-card">
                    <span>Total Deliveries</span>
                    <strong>{deliveries.length}</strong>
                </div>

                <div className="mobile-deliveries-summary-card">
                    <span>Filtered Results</span>
                    <strong>{totalRecords}</strong>
                </div>
            </div>

            {/* DELIVERY CARDS */}
            <section className="mobile-deliveries-list-section">
                <div className="mobile-deliveries-list-heading">
                    <h3>Delivery Records</h3>
                    <span>
                        {totalRecords}{" "}
                        {totalRecords === 1 ? "record" : "records"}
                    </span>
                </div>

                {totalRecords === 0 ? (
                    <div className="mobile-deliveries-empty">
                        <p>No delivery records found.</p>
                        <span>
                            Try changing your search or date filters.
                        </span>
                    </div>
                ) : (
                    <div className="mobile-deliveries-list">
                        {paginatedDeliveries.map((delivery) => (
                            <article
                                className="mobile-deliveries-card"
                                key={delivery.deliveryId}
                            >
                                <div className="mobile-deliveries-card-header">
                                    <div>
                                        <span className="mobile-deliveries-card-label">
                                            Delivery ID
                                        </span>
                                        <strong>
                                            #{delivery.deliveryId}
                                        </strong>
                                    </div>

                                    <span
                                        className={`mobile-deliveries-status ${getStatusClass(
                                            delivery.deliveryStatus
                                        )}`}
                                    >
                                        {(delivery.deliveryStatus || "PENDING")
                                            .replaceAll("_", " ")}
                                    </span>
                                </div>

                                <div className="mobile-deliveries-card-body">
                                    <div className="mobile-deliveries-card-item">
                                        <span>Order ID</span>
                                        <strong>
                                            #{delivery.orderId ?? "-"}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Customer</span>
                                        <strong>
                                            {delivery.customerName || "-"}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Delivery Date</span>
                                        <strong>
                                            {formatDate(delivery.deliveryDate)}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Trip</span>
                                        <strong>
                                            {delivery.tripNumber ?? "-"} /{" "}
                                            {delivery.totalTrips ?? "-"}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Vehicle</span>
                                        <strong>
                                            {delivery.vehicleType || "-"}
                                            {delivery.vehicleNumber
                                                ? ` (${delivery.vehicleNumber})`
                                                : ""}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Driver</span>
                                        <strong>
                                            {delivery.driverName || "-"}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Transport Mode</span>
                                        <strong>
                                            {delivery.transportMode || "-"}
                                        </strong>
                                    </div>

                                    <div className="mobile-deliveries-card-item">
                                        <span>Transport Cost</span>
                                        <strong>
                                            {formatCurrency(
                                                delivery.transportCost
                                            )}
                                        </strong>
                                    </div>
                                </div>

                                <div className="mobile-deliveries-card-actions">
                                    <button
                                        type="button"
                                        className="mobile-deliveries-action-btn"
                                        onClick={() =>
                                            onView?.(delivery.deliveryId)
                                        }
                                    >
                                        View
                                    </button>

                                    <button
                                        type="button"
                                        className="mobile-deliveries-action-btn"
                                        onClick={() =>
                                            onEdit?.(delivery.deliveryId)
                                        }
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="mobile-deliveries-action-btn danger"
                                        onClick={() =>
                                            openDeleteDialog(
                                                delivery.deliveryId
                                            )
                                        }
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* PAGINATION */}
                {totalRecords > 0 && (
                    <div className="mobile-deliveries-pagination">
                        <MobilePagination
                            totalRecords={totalRecords}
                            currentPage={currentPage}
                            pageSize={pageSize}
                            onPageChange={handlePageChange}
                            onPageSizeChange={handlePageSizeChange}
                        />
                    </div>
                )}
            </section>

            {/* SORT PICKER */}
            {showSortPicker && (
                <div
                    className="mobile-deliveries-picker-overlay"
                    onClick={() => setShowSortPicker(false)}
                >
                    <div
                        className="mobile-deliveries-picker"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mobile-deliveries-picker-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-deliveries-picker-header">
                            <h3 id="mobile-deliveries-picker-title">
                                Sort Deliveries By
                            </h3>

                            <button
                                type="button"
                                onClick={() => setShowSortPicker(false)}
                                aria-label="Close sort options"
                            >
                                ×
                            </button>
                        </div>

                        {SORT_OPTIONS.map((option) => (
                            <button
                                type="button"
                                key={option.value}
                                className={
                                    sortKey === option.value ? "active" : ""
                                }
                                onClick={() => handleSortChange(option.value)}
                            >
                                {option.label}
                                {sortKey === option.value && <span>✓</span>}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION */}
            <MobileConfirmDialog
                open={showDeleteDialog}
                title="Delete Delivery"
                message={`Are you sure you want to delete Delivery #${deletingId}?`}
                confirmLabel="Delete"
                onConfirm={confirmDelete}
                onCancel={closeDeleteDialog}
                loading={deleting}
                danger
            />
        </div>
    );
}

export default DeliveryList;
