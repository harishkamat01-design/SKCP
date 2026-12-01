
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet } from "../../../services/api";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";
import MobilePagination from "../../components/common/MobilePagination";
import "./Product.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "productId", label: "Product ID" },
    { value: "productCode", label: "Product Code" },
    { value: "productName", label: "Product Name" },
    { value: "size", label: "Size" },
    { value: "price", label: "Price" },
    { value: "status", label: "Status" },
];

const formatPrice = (price) => {
    const amount = Number(price);

    if (!Number.isFinite(amount)) return "—";

    return `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

export default function ProductList({
    onAdd,
    onView,
    onEdit,
    onDeleteSuccess,
    toast,
    onCloseToast,
}) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchKeyword, setSearchKeyword] = useState("");
    const [sortKey, setSortKey] = useState("productId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchProducts = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/products");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setProducts(records);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load products."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    const filteredProducts = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        const filtered = products.filter((product) => {
            if (!keyword) return true;

            return [
                product.productId,
                product.productCode,
                product.productName,
                product.size,
                product.price,
                product.status,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(keyword)
            );
        });

        return [...filtered].sort((a, b) => {
            const first = a?.[sortKey];
            const second = b?.[sortKey];

            let comparison;

            if (sortKey === "productId" || sortKey === "price") {
                comparison = Number(first ?? 0) - Number(second ?? 0);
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
    }, [products, searchKeyword, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedProducts = filteredProducts.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchKeyword, sortKey, sortDirection, pageSize]);

    const handlePageSizeChange = (newPageSize) => {
        const nextSize = Number(newPageSize);

        if (PAGE_SIZE_OPTIONS.includes(nextSize)) {
            setPageSize(nextSize);
            setCurrentPage(1);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget?.productId || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(`/api/products/${deleteTarget.productId}`);

            const deletedName = deleteTarget.productName;

            setDeleteTarget(null);

            onDeleteSuccess?.(
                `Product "${deletedName}" deleted successfully.`
            );

            await fetchProducts();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to delete product."
            );
        } finally {
            setDeleting(false);
        }
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    const handleReset = () => {
        setSearchKeyword("");
        setSortKey("productId");
        setSortDirection("desc");
        setCurrentPage(1);
    };

    const getStatusClass = (status) => {
        const normalized = String(status || "").toUpperCase();

        if (normalized === "ACTIVE") return "is-active";
        if (normalized === "INACTIVE") return "is-inactive";

        return "is-unknown";
    };

    return (
        <div className="mobile-product-page">
            <div className="mobile-product-page-header">
                <div>
                    <h2>Products</h2>
                    <p>Manage product details and pricing</p>
                </div>

                <button
                    type="button"
                    className="mobile-product-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            {toast && (
                <div className="mobile-product-toast">
                    <span>{toast.message}</span>

                    <button
                        type="button"
                        onClick={onCloseToast}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="mobile-product-toolbar">
                <div className="mobile-product-filter-heading">
                    <span>
                        Search Products ({filteredProducts.length})
                    </span>

                    {searchKeyword.trim() && (
                        <button
                            type="button"
                            className="mobile-product-clear-filter"
                            onClick={() => setSearchKeyword("")}
                        >
                            Clear Filter
                        </button>
                    )}
                </div>

                <input
                    className="mobile-product-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, code, name, size, price..."
                />

                <div className="mobile-product-sort-row">
                    <label htmlFor="product-sort">Sort by</label>

                    <select
                        id="product-sort"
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
                        className="mobile-product-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={`Sort ${
                            sortDirection === "asc"
                                ? "descending"
                                : "ascending"
                        }`}
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>

                    <button
                        type="button"
                        className="mobile-product-sort-reset"
                        onClick={handleReset}
                    >
                        Reset
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-product-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={fetchProducts}
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-product-state">
                    Loading products...
                </div>
            ) : paginatedProducts.length === 0 ? (
                <div className="mobile-product-empty">
                    <div>▦</div>

                    <strong>
                        {searchKeyword
                            ? "No matching products"
                            : "No products found"}
                    </strong>

                    <p>
                        {searchKeyword
                            ? "Try another search term."
                            : "Add a product to get started."}
                    </p>

                    {!searchKeyword && (
                        <button type="button" onClick={onAdd}>
                            + Add Product
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-product-results">
                        {paginatedProducts.map((product) => {
                            const status = String(
                                product.status || ""
                            ).toUpperCase();

                            return (
                                <article
                                    className="mobile-product-card"
                                    key={product.productId}
                                >
                                    <div className="mobile-product-card-heading">
                                        <div className="mobile-product-identity">
                                            <div className="mobile-product-avatar">
                                                {String(
                                                    product.productName || "P"
                                                )
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="mobile-product-identity-text">
                                                <strong>
                                                    {product.productName || "Unnamed Product"}
                                                </strong>

                                                <span>
                                                    ID: {product.productId ?? "—"}
                                                    {" · "}
                                                    Code: {product.productCode || "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-product-status ${getStatusClass(status)}`}
                                        >
                                            {status || "UNKNOWN"}
                                        </span>
                                    </div>

                                    <div className="mobile-product-card-details">
                                        <div>
                                            <span>Size</span>
                                            <strong>
                                                {product.size || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Price</span>
                                            <strong>
                                                {formatPrice(product.price)}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-product-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(product)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit(product)}
                                        >
                                            Edit
                                        </button>

                                        {status === "ACTIVE" ? (
                                            <button
                                                type="button"
                                                className="delete"
                                                onClick={() =>
                                                    setDeleteTarget(product)
                                                }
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
                        totalRecords={filteredProducts.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-product-total">
                {filteredProducts.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete Product?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.productName}?`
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
        </div>
    );
}
