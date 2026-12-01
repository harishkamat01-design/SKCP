
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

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

const formatNumber = (value) =>
    value === null || value === undefined || value === ""
        ? "—"
        : Number(value).toLocaleString("en-IN", {
              maximumFractionDigits: 2,
          });

const formatDate = (value) => {
    if (!value) return "—";

    const dateString = String(value);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
        ? new Date(
              Number(dateString.slice(0, 4)),
              Number(dateString.slice(5, 7)) - 1,
              Number(dateString.slice(8, 10))
          )
        : new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
          });
};

const SORT_OPTIONS = [
    { value: "finishedGoodsStockId", label: "Stock ID" },
    { value: "productName", label: "Product" },
    { value: "currentStockLevel", label: "Current Stock" },
    { value: "minimumStockLevel", label: "Minimum Stock" },
    { value: "status", label: "Stock Status" },
    { value: "lastUpdatedDate", label: "Last Updated" },
];

const FinishedGoodsStockList = ({
    onAdd,
    onView,
    onEdit,
    onNotify,
}) => {
    const [stockList, setStockList] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState("finishedGoodsStockId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [sortPickerOpen, setSortPickerOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [pageSize, setPageSize] = useState(10);

    const selectedSortLabel =
        SORT_OPTIONS.find((option) => option.value === sortBy)?.label ||
        "Stock ID";

    const fetchStock = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [stockResponse, productResponse] = await Promise.all([
                apiGet("/api/finished-goods-stock"),
                apiGet("/api/products"),
            ]);

            setStockList(unwrapArray(stockResponse));
            setProducts(unwrapArray(productResponse));
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStock();
    }, [fetchStock]);

    const enrichedStockList = useMemo(() => {
        return stockList.map((stock) => {
            const product = products.find(
                (item) =>
                    String(item.productId) === String(stock.productId)
            );

            return {
                ...stock,
                productName:
                    stock.productName ||
                    product?.productName ||
                    product?.name ||
                    "—",
                size: stock.size || product?.size || "—",
            };
        });
    }, [stockList, products]);

    const filteredStock = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        if (!search) return enrichedStockList;

        return enrichedStockList.filter((stock) =>
            [
                stock.finishedGoodsStockId,
                stock.productId,
                stock.productName,
                stock.size,
                stock.currentStockLevel,
                stock.minimumStockLevel,
                stock.status,
                stock.notes,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(search)
            )
        );
    }, [enrichedStockList, searchTerm]);

    const sortedStock = useMemo(() => {
        return [...filteredStock].sort((a, b) => {
            const first = a[sortBy];
            const second = b[sortBy];

            let comparison = 0;

            if (
                first !== null &&
                first !== undefined &&
                second !== null &&
                second !== undefined &&
                first !== "" &&
                second !== "" &&
                !Number.isNaN(Number(first)) &&
                !Number.isNaN(Number(second))
            ) {
                comparison = Number(first) - Number(second);
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    "en",
                    { numeric: true, sensitivity: "base" }
                );
            }

            return sortDirection === "asc" ? comparison : -comparison;
        });
    }, [filteredStock, sortBy, sortDirection]);

    const totalPages = Math.max(
    1,
    Math.ceil(sortedStock.length / pageSize)
    );

    const paginatedStock = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedStock.slice(startIndex, startIndex + pageSize);
    }, [sortedStock, currentPage, pageSize]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, sortBy, sortDirection]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const handleSortChange = (value) => {
        setSortBy(value);
        setSortDirection(
            value === "finishedGoodsStockId" ? "desc" : "asc"
        );
        setSortPickerOpen(false);
    };

    const clearFilters = () => {
        setSearchTerm("");
        setSortBy("finishedGoodsStockId");
        setSortDirection("desc");
        setCurrentPage(1);
        setSortPickerOpen(false);
    };

    const handleDelete = async () => {
        if (!deleteTarget || deleting) return;

        try {
            setDeleting(true);

            await apiDelete(
                `/api/finished-goods-stock/${deleteTarget.finishedGoodsStockId}`
            );

            setDeleteTarget(null);
            await fetchStock();

            onNotify?.("Finished Goods Stock deleted successfully.");
        } catch (err) {
            onNotify?.(getErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-fgs-page">
                <div className="mobile-fgs-header">
                    <div>
                        <h2>Finished Goods Stock</h2>
                        <p>View and manage finished goods inventory.</p>
                    </div>
                </div>

                <div className="mobile-fgs-message">
                    Loading finished goods stock...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-fgs-page">
            <div className="mobile-fgs-header">
                <div>
                    <h2>Finished Goods Stock</h2>
                    <p>View and manage finished goods inventory.</p>
                </div>

                <button
                    type="button"
                    className="mobile-fgs-add-button"
                    onClick={onAdd}
                >
                    + Add
                </button>
            </div>

            {error && (
                <div className="mobile-fgs-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={fetchStock}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="mobile-fgs-toolbar">
                <input
                    type="search"
                    className="mobile-fgs-search"
                    placeholder="Search stock, product, size, status..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    aria-label="Search finished goods stock"
                />

                <div className="mobile-fgs-filter-row">
                    <button
                        type="button"
                        className="mobile-fgs-picker-trigger"
                        onClick={() => setSortPickerOpen(true)}
                        aria-label="Sort finished goods stock by"
                        aria-haspopup="dialog"
                        aria-expanded={sortPickerOpen}
                    >
                        <span>{selectedSortLabel}</span>
                        <span aria-hidden="true">⌄</span>
                    </button>

                    <button
                        type="button"
                        className="mobile-fgs-sort-direction"
                        onClick={() =>
                            setSortDirection((previous) =>
                                previous === "asc" ? "desc" : "asc"
                            )
                        }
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

                <button
                    type="button"
                    className="mobile-fgs-clear-button"
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>
            </div>

            {!error && sortedStock.length === 0 ? (
                <div className="mobile-fgs-empty">
                    {searchTerm
                        ? "No finished goods stock records match your search."
                        : "No finished goods stock records found."}
                </div>
            ) : (
                <>
                    <div className="mobile-fgs-record-count">
                        Showing {paginatedStock.length} of {sortedStock.length}{" "}
                        records
                    </div>

                    <div className="mobile-fgs-list">
                        {paginatedStock.map((stock) => (
                            <article
                                className="mobile-fgs-card"
                                key={stock.finishedGoodsStockId}
                            >
                                <div className="mobile-fgs-card-header">
                                    <div>
                                        <h3>{stock.productName}</h3>
                                        <p>
                                            Stock ID: #
                                            {stock.finishedGoodsStockId}
                                        </p>
                                        <p>
                                            Product ID: {stock.productId ?? "—"}
                                            {" · "}
                                            Size: {stock.size}
                                        </p>
                                    </div>

                                    <span className="mobile-fgs-status">
                                        {stock.status || "—"}
                                    </span>
                                </div>

                                <div className="mobile-fgs-card-body">
                                    <div>
                                        <span>Current Stock</span>
                                        <strong>
                                            {formatNumber(
                                                stock.currentStockLevel
                                            )}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Minimum Stock</span>
                                        <strong>
                                            {formatNumber(
                                                stock.minimumStockLevel
                                            )}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Last Updated</span>
                                        <strong>
                                            {formatDate(stock.lastUpdatedDate)}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Stock Status</span>
                                        <strong>{stock.status || "—"}</strong>
                                    </div>
                                </div>

                                <div className="mobile-fgs-card-actions">
                                    <button
                                        type="button"
                                        onClick={() => onView?.(stock)}
                                    >
                                        View
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onEdit?.(stock)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="danger"
                                        onClick={() => setDeleteTarget(stock)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    <MobilePagination
                        totalRecords={sortedStock.length}
                        currentPage={currentPage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={(newSize) => {
                            setPageSize(newSize);
                            setCurrentPage(1);
                        }}
                    />
                </>
            )}

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete Finished Goods Stock"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete Finished Goods Stock #${deleteTarget.finishedGoodsStockId}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => {
                    if (!deleting) setDeleteTarget(null);
                }}
                loading={deleting}
                danger
            />

            {sortPickerOpen && (
                <div
                    className="mobile-fgs-picker-backdrop"
                    onClick={() => setSortPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-fgs-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sort finished goods stock by"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-fgs-picker-heading">
                            <h3>Sort Finished Goods Stock By</h3>

                            <button
                                type="button"
                                onClick={() => setSortPickerOpen(false)}
                                aria-label="Close sort selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-fgs-picker-options">
                            {SORT_OPTIONS.map((option) => (
                                <button
                                    type="button"
                                    key={option.value}
                                    className={
                                        sortBy === option.value ? "selected" : ""
                                    }
                                    onClick={() =>
                                        handleSortChange(option.value)
                                    }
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

export default FinishedGoodsStockList;
