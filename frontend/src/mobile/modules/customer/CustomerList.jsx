
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet } from "../../../services/api";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";
import MobilePagination from "../../components/common/MobilePagination";
import MobileToast from "../../components/common/MobileToast";

import "./Customer.css";

const SEARCH_FIELDS = [
    "customerId",
    "customerName",
    "mobileNumber",
    "alternateMobile",
    "address",
    "village",
    "city",
    "pincode",
    "gstNumber",
    "status",
];

const SORT_OPTIONS = [
    { value: "customerId", label: "Customer ID" },
    { value: "customerName", label: "Customer Name" },
    { value: "mobileNumber", label: "Mobile Number" },
    { value: "village", label: "Village" },
    { value: "city", label: "City" },
    { value: "status", label: "Status" },
];

function formatStatus(status) {
    return String(status || "UNKNOWN").toUpperCase();
}

function formatCustomerId(id) {
    return id == null ? "—" : `#${id}`;
}

export default function CustomerList({
    onAdd,
    onView,
    onEdit,
    onDeleted,
    successMessage,
    onDismissSuccess,
}) {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [dateError, setDateError] = useState("");

    const [sortKey, setSortKey] = useState("customerId");
    const [sortDirection, setSortDirection] = useState("desc");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchCustomers = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/customers");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setCustomers(records);
        } catch (err) {
            setError(err?.message || "Unable to load customers.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCustomers();
    }, [fetchCustomers]);

    const filteredCustomers = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        const filtered = customers.filter((customer) => {
            const matchesSearch =
                !keyword ||
                SEARCH_FIELDS.some((field) =>
                    String(customer?.[field] ?? "")
                        .toLowerCase()
                        .includes(keyword)
                );

            if (!matchesSearch) return false;

            const createdDate = customer?.createdAt
                ? new Date(customer.createdAt)
                : null;

            if (dateFrom) {
                if (!createdDate || Number.isNaN(createdDate.getTime())) {
                    return false;
                }

                const fromDate = new Date(`${dateFrom}T00:00:00`);

                if (createdDate < fromDate) return false;
            }

            if (dateTo) {
                if (!createdDate || Number.isNaN(createdDate.getTime())) {
                    return false;
                }

                const toDate = new Date(`${dateTo}T23:59:59.999`);

                if (createdDate > toDate) return false;
            }

            return true;
        });

        return [...filtered].sort((a, b) => {
            const first = a?.[sortKey];
            const second = b?.[sortKey];

            let comparison;

            if (sortKey === "customerId") {
                comparison = Number(first ?? 0) - Number(second ?? 0);
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    undefined,
                    { numeric: true, sensitivity: "base" }
                );
            }

            return sortDirection === "asc" ? comparison : -comparison;
        });
    }, [
        customers,
        searchKeyword,
        dateFrom,
        dateTo,
        sortKey,
        sortDirection,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredCustomers.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedCustomers = filteredCustomers.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchKeyword, dateFrom, dateTo, sortKey, sortDirection, pageSize]);

    const handleDateChange = (type, value) => {
        const nextFrom = type === "from" ? value : dateFrom;
        const nextTo = type === "to" ? value : dateTo;

        if (nextFrom && nextTo && nextFrom > nextTo) {
            setDateError("From date cannot be later than To date.");
        } else {
            setDateError("");
        }

        if (type === "from") setDateFrom(value);
        if (type === "to") setDateTo(value);
    };

    const handleSortChange = (value) => {
        if (value === sortKey) {
            setSortDirection((previous) =>
                previous === "asc" ? "desc" : "asc"
            );
            return;
        }

        setSortKey(value);
        setSortDirection(value === "customerId" ? "desc" : "asc");
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    const handleSortReset = () => {
        setSortKey("customerId");
        setSortDirection("desc");
    };

    const handlePageSizeChange = (newPageSize) => {
        setPageSize(Number(newPageSize));
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearchKeyword("");
        setDateFrom("");
        setDateTo("");
        setDateError("");
    };

    const handleDelete = async () => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(
                `/api/customers/${deleteTarget.customerId}`
            );

            setDeleteTarget(null);
            await fetchCustomers();

            onDeleted?.("Customer deleted successfully.");
        } catch (err) {
            setError(err?.message || "Unable to delete customer.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="mobile-customer-page">
            <MobileToast
                message={successMessage}
                type="success"
                onClose={onDismissSuccess}
            />

            <div className="mobile-customer-page-header">
                <div>
                    <h2>Customers</h2>
                    <p>Manage customer records</p>
                </div>

                <button
                    type="button"
                    className="mobile-customer-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <div className="mobile-customer-toolbar">
                <div className="mobile-customer-filter-heading">
                    <span>Search Customers</span>

                    {(searchKeyword.trim() || dateFrom || dateTo) && (
                        <button
                            type="button"
                            className="mobile-customer-clear-filter"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <input
                    className="mobile-customer-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, name, mobile, village..."
                />

                <div className="mobile-customer-filter-heading">
                    <span>Date Filters</span>
                </div>

                <div className="mobile-customer-date-filters">
                    <label>
                        <span>From</span>
                        <input
                            type="date"
                            value={dateFrom}
                            max={dateTo || undefined}
                            onChange={(event) =>
                                handleDateChange("from", event.target.value)
                            }
                        />
                    </label>

                    <label>
                        <span>To</span>
                        <input
                            type="date"
                            value={dateTo}
                            min={dateFrom || undefined}
                            onChange={(event) =>
                                handleDateChange("to", event.target.value)
                            }
                        />
                    </label>
                </div>

                {dateError && (
                    <p
                        className="mobile-customer-date-error"
                        role="alert"
                    >
                        {dateError}
                    </p>
                )}

                <div className="mobile-customer-sort-row">
                    <label htmlFor="customer-sort">Sort by</label>

                    <select
                        id="customer-sort"
                        value={sortKey}
                        onChange={(event) =>
                            handleSortChange(event.target.value)
                        }
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    {(sortKey !== "customerId" ||
                        sortDirection !== "desc") && (
                        <button
                            type="button"
                            className="mobile-customer-sort-reset"
                            onClick={handleSortReset}
                        >
                            Reset
                        </button>
                    )}

                    <button
                        type="button"
                        className="mobile-customer-sort-direction"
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
                <div className="mobile-customer-error">
                    <span>{error}</span>

                    <button type="button" onClick={fetchCustomers}>
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-customer-state">
                    Loading customer records...
                </div>
            ) : paginatedCustomers.length === 0 ? (
                <div className="mobile-customer-empty">
                    <div>♙</div>

                    <strong>
                        {searchKeyword || dateFrom || dateTo
                            ? "No matching customers found"
                            : "No customer records found"}
                    </strong>

                    <p>
                        {searchKeyword || dateFrom || dateTo
                            ? "Try changing your search or date filters."
                            : "Add a customer record to get started."}
                    </p>

                    {!searchKeyword && !dateFrom && !dateTo && (
                        <button type="button" onClick={onAdd}>
                            + Add
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-customer-results">
                        {paginatedCustomers.map((customer) => {
                            const status = formatStatus(customer.status);

                            return (
                                <article
                                    className="mobile-customer-card"
                                    key={customer.customerId}
                                >
                                    <div className="mobile-customer-card-heading">
                                        <div className="mobile-customer-identity">
                                            <div className="mobile-customer-avatar">
                                                {(
                                                    customer.customerName || "C"
                                                )
                                                    .trim()
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            <div className="mobile-customer-identity-text">
                                                <strong>
                                                    {customer.customerName || "—"}
                                                </strong>

                                                <span>
                                                    ID: {formatCustomerId(
                                                        customer.customerId
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-customer-status ${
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

                                    <div className="mobile-customer-card-details">
                                        <div>
                                            <span>Mobile</span>
                                            <strong>
                                                {customer.mobileNumber || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Village</span>
                                            <strong>
                                                {customer.village || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>City</span>
                                            <strong>
                                                {customer.city || "—"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-customer-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView?.(customer)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit?.(customer)}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="delete"
                                            onClick={() =>
                                                setDeleteTarget(customer)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <MobilePagination
                        totalRecords={filteredCustomers.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-customer-total">
                {filteredCustomers.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete customer?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.customerName}?`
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
