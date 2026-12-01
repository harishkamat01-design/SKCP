
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "assetId", label: "Asset ID" },
    { value: "assetName", label: "Asset Name" },
    { value: "assetCategory", label: "Category" },
    { value: "location", label: "Location" },
    { value: "manufacturer", label: "Manufacturer" },
    { value: "modelNumber", label: "Model Number" },
    { value: "serialNumber", label: "Serial Number" },
    { value: "status", label: "Status" },
];

export default function AssetList({ onAdd, onView, onEdit }) {
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [searchKeyword, setSearchKeyword] = useState("");
    const [sortKey, setSortKey] = useState("assetId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState("");

    const fetchAssets = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/assets");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setAssets(records);
        } catch (err) {
            setError(err?.message || "Unable to load asset records.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAssets();
    }, [fetchAssets]);

    const filteredAssets = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        const filtered = assets.filter((asset) => {
            if (!keyword) return true;

            return [
                asset.assetId,
                asset.assetName,
                asset.assetCategory,
                asset.location,
                asset.manufacturer,
                asset.modelNumber,
                asset.serialNumber,
                asset.status,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(keyword)
            );
        });

        return [...filtered].sort((a, b) => {
            const first = a?.[sortKey];
            const second = b?.[sortKey];

            let comparison;

            if (sortKey === "assetId") {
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
    }, [assets, searchKeyword, sortKey, sortDirection]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredAssets.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedAssets = filteredAssets.slice(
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
            await apiDelete(`/api/assets/${deleteTarget.assetId}`);

            setAssets((previous) =>
                previous.filter(
                    (item) => item.assetId !== deleteTarget.assetId
                )
            );

            setDeleteTarget(null);
            setToast("Asset deleted successfully.");
        } catch (err) {
            setToast(err?.message || "Unable to delete asset.");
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
        <div className="mobile-asset-page">
            <div className="mobile-asset-page-header">
                <div>
                    <h2>Assets</h2>
                    <p>Manage asset records</p>
                </div>

                <button
                    type="button"
                    className="mobile-asset-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <div className="mobile-asset-toolbar">
                <div className="mobile-asset-filter-heading">
                    <span>Search Assets</span>

                    {searchKeyword.trim() && (
                        <button
                            type="button"
                            className="mobile-asset-clear-filter"
                            onClick={() => setSearchKeyword("")}
                        >
                            Clear Filter
                        </button>
                    )}
                </div>

                <input
                    className="mobile-asset-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, name, category, location..."
                />

                <div className="mobile-asset-sort-row">
                    <label htmlFor="asset-sort">Sort by</label>

                    <select
                        id="asset-sort"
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
                        className="mobile-asset-sort-direction"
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
                <div className="mobile-asset-error">
                    <span>{error}</span>
                    <button type="button" onClick={fetchAssets}>
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-asset-state">
                    Loading asset records...
                </div>
            ) : paginatedAssets.length === 0 ? (
                <div className="mobile-asset-empty">
                    <div>🏭</div>
                    <strong>
                        {searchKeyword
                            ? "No matching assets found"
                            : "No asset records found"}
                    </strong>
                    <p>
                        {searchKeyword
                            ? "Try another search term."
                            : "Add an asset record to get started."}
                    </p>

                    {!searchKeyword && (
                        <button type="button" onClick={onAdd}>
                            + Add
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-asset-results">
                        {paginatedAssets.map((asset) => {
                            const status = String(
                                asset.status || ""
                            ).toUpperCase();

                            const isActive = status === "ACTIVE";

                            return (
                                <article
                                    className="mobile-asset-card"
                                    key={asset.assetId}
                                >
                                    <div className="mobile-asset-card-heading">
                                        <div className="mobile-asset-identity">
                                            <div className="mobile-asset-avatar">
                                                🏭
                                            </div>

                                            <div className="mobile-asset-identity-text">
                                                <strong>
                                                    {asset.assetName || "—"}
                                                </strong>
                                                <span>
                                                    ID: {asset.assetId ?? "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-asset-status ${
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

                                    <div className="mobile-asset-card-details">
                                        <div>
                                            <span>Category</span>
                                            <strong>
                                                {asset.assetCategory || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Location</span>
                                            <strong>
                                                {asset.location || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Manufacturer</span>
                                            <strong>
                                                {asset.manufacturer || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Model Number</span>
                                            <strong>
                                                {asset.modelNumber || "—"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-asset-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(asset)}
                                        >
                                            View
                                        </button>

                                        {isActive ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(asset)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="delete"
                                                    onClick={() =>
                                                        setDeleteTarget(asset)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button type="button" disabled>
                                                    Edit
                                                </button>
                                                <button type="button" disabled>
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <MobilePagination
                        totalRecords={filteredAssets.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-asset-total">
                {filteredAssets.length} total records
            </div>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete asset?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.assetName}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deleting}
                danger
            />

            {toast && (
                <div className="mobile-asset-toast">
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
