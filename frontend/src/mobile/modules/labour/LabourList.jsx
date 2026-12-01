
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "labourId", label: "Labour ID" },
    { value: "labourName", label: "Labour Name" },
    { value: "phone", label: "Phone" },
    { value: "dailyRate", label: "Daily Rate" },
    { value: "skillType", label: "Skill Type" },
    { value: "status", label: "Status" },
];

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function LabourList({ onAdd, onView, onEdit }) {
    const [labours, setLabours] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchKeyword, setSearchKeyword] = useState("");
    const [sortKey, setSortKey] = useState("labourId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState("");

    const fetchLabours = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/labours");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setLabours(records);
        } catch (err) {
            setError(err?.message || "Unable to load labour records.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchLabours();
    }, [fetchLabours]);

    const filteredLabours = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        const filtered = labours.filter((labour) => {
            if (!keyword) return true;

            return [
                labour.labourId,
                labour.labourName,
                labour.phone,
                labour.skillType,
                labour.status,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(keyword)
            );
        });

        return [...filtered].sort((a, b) => {
            const first = a?.[sortKey];
            const second = b?.[sortKey];

            let comparison;

            if (sortKey === "dailyRate") {
                comparison = Number(first || 0) - Number(second || 0);
            } else if (sortKey === "labourId") {
                const firstNumber = Number(first);
                const secondNumber = Number(second);

                comparison =
                    Number.isNaN(firstNumber) || Number.isNaN(secondNumber)
                        ? String(first ?? "").localeCompare(
                              String(second ?? "")
                          )
                        : firstNumber - secondNumber;
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    undefined,
                    { numeric: true, sensitivity: "base" }
                );
            }

            return sortDirection === "asc" ? comparison : -comparison;
        });
    }, [labours, searchKeyword, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredLabours.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedLabours = filteredLabours.slice(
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

    const handleDelete = async () => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(`/api/labours/${deleteTarget.labourId}`);

            setLabours((previous) =>
                previous.filter(
                    (item) => item.labourId !== deleteTarget.labourId
                )
            );

            setDeleteTarget(null);
            setToast("Labour deleted successfully.");
        } catch (err) {
            setToast(err?.message || "Unable to delete labour record.");
        } finally {
            setDeleting(false);
        }
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    return (
        <div className="mobile-labour-page">
            <div className="mobile-labour-page-header">
                <div>
                    <h2>Labour</h2>
                    <p>Manage labour records</p>
                </div>

                <button
                    type="button"
                    className="mobile-labour-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <div className="mobile-labour-toolbar">
                <div className="mobile-labour-filter-heading">
                    <span>Search Labour</span>

                    {searchKeyword.trim() && (
                        <button
                            type="button"
                            className="mobile-labour-clear-filter"
                            onClick={() => setSearchKeyword("")}
                        >
                            Clear Filter
                        </button>
                    )}
                </div>

                <input
                    className="mobile-labour-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, name, phone, skill..."
                />

                <div className="mobile-labour-sort-row">
                    <label htmlFor="labour-sort">Sort by</label>

                    <select
                        id="labour-sort"
                        value={sortKey}
                        onChange={(event) => setSortKey(event.target.value)}
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="mobile-labour-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={`Sort ${
                            sortDirection === "asc" ? "descending" : "ascending"
                        }`}
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-labour-error">
                    <span>{error}</span>
                    <button type="button" onClick={fetchLabours}>
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-labour-state">
                    Loading labour records...
                </div>
            ) : paginatedLabours.length === 0 ? (
                <div className="mobile-labour-empty">
                    <div>👷</div>
                    <strong>
                        {searchKeyword
                            ? "No matching labour found"
                            : "No labour records found"}
                    </strong>
                    <p>
                        {searchKeyword
                            ? "Try another search term."
                            : "Add a labour record to get started."}
                    </p>

                    {!searchKeyword && (
                        <button type="button" onClick={onAdd}>
                            + Add
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-labour-results">
                        {paginatedLabours.map((labour) => {
                            const status = String(
                                labour.status || ""
                            ).toUpperCase();

                            return (
                                <article
                                    className="mobile-labour-card"
                                    key={labour.labourId}
                                >
                                    <div className="mobile-labour-card-heading">
                                        <div className="mobile-labour-identity">
                                            <div className="mobile-labour-avatar">
                                                👷
                                            </div>

                                            <div className="mobile-labour-identity-text">
                                                <strong>
                                                    {labour.labourName || "—"}
                                                </strong>
                                                <span>
                                                    ID: {labour.labourId ?? "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-labour-status ${
                                                status === "ACTIVE"
                                                    ? "is-active"
                                                    : status === "INACTIVE"
                                                        ? "is-inactive"
                                                        : "is-unknown"
                                            }`}
                                        >
                                            {status || "UNKNOWN"}
                                        </span>
                                    </div>

                                    <div className="mobile-labour-card-details">
                                        <div>
                                            <span>Phone</span>
                                            <strong>{labour.phone || "—"}</strong>
                                        </div>

                                        <div>
                                            <span>Daily Rate</span>
                                            <strong>
                                                {formatCurrency(labour.dailyRate)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Skill Type</span>
                                            <strong>
                                                {labour.skillType || "—"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-labour-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(labour)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit(labour)}
                                        >
                                            Edit
                                        </button>

                                        {status === "ACTIVE" ? (
                                            <button
                                                type="button"
                                                className="delete"
                                                onClick={() =>
                                                    setDeleteTarget(labour)
                                                }
                                            >
                                                Delete
                                            </button>
                                        ) : (
                                            <button type="button" disabled>
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <MobilePagination
                        totalRecords={filteredLabours.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-labour-total">
                {filteredLabours.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete labour?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.labourName}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deleting}
                danger
            />

            {toast && (
                <div className="mobile-labour-toast">
                    <span>{toast}</span>
                    <button
                        type="button"
                        onClick={() => setToast("")}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
}
