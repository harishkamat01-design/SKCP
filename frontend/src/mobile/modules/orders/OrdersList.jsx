
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const ORDER_STATUSES = [
    "PENDING",
    "CONFIRMED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
];

const SORT_OPTIONS = [
    { value: "orderId", label: "Order ID" },
    { value: "orderDate", label: "Order Date" },
    { value: "expectedDeliveryDate", label: "Expected Delivery" },
    { value: "customerName", label: "Customer" },
    { value: "totalAmount", label: "Order Amount" },
    { value: "paidAmount", label: "Paid Amount" },
    { value: "balance", label: "Balance" },
    { value: "paymentStatus", label: "Payment Status" },
    { value: "orderStatus", label: "Order Status" },
];

const unwrapArray = (response) => {
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response)) return response;
    return [];
};

const unwrapObject = (response) =>
    response?.data?.data ?? response?.data ?? response ?? {};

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

const getCustomerName = (order) =>
    order.customerName ||
    (order.customerId ? `Customer #${order.customerId}` : "-");

const getItemCount = (order) =>
    Array.isArray(order.items) ? order.items.length : 0;

const getPaymentStatusClass = (status) => {
    const value = String(status || "").toUpperCase();

    if (value === "PAID") return "paid";
    if (value === "PARTIALLY_PAID") return "partial";
    if (value === "UNPAID" || value === "PENDING") return "unpaid";

    return "other";
};

const getOrderStatusClass = (status) => {
    const value = String(status || "").toUpperCase();

    if (value === "COMPLETED") return "completed";
    if (value === "CANCELLED") return "cancelled";
    if (value === "CONFIRMED") return "confirmed";
    if (value === "IN_PROGRESS") return "in-progress";

    return "other";
};

const OrdersList = ({ onAdd, onView, onEdit, onNotify }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [orderStatusFilter, setOrderStatusFilter] = useState("");
    const [orderDateFrom, setOrderDateFrom] = useState("");
    const [orderDateTo, setOrderDateTo] = useState("");
    const [dateFilterError, setDateFilterError] = useState("");

    const [sortBy, setSortBy] = useState("orderId");
    const [sortOrder, setSortOrder] = useState("desc");

    const [statusPickerOpen, setStatusPickerOpen] = useState(false);
    const [sortPickerOpen, setSortPickerOpen] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deletingOrder, setDeletingOrder] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortBy)?.label ||
        "Order ID";

    const closePickers = () => {
        setStatusPickerOpen(false);
        setSortPickerOpen(false);
    };

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await apiGet("/api/orders");
            const orderRecords = unwrapArray(response);

            const detailedOrders = await Promise.all(
                orderRecords.map(async (order) => {
                    try {
                        const detailResponse = await apiGet(
                            `/api/orders/${order.orderId}`
                        );

                        const detail = unwrapObject(detailResponse);

                        return {
                            ...order,
                            ...detail,
                        };
                    } catch {
                        return order;
                    }
                })
            );

            setOrders(detailedOrders);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const filteredOrders = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return orders.filter((order) => {
            const matchesSearch =
                !keyword ||
                [
                    order.orderId,
                    order.customerId,
                    order.customerName,
                    order.orderDate,
                    order.expectedDeliveryDate,
                    order.orderStatus,
                    order.paymentStatus,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const matchesStatus =
                !orderStatusFilter ||
                String(order.orderStatus || "").toUpperCase() ===
                    orderStatusFilter;

            const orderDate = String(order.orderDate || "").slice(0, 10);

            const matchesFrom =
                !orderDateFrom || orderDate >= orderDateFrom;

            const matchesTo =
                !orderDateTo || orderDate <= orderDateTo;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesFrom &&
                matchesTo
            );
        });
    }, [
        orders,
        searchKeyword,
        orderStatusFilter,
        orderDateFrom,
        orderDateTo,
    ]);

    const sortedOrders = useMemo(() => {
        const records = [...filteredOrders];

        records.sort((a, b) => {
            const first = a?.[sortBy];
            const second = b?.[sortBy];

            let comparison = 0;

            if (
                ["orderId", "totalAmount", "paidAmount", "balance"].includes(
                    sortBy
                )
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
    }, [filteredOrders, sortBy, sortOrder]);

    const totalOrderAmount = useMemo(
        () =>
            filteredOrders.reduce(
                (total, order) => total + Number(order.totalAmount || 0),
                0
            ),
        [filteredOrders]
    );

    const totalPaidAmount = useMemo(
        () =>
            filteredOrders.reduce(
                (total, order) => total + Number(order.paidAmount || 0),
                0
            ),
        [filteredOrders]
    );

    const totalBalance = useMemo(
        () =>
            filteredOrders.reduce(
                (total, order) => total + Number(order.balance || 0),
                0
            ),
        [filteredOrders]
    );

    const totalPages = Math.max(
        1,
        Math.ceil(sortedOrders.length / pageSize)
    );

    const paginatedOrders = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedOrders.slice(startIndex, startIndex + pageSize);
    }, [sortedOrders, currentPage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        orderStatusFilter,
        orderDateFrom,
        orderDateTo,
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
            setOrderDateFrom(value);

            if (value && orderDateTo && value > orderDateTo) {
                setDateFilterError(
                    "From date cannot be later than To date."
                );
            } else {
                setDateFilterError("");
            }
        } else {
            setOrderDateTo(value);

            if (value && orderDateFrom && orderDateFrom > value) {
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
        setOrderStatusFilter("");
        setOrderDateFrom("");
        setOrderDateTo("");
        setDateFilterError("");
        setSortBy("orderId");
        setSortOrder("desc");
        setCurrentPage(1);
        closePickers();
    };

    const handleDelete = async () => {
        if (!deletingOrder?.orderId) return;

        try {
            setDeleteLoading(true);

            await apiDelete(
                `/api/orders/${deletingOrder.orderId}`
            );

            const deletedId = deletingOrder.orderId;

            setDeletingOrder(null);

            onNotify?.(
                `Order #${deletedId} deleted successfully.`
            );

            await fetchOrders();
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="mobile-orders-module">
            <div className="mobile-orders-page">
                <div className="mobile-orders-header">
                    <div>
                        <h2>Orders</h2>
                        <p>Manage customer orders</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-orders-add-button"
                        onClick={onAdd}
                    >
                        + Add Order
                    </button>
                </div>

                <div className="mobile-orders-toolbar">
                    <input
                        type="search"
                        className="mobile-orders-search"
                        placeholder="Search order, customer, status..."
                        value={searchKeyword}
                        onChange={(event) =>
                            setSearchKeyword(event.target.value)
                        }
                    />

                    <div className="mobile-orders-filters">
                        <button
                            type="button"
                            className="mobile-orders-picker-trigger"
                            onClick={() => {
                                setSortPickerOpen(false);
                                setStatusPickerOpen(true);
                            }}
                            aria-label="Filter by order status"
                            aria-haspopup="dialog"
                            aria-expanded={statusPickerOpen}
                        >
                            <span>
                                {orderStatusFilter || "All Order Statuses"}
                            </span>
                            <span aria-hidden="true">⌄</span>
                        </button>

                        <div className="mobile-orders-date-filters">
                            <label>
                                <span>From</span>
                                <input
                                    type="date"
                                    value={orderDateFrom}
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
                                    value={orderDateTo}
                                    onChange={(event) =>
                                        handleDateChange(
                                            "to",
                                            event.target.value
                                        )
                                    }
                                />
                            </label>
                        </div>

                        <button
                            type="button"
                            className="mobile-orders-clear-button"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </button>
                    </div>

                    {dateFilterError && (
                        <p
                            className="mobile-orders-filter-error"
                            role="alert"
                        >
                            {dateFilterError}
                        </p>
                    )}

                    <div className="mobile-orders-sort-row">
                        <button
                            type="button"
                            className="mobile-orders-picker-trigger"
                            onClick={() => {
                                setStatusPickerOpen(false);
                                setSortPickerOpen(true);
                            }}
                            aria-label="Sort orders by"
                            aria-haspopup="dialog"
                            aria-expanded={sortPickerOpen}
                        >
                            <span>{selectedSortLabel}</span>
                            <span aria-hidden="true">⌄</span>
                        </button>

                        <button
                            type="button"
                            className="mobile-orders-sort-direction"
                            onClick={() =>
                                setSortOrder((previous) =>
                                    previous === "asc" ? "desc" : "asc"
                                )
                            }
                            aria-label={`Sort ${
                                sortOrder === "asc"
                                    ? "descending"
                                    : "ascending"
                            }`}
                        >
                            {sortOrder === "asc" ? "↑" : "↓"}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="mobile-orders-message">
                        Loading orders...
                    </div>
                ) : error ? (
                    <div className="mobile-orders-error">
                        <p>{error}</p>
                        <button type="button" onClick={fetchOrders}>
                            Retry
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="mobile-orders-summary">
                            <div className="mobile-orders-summary-card">
                                <span>Total Orders</span>
                                <strong>{filteredOrders.length}</strong>
                            </div>

                            <div className="mobile-orders-summary-card">
                                <span>Order Amount</span>
                                <strong>
                                    {formatCurrency(totalOrderAmount)}
                                </strong>
                            </div>

                            <div className="mobile-orders-summary-card">
                                <span>Paid Amount</span>
                                <strong>
                                    {formatCurrency(totalPaidAmount)}
                                </strong>
                            </div>

                            <div className="mobile-orders-summary-card">
                                <span>Balance</span>
                                <strong>
                                    {formatCurrency(totalBalance)}
                                </strong>
                            </div>
                        </div>

                        {paginatedOrders.length === 0 ? (
                            <div className="mobile-orders-empty">
                                No orders found.
                            </div>
                        ) : (
                            <div className="mobile-orders-list">
                                {paginatedOrders.map((order) => (
                                    <article
                                        className="mobile-orders-card"
                                        key={order.orderId}
                                    >
                                        <div className="mobile-orders-card-header">
                                            <div className="mobile-orders-card-title">
                                                <strong>
                                                    Order #{order.orderId}
                                                </strong>
                                                <span>
                                                    {formatDate(order.orderDate)}
                                                </span>
                                            </div>

                                            <span
                                                className={`mobile-orders-status ${
                                                    getOrderStatusClass(
                                                        order.orderStatus
                                                    )
                                                }`}
                                            >
                                                {order.orderStatus || "UNKNOWN"}
                                            </span>
                                        </div>

                                        <div className="mobile-orders-card-body">
                                            <div>
                                                <span>Customer</span>
                                                <strong>
                                                    {getCustomerName(order)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Expected Delivery</span>
                                                <strong>
                                                    {formatDate(
                                                        order.expectedDeliveryDate
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Items</span>
                                                <strong>
                                                    {getItemCount(order)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Order Amount</span>
                                                <strong>
                                                    {formatCurrency(
                                                        order.totalAmount
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Paid Amount</span>
                                                <strong>
                                                    {formatCurrency(
                                                        order.paidAmount
                                                    )}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Balance</span>
                                                <strong>
                                                    {formatCurrency(
                                                        order.balance
                                                    )}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="mobile-orders-card-payment">
                                            <span>Payment Status</span>

                                            <strong
                                                className={`mobile-orders-payment-status ${
                                                    getPaymentStatusClass(
                                                        order.paymentStatus
                                                    )
                                                }`}
                                            >
                                                {order.paymentStatus || "UNKNOWN"}
                                            </strong>
                                        </div>

                                        <div className="mobile-orders-card-actions">
                                            <button
                                                type="button"
                                                onClick={() => onView(order)}
                                            >
                                                View
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onEdit(order)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() =>
                                                    setDeletingOrder(order)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        <div className="mobile-orders-pagination">
                            <MobilePagination
                                totalRecords={sortedOrders.length}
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

                <MobileConfirmDialog
                    open={Boolean(deletingOrder)}
                    title="Delete order?"
                    message={
                        deletingOrder
                            ? `Are you sure you want to delete Order #${deletingOrder.orderId}?`
                            : ""
                    }
                    confirmLabel="Delete"
                    onConfirm={handleDelete}
                    onCancel={() => setDeletingOrder(null)}
                    loading={deleteLoading}
                    danger
                />

                {statusPickerOpen && (
                    <div
                        className="mobile-orders-picker-backdrop"
                        onClick={() => setStatusPickerOpen(false)}
                        role="presentation"
                    >
                        <div
                            className="mobile-orders-picker-sheet"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Filter by order status"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="mobile-orders-picker-heading">
                                <h3>Filter by Order Status</h3>
                                <button
                                    type="button"
                                    onClick={() => setStatusPickerOpen(false)}
                                    aria-label="Close status selector"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="mobile-orders-picker-options">
                                <button
                                    type="button"
                                    className={
                                        !orderStatusFilter ? "selected" : ""
                                    }
                                    onClick={() => {
                                        setOrderStatusFilter("");
                                        setStatusPickerOpen(false);
                                    }}
                                >
                                    All Order Statuses
                                </button>

                                {ORDER_STATUSES.map((status) => (
                                    <button
                                        type="button"
                                        key={status}
                                        className={
                                            orderStatusFilter === status
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() => {
                                            setOrderStatusFilter(status);
                                            setStatusPickerOpen(false);
                                        }}
                                    >
                                        {status.replaceAll("_", " ")}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {sortPickerOpen && (
                    <div
                        className="mobile-orders-picker-backdrop"
                        onClick={() => setSortPickerOpen(false)}
                        role="presentation"
                    >
                        <div
                            className="mobile-orders-picker-sheet"
                            role="dialog"
                            aria-modal="true"
                            aria-label="Sort orders by"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="mobile-orders-picker-heading">
                                <h3>Sort Orders By</h3>
                                <button
                                    type="button"
                                    onClick={() => setSortPickerOpen(false)}
                                    aria-label="Close sort selector"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="mobile-orders-picker-options">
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
        </div>
    );
};

export default OrdersList;
