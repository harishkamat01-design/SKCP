import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const STATUS_OPTIONS = ["CURING", "READY", "MOVED"];

const SORT_OPTIONS = [
    { value: "curingStockId", label: "Curing Stock ID" },
    { value: "productionId", label: "Production ID" },
    { value: "productionDate", label: "Production Date" },
    { value: "expectedReadyDate", label: "Expected Ready Date" },
    { value: "productName", label: "Product" },
    { value: "size", label: "Size" },
    { value: "quantity", label: "Quantity" },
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

const getExpectedReadyDate = (record) => {
    if (record.expectedReadyDate) {
        return String(record.expectedReadyDate).slice(0, 10);
    }

    if (!record.productionDate) return "";

    const date = new Date(`${record.productionDate}`.slice(0, 10));

    if (Number.isNaN(date.getTime())) return "";

    date.setDate(date.getDate() + 3);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const isReadyDateReached = (record) => {
    if (record.status !== "CURING") return false;

    const expectedDate = getExpectedReadyDate(record);
    if (!expectedDate) return false;

    const today = new Date();
    const localToday = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
    ].join("-");

    return localToday >= expectedDate;
};

const CuringStockList = ({ onAdd, onView, onEdit, onNotify }) => {
    const [curingStocks, setCuringStocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [productionDateFrom, setProductionDateFrom] = useState("");
    const [productionDateTo, setProductionDateTo] = useState("");
    const [dateFilterError, setDateFilterError] = useState("");

    const [sortBy, setSortBy] = useState("curingStockId");
    const [sortOrder, setSortOrder] = useState("desc");

    const [statusPickerOpen, setStatusPickerOpen] = useState(false);
    const [sortPickerOpen, setSortPickerOpen] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deletingCuringStock, setDeletingCuringStock] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortBy)?.label ||
        "Curing Stock ID";

    const closePickers = () => {
        setStatusPickerOpen(false);
        setSortPickerOpen(false);
    };

    const fetchCuringStocks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await apiGet("/api/curing-stock");

            setCuringStocks(
                unwrapArray(response).map((record) => ({
                    ...record,
                    expectedReadyDate: getExpectedReadyDate(record),
                }))
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCuringStocks();
    }, [fetchCuringStocks]);

    const filteredCuringStocks = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return curingStocks.filter((record) => {
            const matchesSearch =
                !keyword ||
                [
                    record.curingStockId,
                    record.productionId,
                    record.productId,
                    record.productName,
                    record.size,
                    record.quantity,
                    record.productionDate,
                    record.expectedReadyDate,
                    record.status,
                    record.remarks,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const matchesStatus =
                !statusFilter || record.status === statusFilter;

            const productionDate = String(
                record.productionDate || ""
            ).slice(0, 10);

            const matchesFrom =
                !productionDateFrom ||
                productionDate >= productionDateFrom;

            const matchesTo =
                !productionDateTo ||
                productionDate <= productionDateTo;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesFrom &&
                matchesTo
            );
        });
    }, [
        curingStocks,
        searchKeyword,
        statusFilter,
        productionDateFrom,
        productionDateTo,
    ]);

    const sortedCuringStocks = useMemo(() => {
        const records = [...filteredCuringStocks];

        records.sort((a, b) => {
            const first = a?.[sortBy];
            const second = b?.[sortBy];

            let comparison = 0;

            if (
                ["curingStockId", "productionId", "productId", "quantity"].includes(
                    sortBy
                )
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
    }, [filteredCuringStocks, sortBy, sortOrder]);

    const totalQuantity = useMemo(
        () =>
            filteredCuringStocks.reduce(
                (total, record) =>
                    total + Number(record.quantity || 0),
                0
            ),
        [filteredCuringStocks]
    );

    const totalPages = Math.max(
        1,
        Math.ceil(sortedCuringStocks.length / pageSize)
    );

    const paginatedCuringStocks = useMemo(() => {
        const startIndex = (currentPage - 1) * pageSize;

        return sortedCuringStocks.slice(
            startIndex,
            startIndex + pageSize
        );
    }, [sortedCuringStocks, currentPage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        statusFilter,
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
        setStatusFilter("");
        setProductionDateFrom("");
        setProductionDateTo("");
        setDateFilterError("");
        setSortBy("curingStockId");
        setSortOrder("desc");
        setCurrentPage(1);
        closePickers();
    };

    const handleDelete = async () => {
        if (!deletingCuringStock?.curingStockId) return;

        try {
            setDeleteLoading(true);

            await apiDelete(
                `/api/curing-stock/${deletingCuringStock.curingStockId}`
            );

            const deletedId = deletingCuringStock.curingStockId;

            setDeletingCuringStock(null);

            onNotify?.(
                `Curing Stock #${deletedId} deleted successfully.`
            );

            await fetchCuringStocks();
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleteLoading(false);
        }
    };

    return (
        <div className="mobile-curing-stock-page">
            <div className="mobile-curing-stock-header">
                <div>
                    <h2>Curing Stock</h2>
                    <p>Manage blocks currently undergoing curing.</p>
                </div>

                <button
                    type="button"
                    className="mobile-curing-stock-add-button"
                    onClick={onAdd}
                >
                    + Add
                </button>
            </div>

            <div className="mobile-curing-stock-toolbar">
                <input
                    type="search"
                    className="mobile-curing-stock-search"
                    placeholder="Search ID, product, size, status..."
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                />

                <div className="mobile-curing-stock-filters">
                    <button
                        type="button"
                        className="mobile-curing-stock-picker-trigger"
                        onClick={() => {
                            setSortPickerOpen(false);
                            setStatusPickerOpen(true);
                        }}
                        aria-label="Filter by curing stock status"
                        aria-haspopup="dialog"
                        aria-expanded={statusPickerOpen}
                    >
                        <span>{statusFilter || "All Statuses"}</span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <div className="mobile-curing-stock-date-filters">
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
                        <p className="mobile-curing-stock-filter-error">
                            {dateFilterError}
                        </p>
                    )}

                    <button
                        type="button"
                        className="mobile-curing-stock-clear-button"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </button>
                </div>

                <div className="mobile-curing-stock-sort-row">
                    <button
                        type="button"
                        className="mobile-curing-stock-picker-trigger"
                        onClick={() => {
                            setStatusPickerOpen(false);
                            setSortPickerOpen(true);
                        }}
                        aria-label="Sort curing stock records by"
                        aria-haspopup="dialog"
                        aria-expanded={sortPickerOpen}
                    >
                        <span>{selectedSortLabel}</span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-curing-stock-sort-direction"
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
            </div>

            {loading ? (
                <div className="mobile-curing-stock-message">
                    Loading curing stock records...
                </div>
            ) : error ? (
                <div className="mobile-curing-stock-error">
                    <p>{error}</p>
                    <button type="button" onClick={fetchCuringStocks}>
                        Retry
                    </button>
                </div>
            ) : (
                <>
                    <div className="mobile-curing-stock-summary">
                        <div>
                            <span>Total Records</span>
                            <strong>{filteredCuringStocks.length}</strong>
                        </div>

                        <div>
                            <span>Total Quantity</span>
                            <strong>{formatNumber(totalQuantity)}</strong>
                        </div>
                    </div>

                    {paginatedCuringStocks.length === 0 ? (
                        <div className="mobile-curing-stock-empty">
                            No curing stock records found.
                        </div>
                    ) : (
                        <div className="mobile-curing-stock-list">
                            {paginatedCuringStocks.map((record) => {
                                const readyDateReached =
                                    isReadyDateReached(record);

                                return (
                                    <article
                                        className="mobile-curing-stock-card"
                                        key={record.curingStockId}
                                    >
                                        <div className="mobile-curing-stock-card-header">
                                            <div>
                                                <strong>
                                                    Curing Stock #{record.curingStockId}
                                                </strong>
                                                <span>
                                                    Production #{record.productionId}
                                                </span>
                                            </div>

                                            <span
                                                className={`mobile-curing-stock-status ${
                                                    record.status === "CURING"
                                                        ? "curing"
                                                        : record.status === "READY"
                                                            ? "ready"
                                                            : record.status === "MOVED"
                                                                ? "moved"
                                                                : "other"
                                                }`}
                                            >
                                                {record.status || "UNKNOWN"}
                                            </span>
                                        </div>

                                        <div className="mobile-curing-stock-card-body">
                                            <div>
                                                <span>Product</span>
                                                <strong>
                                                    {record.productName || "-"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Size</span>
                                                <strong>
                                                    {record.size || "-"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Quantity</span>
                                                <strong>
                                                    {formatNumber(record.quantity)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Production Date</span>
                                                <strong>
                                                    {formatDate(record.productionDate)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Expected Ready</span>
                                                <strong
                                                    className={
                                                        readyDateReached
                                                            ? "ready-date-reached"
                                                            : ""
                                                    }
                                                >
                                                    {formatDate(
                                                        record.expectedReadyDate
                                                    )}
                                                    {readyDateReached ? " ✓" : ""}
                                                </strong>
                                            </div>
                                        </div>

                                        {record.remarks && (
                                            <div className="mobile-curing-stock-remarks">
                                                <span>Remarks</span>
                                                <p>{record.remarks}</p>
                                            </div>
                                        )}

                                        {readyDateReached && (
                                            <p className="mobile-curing-stock-ready-notice">
                                                Curing period completed. Ready for manual status update.
                                            </p>
                                        )}

                                        <div className="mobile-curing-stock-card-actions">
                                            <button
                                                type="button"
                                                onClick={() => onView(record)}
                                            >
                                                View
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onEdit(record)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="danger"
                                                onClick={() =>
                                                    setDeletingCuringStock(record)
                                                }
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}

                    <div className="mobile-curing-stock-pagination">
                        <MobilePagination
                            totalRecords={sortedCuringStocks.length}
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
                open={Boolean(deletingCuringStock)}
                title="Delete curing stock record?"
                message={
                    deletingCuringStock
                        ? `Are you sure you want to delete Curing Stock #${deletingCuringStock.curingStockId}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeletingCuringStock(null)}
                loading={deleteLoading}
                danger
            />

            {statusPickerOpen && (
                <div
                    className="mobile-curing-stock-picker-backdrop"
                    onClick={() => setStatusPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-curing-stock-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Filter by curing stock status"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-curing-stock-picker-heading">
                            <h3>Select Curing Status</h3>
                            <button
                                type="button"
                                onClick={() => setStatusPickerOpen(false)}
                                aria-label="Close status selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-curing-stock-picker-options">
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

                            {STATUS_OPTIONS.map((status) => (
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

            {sortPickerOpen && (
                <div
                    className="mobile-curing-stock-picker-backdrop"
                    onClick={() => setSortPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-curing-stock-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sort curing stock records by"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-curing-stock-picker-heading">
                            <h3>Sort Curing Stock By</h3>
                            <button
                                type="button"
                                onClick={() => setSortPickerOpen(false)}
                                aria-label="Close sort selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-curing-stock-picker-options">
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
};

export default CuringStockList;
