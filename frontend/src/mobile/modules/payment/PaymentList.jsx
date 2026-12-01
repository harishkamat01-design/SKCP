
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const unwrapArray = (response) => {
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data)) return response.data;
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

    const dateValue = String(value).slice(0, 10);
    const date = new Date(`${dateValue}T00:00:00`);

    if (Number.isNaN(date.getTime())) return dateValue;

    return date.toLocaleDateString("en-GB");
};

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    });

const getActiveAllocations = (payment, allocations) =>
    allocations.filter(
        (allocation) =>
            Number(allocation.paymentId) === Number(payment.paymentId) &&
            String(allocation.recordStatus || "").toUpperCase() === "ACTIVE"
    );

const getAllocationSummary = (payment, allocations) => {
    const activeAllocations = getActiveAllocations(payment, allocations);

    const totalAmount = Number(payment.totalAmountReceived || 0);

    const allocatedAmount = activeAllocations.reduce(
        (total, allocation) =>
            total + Number(allocation.allocatedAmount || 0),
        0
    );

    return {
        allocatedAmount,
        unallocatedAmount: Math.max(0, totalAmount - allocatedAmount),
        hasActiveAllocations: activeAllocations.length > 0,
        orderIds: activeAllocations
            .map((allocation) => allocation.orderId)
            .filter(Boolean),
    };
};

const SORT_OPTIONS = [
    { value: "paymentId", label: "Payment ID" },
    { value: "paymentDate", label: "Payment Date" },
    { value: "customerName", label: "Customer Name" },
    { value: "totalAmountReceived", label: "Amount Received" },
    { value: "paymentMode", label: "Payment Mode" },
    { value: "paymentStatus", label: "Payment Status" },
];

const getSortValue = (payment, field) => {
    switch (field) {
        case "paymentId":
            return Number(payment.paymentId || 0);

        case "paymentDate":
            return String(payment.paymentDate || "").slice(0, 10);

        case "customerName":
            return String(
                payment.customerName ||
                payment.customerId ||
                ""
            ).toLowerCase();

        case "totalAmountReceived":
            return Number(payment.totalAmountReceived || 0);

        case "paymentMode":
            return String(payment.paymentMode || "").toLowerCase();

        case "paymentStatus":
            return String(payment.paymentStatus || "").toLowerCase();

        default:
            return Number(payment.paymentId || 0);
    }
};

const PaymentList = ({ onAdd, onView, onEdit, onNotify }) => {
    const [payments, setPayments] = useState([]);
    const [allocations, setAllocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const [appliedSearchTerm, setAppliedSearchTerm] = useState("");
    const [appliedDateFrom, setAppliedDateFrom] = useState("");
    const [appliedDateTo, setAppliedDateTo] = useState("");
    const [filterError, setFilterError] = useState("");

    const [sortField, setSortField] = useState("paymentId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [showSortPicker, setShowSortPicker] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deletingPayment, setDeletingPayment] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const fetchPayments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [paymentResponse, allocationResponse] =
                await Promise.all([
                    apiGet("/api/payments"),
                    apiGet("/api/payment-allocations"),
                ]);

            setPayments(unwrapArray(paymentResponse));
            setAllocations(unwrapArray(allocationResponse));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const handleSearch = (event) => {
        event.preventDefault();

        if (dateFrom && dateTo && dateFrom > dateTo) {
            setFilterError("From date cannot be later than To date.");
            return;
        }

        setFilterError("");
        setAppliedSearchTerm(searchTerm.trim());
        setAppliedDateFrom(dateFrom);
        setAppliedDateTo(dateTo);
        setCurrentPage(1);
    };

    const handleClearFilter = () => {
        setSearchTerm("");
        setDateFrom("");
        setDateTo("");

        setAppliedSearchTerm("");
        setAppliedDateFrom("");
        setAppliedDateTo("");

        setFilterError("");
        setCurrentPage(1);
    };

    const handleSortFieldChange = (field) => {
        setSortField(field);
        setCurrentPage(1);
        setShowSortPicker(false);
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
        setCurrentPage(1);
    };

    const filteredPayments = useMemo(() => {
        const keyword = appliedSearchTerm.toLowerCase();

        return payments.filter((payment) => {
            const summary = getAllocationSummary(payment, allocations);

            const matchesSearch =
                !keyword ||
                [
                    payment.paymentId,
                    payment.customerId,
                    payment.customerName,
                    payment.paymentDate,
                    payment.totalAmountReceived,
                    payment.paymentMode,
                    payment.receivedBy,
                    payment.paymentStatus,
                    summary.orderIds.join(" "),
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const paymentDate = String(
                payment.paymentDate || ""
            ).slice(0, 10);

            const matchesFrom =
                !appliedDateFrom || paymentDate >= appliedDateFrom;

            const matchesTo =
                !appliedDateTo || paymentDate <= appliedDateTo;

            return matchesSearch && matchesFrom && matchesTo;
        });
    }, [
        payments,
        allocations,
        appliedSearchTerm,
        appliedDateFrom,
        appliedDateTo,
    ]);

    const sortedPayments = useMemo(() => {
        return [...filteredPayments].sort((a, b) => {
            const valueA = getSortValue(a, sortField);
            const valueB = getSortValue(b, sortField);

            let comparison = 0;

            if (
                typeof valueA === "number" &&
                typeof valueB === "number"
            ) {
                comparison = valueA - valueB;
            } else {
                comparison = String(valueA).localeCompare(
                    String(valueB),
                    undefined,
                    { numeric: true, sensitivity: "base" }
                );
            }

            return sortDirection === "asc"
                ? comparison
                : -comparison;
        });
    }, [filteredPayments, sortField, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(sortedPayments.length / pageSize)
    );

    const paginatedPayments = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedPayments.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [sortedPayments, currentPage, pageSize]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const handleDelete = async () => {
        if (!deletingPayment?.paymentId) return;

        const summary = getAllocationSummary(
            deletingPayment,
            allocations
        );

        if (summary.hasActiveAllocations) {
            setDeletingPayment(null);
            onNotify?.(
                "This payment has active allocations and cannot be deleted."
            );
            return;
        }

        try {
            setDeleteLoading(true);

            await apiDelete(
                `/api/payments/${deletingPayment.paymentId}`
            );

            const deletedId = deletingPayment.paymentId;

            setDeletingPayment(null);

            onNotify?.(
                `Payment #${deletedId} deleted successfully.`
            );

            await fetchPayments();
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleteLoading(false);
        }
    };

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortField)?.label ||
        "Payment ID";

    return (
        <div className="mobile-payment-list">
            <div className="mobile-payment-header">
                <div>
                    <h2>Payments</h2>
                    <p>Manage customer payments</p>
                </div>

                <button
                    type="button"
                    className="mobile-payment-add-button"
                    onClick={onAdd}
                >
                    + Add Payment
                </button>
            </div>

            <form
                className="mobile-payment-filters"
                onSubmit={handleSearch}
            >
                <div className="mobile-payment-search">
                    <input
                        type="search"
                        placeholder="Search payment, customer, order..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />
                </div>

                <div className="mobile-payment-date-fields">
                    <label className="mobile-payment-date-field">
                        <span>From Date</span>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(event) =>
                                setDateFrom(event.target.value)
                            }
                        />
                    </label>

                    <label className="mobile-payment-date-field">
                        <span>To Date</span>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(event) =>
                                setDateTo(event.target.value)
                            }
                        />
                    </label>
                </div>

                {filterError && (
                    <p
                        className="mobile-payment-filter-error"
                        role="alert"
                    >
                        {filterError}
                    </p>
                )}

                {/* Sorting controls are now inside the filter tile */}
                <div className="mobile-payment-sort-controls">
                    <button
                        type="button"
                        className="mobile-payment-sort-field"
                        onClick={() => setShowSortPicker(true)}
                        aria-label="Choose payment sort field"
                    >
                        <span>Sort By: {selectedSortLabel}</span>
                        <span aria-hidden="true">▾</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-payment-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={
                            sortDirection === "asc"
                                ? "Sort descending"
                                : "Sort ascending"
                        }
                        title={
                            sortDirection === "asc"
                                ? "Ascending"
                                : "Descending"
                        }
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                </div>

                <div className="mobile-payment-filter-actions">
                    <button
                        type="submit"
                        className="mobile-payment-search-btn"
                    >
                        Search
                    </button>

                    <button
                        type="button"
                        className="mobile-payment-clear-btn"
                        onClick={handleClearFilter}
                    >
                        Clear Filter
                    </button>
                </div>
            </form>

            {loading ? (
                <div className="mobile-payment-message">
                    Loading payments...
                </div>
            ) : error ? (
                <div className="mobile-payment-error">
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={fetchPayments}
                    >
                        Retry
                    </button>
                </div>
            ) : (
                <>
                    {paginatedPayments.length === 0 ? (
                        <div className="mobile-payment-empty">
                            No payments found.
                        </div>
                    ) : (
                        <div className="mobile-payment-cards">
                            {paginatedPayments.map((payment) => {
                                const summary = getAllocationSummary(
                                    payment,
                                    allocations
                                );

                                return (
                                    <article
                                        className="mobile-payment-card"
                                        key={payment.paymentId}
                                    >
                                        <div className="mobile-payment-card-header">
                                            <div>
                                                <strong>
                                                    Payment #{payment.paymentId}
                                                </strong>
                                                <span>
                                                    {formatDate(payment.paymentDate)}
                                                </span>
                                            </div>

                                            <span
                                                className={`mobile-payment-status ${String(
                                                    payment.paymentStatus || "UNKNOWN"
                                                ).toLowerCase()}`}
                                            >
                                                {payment.paymentStatus || "UNKNOWN"}
                                            </span>
                                        </div>

                                        <div className="mobile-payment-info">
                                            <div>
                                                <span>Customer</span>
                                                <strong>
                                                    {payment.customerName ||
                                                        (payment.customerId
                                                            ? `Customer #${payment.customerId}`
                                                            : "-")}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Payment Date</span>
                                                <strong>
                                                    {formatDate(payment.paymentDate)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Amount Received</span>
                                                <strong>
                                                    {formatCurrency(
                                                        payment.totalAmountReceived
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Payment Mode</span>
                                                <strong>
                                                    {payment.paymentMode || "-"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Allocated</span>
                                                <strong>
                                                    {formatCurrency(
                                                        summary.allocatedAmount
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Unallocated</span>
                                                <strong>
                                                    {formatCurrency(
                                                        summary.unallocatedAmount
                                                    )}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="mobile-payment-card-actions">
                                            <button
                                                type="button"
                                                onClick={() => onView?.(payment)}
                                            >
                                                View
                                            </button>

                                            {!summary.hasActiveAllocations && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onEdit?.(payment)
                                                        }
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="danger"
                                                        onClick={() =>
                                                            setDeletingPayment(payment)
                                                        }
                                                    >
                                                        Delete
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    <div className="mobile-payment-pagination">
                        <MobilePagination
                            totalRecords={sortedPayments.length}
                            currentPage={currentPage}
                            pageSize={pageSize}
                            onPageChange={setCurrentPage}
                            onPageSizeChange={(size) => {
                                setPageSize(Number(size));
                                setCurrentPage(1);
                            }}
                        />
                    </div>
                </>
            )}

            {showSortPicker && (
                <div
                    className="mobile-payment-picker-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowSortPicker(false);
                        }
                    }}
                >
                    <section
                        className="mobile-payment-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sort payments"
                    >
                        <div className="mobile-payment-picker-header">
                            <h3>Sort Payments By</h3>
                            <button
                                type="button"
                                onClick={() => setShowSortPicker(false)}
                                aria-label="Close sort options"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-payment-picker-options">
                            {SORT_OPTIONS.map((option) => (
                                <button
                                    type="button"
                                    key={option.value}
                                    className={
                                        sortField === option.value
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleSortFieldChange(option.value)
                                    }
                                >
                                    <span>{option.label}</span>
                                    {sortField === option.value && (
                                        <span aria-hidden="true">✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </section>
                </div>
            )}

            <MobileConfirmDialog
                open={Boolean(deletingPayment)}
                title="Delete payment?"
                message={
                    deletingPayment
                        ? `Are you sure you want to delete Payment #${deletingPayment.paymentId}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeletingPayment(null)}
                loading={deleteLoading}
                danger
            />
        </div>
    );
};

export default PaymentList;
