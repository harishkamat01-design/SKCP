
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet } from "../../../services/api";

import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";
import MobilePagination from "../../components/common/MobilePagination";
import MobileToast from "../../components/common/MobileToast";

import "./Supplier.css";

const SEARCH_FIELDS = [
    "supplierId",
    "supplierName",
    "phone",
    "remarks",
    "status",
];

const SORT_OPTIONS = [
    { value: "supplierId", label: "Supplier ID" },
    { value: "supplierName", label: "Supplier Name" },
    { value: "phone", label: "Phone" },
    { value: "remarks", label: "Remarks" },
    { value: "status", label: "Status" },
];

function formatStatus(status) {
    if (!status) return "UNKNOWN";

    return String(status).toUpperCase().replace(/_/g, " ");
}

export default function SupplierList({
    onAdd,
    onView,
    onEdit,
    onDeleted,
    successMessage,
    onDismissSuccess,
}) {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [sortKey, setSortKey] = useState("supplierId");
    const [sortDirection, setSortDirection] = useState("desc");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchSuppliers = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/suppliers");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setSuppliers(records);
        } catch (err) {
            setError(
                err?.message || "Unable to load supplier records."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSuppliers();
    }, [fetchSuppliers]);

    const filteredSuppliers = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        return suppliers.filter((supplier) => {
            if (!keyword) return true;

            return SEARCH_FIELDS.some((field) =>
                String(supplier?.[field] ?? "")
                    .toLowerCase()
                    .includes(keyword)
            );
        });
    }, [suppliers, searchKeyword]);

    const sortedSuppliers = useMemo(() => {
        return [...filteredSuppliers].sort((first, second) => {
            const firstValue = first?.[sortKey];
            const secondValue = second?.[sortKey];

            let comparison;

            if (sortKey === "supplierId") {
                const firstNumber = Number(firstValue);
                const secondNumber = Number(secondValue);

                comparison =
                    Number.isNaN(firstNumber) ||
                    Number.isNaN(secondNumber)
                        ? String(firstValue ?? "").localeCompare(
                            String(secondValue ?? "")
                        )
                        : firstNumber - secondNumber;
            } else {
                comparison = String(firstValue ?? "").localeCompare(
                    String(secondValue ?? ""),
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
    }, [filteredSuppliers, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(sortedSuppliers.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedSuppliers = sortedSuppliers.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchKeyword, sortKey, sortDirection, pageSize]);

    const handlePageSizeChange = (newPageSize) => {
        setPageSize(Number(newPageSize));
        setCurrentPage(1);
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    const handleSortReset = () => {
        setSortKey("supplierId");
        setSortDirection("desc");
    };

    const handleClearFilters = () => {
        setSearchKeyword("");
        handleSortReset();
    };

    const handleDelete = async () => {
        if (!deleteTarget?.supplierId || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(
                `/api/suppliers/${deleteTarget.supplierId}`
            );

            setDeleteTarget(null);

            await fetchSuppliers();

            onDeleted?.("Supplier deleted successfully.");
        } catch (err) {
            setError(
                err?.message || "Unable to delete supplier."
            );
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="mobile-supplier-page">
            <MobileToast
                message={successMessage}
                type="success"
                onClose={onDismissSuccess}
            />

            <div className="mobile-supplier-page-header">
                <div>
                    <h2>Suppliers</h2>
                    <p>Manage supplier records</p>
                </div>

                <button
                    type="button"
                    className="mobile-supplier-add-button"
                    onClick={onAdd}
                >
                    <span aria-hidden="true">+</span> Add
                </button>
            </div>

            <div className="mobile-supplier-toolbar">
                <div className="mobile-supplier-filter-heading">
                    <span>Search Suppliers</span>

                    {(searchKeyword.trim() ||
                        sortKey !== "supplierId" ||
                        sortDirection !== "desc") && (
                        <button
                            type="button"
                            className="mobile-supplier-clear-filter"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <input
                    className="mobile-supplier-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, name, phone, remarks..."
                />

                <div className="mobile-supplier-sort-row">
                    <label htmlFor="supplier-sort">
                        Sort by
                    </label>

                    <select
                        id="supplier-sort"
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

                    {(sortKey !== "supplierId" ||
                        sortDirection !== "desc") && (
                        <button
                            type="button"
                            className="mobile-supplier-sort-reset"
                            onClick={handleSortReset}
                        >
                            Reset
                        </button>
                    )}

                    <button
                        type="button"
                        className="mobile-supplier-sort-direction"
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

            {error && (
                <div className="mobile-supplier-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={fetchSuppliers}
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-supplier-state">
                    Loading supplier records...
                </div>
            ) : paginatedSuppliers.length === 0 ? (
                <div className="mobile-supplier-empty">
                    <div aria-hidden="true">♙</div>

                    <strong>
                        {searchKeyword
                            ? "No matching suppliers found"
                            : "No supplier records found"}
                    </strong>

                    <p>
                        {searchKeyword
                            ? "Try another search term."
                            : "Add a supplier to get started."}
                    </p>

                    {!searchKeyword && (
                        <button
                            type="button"
                            onClick={onAdd}
                        >
                            + Add
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-supplier-results">
                        {paginatedSuppliers.map((supplier) => {
                            const status = formatStatus(supplier.status);
                            const isActive = status === "ACTIVE";

                            return (
                                <article
                                    className="mobile-supplier-card"
                                    key={supplier.supplierId}
                                >
                                    <div className="mobile-supplier-card-heading">
                                        <div className="mobile-supplier-identity">
                                            <div className="mobile-supplier-avatar">
                                                {(supplier.supplierName || "S")
                                                    .trim()
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="mobile-supplier-identity-text">
                                                <strong>
                                                    {supplier.supplierName || "—"}
                                                </strong>

                                                <span>
                                                    ID: {supplier.supplierId ?? "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-supplier-status ${
                                                status === "ACTIVE"
                                                    ? "is-active"
                                                    : status === "INACTIVE"
                                                        ? "is-inactive"
                                                        : "is-unknown"
                                            }`}
                                        >
                                            {status}
                                        </span>
                                    </div>

                                    <div className="mobile-supplier-card-details">
                                        <div>
                                            <span>Phone</span>
                                            <strong>
                                                {supplier.phone || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Remarks</span>
                                            <strong>
                                                {supplier.remarks || "—"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-supplier-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView?.(supplier)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit?.(supplier)}
                                        >
                                            Edit
                                        </button>

                                        {isActive ? (
                                            <button
                                                type="button"
                                                className="delete"
                                                onClick={() =>
                                                    setDeleteTarget(supplier)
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
                        totalRecords={sortedSuppliers.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-supplier-total">
                {filteredSuppliers.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete supplier?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.supplierName}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deleting}
                danger
            />
        </div>
    );
}
