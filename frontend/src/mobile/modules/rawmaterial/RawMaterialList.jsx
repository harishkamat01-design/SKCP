
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet } from "../../../services/api";
import MobilePageHeader from "../../components/common/MobilePageHeader";
import MobileSearchBar from "../../components/common/MobileSearchBar";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";
import MobileToast from "../../components/common/MobileToast";
import MobilePagination from "../../components/common/MobilePagination";
import "./RawMaterial.css";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const getMaterialUnit = (materialName, fallbackUnit = "") => {
    const name = String(materialName || "").trim().toLowerCase();

    const units = {
        cement: "BAG",
        "fly ash": "TON",
        hardner: "LITRE",
        hardener: "LITRE",
        jelly: "CUBIC_METER",
        sand: "CUBIC_METER",
        water: "LITRE",
    };

    return units[name] || fallbackUnit || "—";
};

const normalizeRawMaterialRecord = (record) => {
    const materialName =
        String(record?.materialName || "").trim().toLowerCase() === "hardener"
            ? "Hardner"
            : record?.materialName;

    return {
        ...record,
        materialName,
        unit: getMaterialUnit(materialName, record?.unit),
    };
};

const RawMaterialList = ({
    onAdd,
    onView,
    onEdit,
    onDeleteSuccess,
    toast,
    onCloseToast,
}) => {
    const [rawMaterials, setRawMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("rawMaterialId");
    const [sortDirection, setSortDirection] = useState("desc");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [deletingRawMaterial, setDeletingRawMaterial] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const fetchRawMaterials = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/raw-materials");
            const records = response?.data;

            if (!Array.isArray(records)) {
                throw new Error("Unable to load raw material records.");
            }

            const activeRecords = records
                .filter(
                    (record) =>
                        String(record?.status || "").toUpperCase() === "ACTIVE"
                )
                .map(normalizeRawMaterialRecord);

            setRawMaterials(activeRecords);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load raw materials."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRawMaterials();
    }, [fetchRawMaterials]);

    const filteredRawMaterials = useMemo(() => {
        const term = search.trim().toLowerCase();

        let result = rawMaterials.filter((rawMaterial) => {
            if (!term) return true;

            return [
                rawMaterial.rawMaterialId,
                rawMaterial.materialName,
                rawMaterial.materialCategory,
                rawMaterial.unit,
                rawMaterial.status,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(term)
            );
        });

        result = [...result].sort((a, b) => {
            const first = a[sortBy];
            const second = b[sortBy];

            let comparison;

            if (sortBy === "rawMaterialId") {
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

        return result;
    }, [rawMaterials, search, sortBy, sortDirection]);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, sortBy, sortDirection, pageSize]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRawMaterials.length / pageSize)
    );

    const paginatedRawMaterials = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredRawMaterials.slice(start, start + pageSize);
    }, [filteredRawMaterials, currentPage, pageSize]);

    const handleDelete = async () => {
        if (!deletingRawMaterial?.rawMaterialId || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(
                `/api/raw-materials/${deletingRawMaterial.rawMaterialId}`
            );

            setDeletingRawMaterial(null);

            onDeleteSuccess?.(
                `Raw material "${deletingRawMaterial.materialName}" deleted successfully.`
            );

            await fetchRawMaterials();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to delete raw material."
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

    const handlePageSizeChange = (value) => {
        const nextSize = Number(value);

        if (PAGE_SIZE_OPTIONS.includes(nextSize)) {
            setPageSize(nextSize);
        }
    };

    const getStatusClass = (status) => {
        const normalized = String(status || "").toUpperCase();

        if (normalized === "ACTIVE") return "is-active";
        if (normalized === "INACTIVE") return "is-inactive";

        return "is-unknown";
    };

    return (
        <div className="mobile-raw-material-page">
            <MobilePageHeader
                title="Raw Materials"
                subtitle="Manage raw material details and units"
                action={
                    <button
                        type="button"
                        className="mobile-raw-material-add-button"
                        onClick={onAdd}
                    >
                        <span>+</span> Add
                    </button>
                }
            />

            {toast && (
                <MobileToast
                    message={toast.message}
                    type={toast.type || "success"}
                    onClose={onCloseToast}
                />
            )}

            {error && (
                <div className="mobile-raw-material-error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={fetchRawMaterials}>
                        Retry
                    </button>
                </div>
            )}

            <div className="mobile-raw-material-toolbar">
                <MobileSearchBar
                    value={search}
                    onChange={setSearch}
                    placeholder="Search raw materials..."
                />

                <div className="mobile-raw-material-filter-heading">
                    <span>
                        Raw Material Records ({filteredRawMaterials.length})
                    </span>

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch("")}
                        >
                            Clear search
                        </button>
                    )}
                </div>

                <div className="mobile-raw-material-sort-row">
                    <label htmlFor="mobile-raw-material-sort">
                        Sort by
                    </label>

                    <select
                        id="mobile-raw-material-sort"
                        value={sortBy}
                        onChange={(event) => setSortBy(event.target.value)}
                    >
                        <option value="rawMaterialId">Raw Material ID</option>
                        <option value="materialName">Material Name</option>
                        <option value="materialCategory">Category</option>
                        <option value="unit">Unit</option>
                        <option value="status">Status</option>
                    </select>

                    <button
                        type="button"
                        className="mobile-raw-material-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={`Sort ${
                            sortDirection === "asc" ? "descending" : "ascending"
                        }`}
                        title="Change sort direction"
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>

                    <button
                        type="button"
                        className="mobile-raw-material-sort-reset"
                        onClick={() => {
                            setSortBy("rawMaterialId");
                            setSortDirection("desc");
                            setSearch("");
                        }}
                    >
                        Reset
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="mobile-raw-material-state">
                    Loading raw materials...
                </div>
            ) : filteredRawMaterials.length === 0 ? (
                <div className="mobile-raw-material-empty">
                    <div>▦</div>

                    <strong>
                        {search
                            ? "No matching raw materials"
                            : "No raw materials found"}
                    </strong>

                    <p>
                        {search
                            ? "Try another search term."
                            : "Add a raw material to get started."}
                    </p>

                    {!search && (
                        <button type="button" onClick={onAdd}>
                            Add Raw Material
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-raw-material-results">
                        {paginatedRawMaterials.map((rawMaterial) => (
                            <article
                                className="mobile-raw-material-card"
                                key={rawMaterial.rawMaterialId}
                            >
                                <div className="mobile-raw-material-card-heading">
                                    <div className="mobile-raw-material-identity">
                                        <div className="mobile-raw-material-avatar">
                                            {String(
                                                rawMaterial.materialName || "R"
                                            )
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <strong>
                                                {rawMaterial.materialName ||
                                                    "Unnamed Material"}
                                            </strong>

                                            <span>
                                                ID: {rawMaterial.rawMaterialId}
                                            </span>
                                        </div>
                                    </div>

                                    <span
                                        className={`mobile-raw-material-status ${getStatusClass(
                                            rawMaterial.status
                                        )}`}
                                    >
                                        {rawMaterial.status || "UNKNOWN"}
                                    </span>
                                </div>

                                <div className="mobile-raw-material-card-details">
                                    <div>
                                        <span>Category</span>
                                        <strong>
                                            {rawMaterial.materialCategory || "—"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Unit</span>
                                        <strong>{rawMaterial.unit || "—"}</strong>
                                    </div>
                                </div>

                                <div className="mobile-raw-material-card-actions">
                                    <button
                                        type="button"
                                        onClick={() => onView(rawMaterial)}
                                    >
                                        View
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => onEdit(rawMaterial)}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        className="delete"
                                        onClick={() =>
                                            setDeletingRawMaterial(rawMaterial)
                                        }
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    <MobilePagination
                        totalRecords={filteredRawMaterials.length}
                        currentPage={currentPage}
                        pageSize={pageSize}
                        onPageChange={(page) => {
                            if (page >= 1 && page <= totalPages) {
                                setCurrentPage(page);
                            }
                        }}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <MobileConfirmDialog
                open={Boolean(deletingRawMaterial)}
                title="Delete Raw Material"
                message={
                    deletingRawMaterial
                        ? `Are you sure you want to delete "${deletingRawMaterial.materialName}"?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => {
                    if (!deleting) setDeletingRawMaterial(null);
                }}
                loading={deleting}
                danger
            />
        </div>
    );
};

export default RawMaterialList;
