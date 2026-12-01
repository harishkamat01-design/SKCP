
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN");
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN");
};

function DetailRow({ label, value }) {
    return (
        <div className="mobile-asset-detail-row">
            <span>{label}</span>
            <strong>{value || "—"}</strong>
        </div>
    );
}

export default function AssetDetails({
    asset,
    onBack,
    onEdit,
}) {
    const [record, setRecord] = useState(asset || null);
    const [loading, setLoading] = useState(Boolean(asset?.assetId));
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        const loadAsset = async () => {
            if (asset?.assetId == null) {
                setLoading(false);
                setError("Asset information is not available.");
                return;
            }

            try {
                const response = await apiGet(
                    `/api/assets/${asset.assetId}`
                );

                const data = response?.data?.data
                    ?? response?.data
                    ?? response;

                if (mounted && data) {
                    setRecord(data);
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message || "Unable to load asset details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadAsset();

        return () => {
            mounted = false;
        };
    }, [asset?.assetId]);

    if (loading) {
        return (
            <div className="mobile-asset-page">
                <div className="mobile-asset-state">
                    Loading asset details...
                </div>
            </div>
        );
    }

    if (!record) {
        return (
            <div className="mobile-asset-page">
                <div className="mobile-asset-page-header">
                    <h2>Asset Details</h2>

                    <button
                        type="button"
                        className="mobile-asset-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-asset-error">
                    {error || "Asset record not found."}
                </div>
            </div>
        );
    }

    const isActive =
        String(record.status || "").toUpperCase() === "ACTIVE";

    return (
        <div className="mobile-asset-page mobile-asset-details-page">
            <div className="mobile-asset-page-header">
                <div>
                    <h2>Asset Details</h2>
                    <p>Complete asset information</p>
                </div>

                <button
                    type="button"
                    className="mobile-asset-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-asset-error">
                    {error}
                </div>
            )}

            <section className="mobile-asset-detail-card">
                <div className="mobile-asset-detail-heading">
                    <div className="mobile-asset-detail-avatar">
                        {(record.assetName || "A")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="mobile-asset-detail-identity">
                        <h3>{record.assetName || "—"}</h3>
                        <span>
                            Asset ID: {record.assetId ?? "—"}
                        </span>
                    </div>

                    <span
                        className={`mobile-asset-status ${
                            isActive ? "active" : "inactive"
                        }`}
                    >
                        {record.status || "—"}
                    </span>
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Asset Information</h4>

                    <DetailRow
                        label="Asset ID"
                        value={record.assetId}
                    />

                    <DetailRow
                        label="Asset Name"
                        value={record.assetName}
                    />

                    <DetailRow
                        label="Asset Category"
                        value={record.assetCategory}
                    />

                    <DetailRow
                        label="Status"
                        value={record.status}
                    />
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Manufacturer Information</h4>

                    <DetailRow
                        label="Manufacturer"
                        value={record.manufacturer}
                    />

                    <DetailRow
                        label="Model Number"
                        value={record.modelNumber}
                    />

                    <DetailRow
                        label="Serial Number"
                        value={record.serialNumber}
                    />
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Purchase & Installation</h4>

                    <DetailRow
                        label="Purchase Date"
                        value={formatDate(record.purchaseDate)}
                    />

                    <DetailRow
                        label="Installation Date"
                        value={formatDate(record.installationDate)}
                    />

                    <DetailRow
                        label="Location"
                        value={record.location}
                    />
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Maintenance Information</h4>

                    <DetailRow
                        label="Last Maintenance"
                        value={formatDate(record.lastMaintenanceDate)}
                    />

                    <DetailRow
                        label="Next Maintenance"
                        value={formatDate(record.nextMaintenanceDate)}
                    />
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Additional Information</h4>

                    <DetailRow
                        label="Notes"
                        value={record.notes}
                    />
                </div>

                <div className="mobile-asset-detail-section">
                    <h4>Record Information</h4>

                    <DetailRow
                        label="Created At"
                        value={formatDateTime(record.createdAt)}
                    />
                </div>

                {isActive && (
                    <div className="mobile-asset-detail-actions">
                        <button
                            type="button"
                            className="primary"
                            onClick={() => onEdit?.(record)}
                        >
                            Edit Asset
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
