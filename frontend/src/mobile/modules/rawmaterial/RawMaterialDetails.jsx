
import React, { useCallback, useEffect, useState } from "react";
import { apiGet } from "../../../services/api";
import MobilePageHeader from "../../components/common/MobilePageHeader";
import "./RawMaterial.css";

const RawMaterialDetails = ({ rawMaterial, onBack, onEdit }) => {
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDetails = useCallback(async () => {
        if (!rawMaterial?.rawMaterialId) {
            setError("Raw Material information is unavailable.");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await apiGet(
                `/api/raw-materials/${rawMaterial.rawMaterialId}`
            );

            if (!response?.data) {
                throw new Error("Raw Material details could not be loaded.");
            }

            const data = response.data;

            setDetails({
                ...data,
                materialName:
                    String(data.materialName || "").trim().toLowerCase() === "hardener"
                        ? "Hardner"
                        : data.materialName,
            });
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load Raw Material details."
            );
        } finally {
            setLoading(false);
        }
    }, [rawMaterial?.rawMaterialId]);

    useEffect(() => {
        fetchDetails();
    }, [fetchDetails]);

    const formatDate = (dateValue) => {
        if (!dateValue) return "—";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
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
                title="Raw Material Details"
                subtitle={
                    rawMaterial?.rawMaterialId
                        ? `Raw Material ID: ${rawMaterial.rawMaterialId}`
                        : "Raw Material information"
                }
                onBack={onBack}
                action={
                    details && (
                        <button
                            type="button"
                            className="mobile-raw-material-edit-top"
                            onClick={() => onEdit?.(details)}
                        >
                            Edit
                        </button>
                    )
                }
            />

            {loading && (
                <div className="mobile-raw-material-loading">
                    Loading Raw Material details...
                </div>
            )}

            {!loading && error && (
                <div className="mobile-raw-material-empty">
                    <strong>Unable to load Raw Material</strong>
                    <p>{error}</p>
                    <button
                        type="button"
                        onClick={fetchDetails}
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && details && (
                <div className="mobile-raw-material-detail-card">
                    <div className="mobile-raw-material-detail-heading">
                        <div className="mobile-raw-material-avatar">
                            {String(details.materialName || "R")
                                .charAt(0)
                                .toUpperCase()}
                        </div>

                        <div className="mobile-raw-material-detail-title">
                            <h2>
                                {details.materialName || "Unnamed Raw Material"}
                            </h2>
                            <span>
                                Raw Material ID: {details.rawMaterialId ?? "—"}
                            </span>
                        </div>

                        <span
                            className={`mobile-raw-material-status ${getStatusClass(details.status)}`}
                        >
                            {details.status || "UNKNOWN"}
                        </span>
                    </div>

                    <section className="mobile-raw-material-detail-section">
                        <h3>Basic Information</h3>

                        <div className="mobile-raw-material-detail-grid">
                            <div className="mobile-raw-material-detail-item">
                                <span>Raw Material ID</span>
                                <strong>{details.rawMaterialId ?? "—"}</strong>
                            </div>

                            <div className="mobile-raw-material-detail-item">
                                <span>Material Name</span>
                                <strong>{details.materialName || "—"}</strong>
                            </div>

                            <div className="mobile-raw-material-detail-item">
                                <span>Material Category</span>
                                <strong>{details.materialCategory || "—"}</strong>
                            </div>

                            <div className="mobile-raw-material-detail-item">
                                <span>Unit</span>
                                <strong>{details.unit || "—"}</strong>
                            </div>

                            <div className="mobile-raw-material-detail-item">
                                <span>Status</span>
                                <strong>{details.status || "—"}</strong>
                            </div>
                        </div>
                    </section>

                    <section className="mobile-raw-material-detail-section">
                        <h3>Additional Information</h3>

                        <div className="mobile-raw-material-detail-grid">
                            <div className="mobile-raw-material-detail-item mobile-raw-material-detail-full">
                                <span>Description</span>
                                <strong>
                                    {details.description || "No description available"}
                                </strong>
                            </div>

                            <div className="mobile-raw-material-detail-item mobile-raw-material-detail-full">
                                <span>Created At</span>
                                <strong>{formatDate(details.createdAt)}</strong>
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};

export default RawMaterialDetails;
