
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function DetailRow({ label, value }) {
    return (
        <div className="mobile-labour-detail-row">
            <span>{label}</span>
            <strong>{value || "—"}</strong>
        </div>
    );
}

export default function LabourDetails({
    labour,
    onBack,
    onEdit,
}) {
    const [record, setRecord] = useState(labour || null);
    const [loading, setLoading] = useState(Boolean(labour?.labourId));
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        const loadLabour = async () => {
            if (!labour?.labourId) {
                setLoading(false);
                setError("Labour information is not available.");
                return;
            }

            try {
                const response = await apiGet(
                    `/api/labours/${labour.labourId}`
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
                        err?.message || "Unable to load labour details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadLabour();

        return () => {
            mounted = false;
        };
    }, [labour?.labourId]);

    if (loading) {
        return (
            <div className="mobile-labour-page">
                <div className="mobile-labour-state">
                    Loading labour details...
                </div>
            </div>
        );
    }

    if (!record) {
        return (
            <div className="mobile-labour-page">
                <div className="mobile-labour-page-header">
                    <h2>Labour Details</h2>
                    <button
                        type="button"
                        className="mobile-labour-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-labour-error">
                    {error || "Labour record not found."}
                </div>
            </div>
        );
    }

    const dailyRate = Number(record.dailyRate || 0);

    // Preserve desktop Details calculations: 7 days weekly, 30 days monthly.
    const weeklyRate = dailyRate * 7;
    const monthlyRate = dailyRate * 30;

    const isActive = String(record.status || "").toUpperCase() === "ACTIVE";

    return (
        <div className="mobile-labour-page mobile-labour-details-page">
            <div className="mobile-labour-page-header">
                <div>
                    <h2>Labour Details</h2>
                    <p>Complete labour information</p>
                </div>

                <button
                    type="button"
                    className="mobile-labour-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-labour-error">
                    {error}
                </div>
            )}

            <section className="mobile-labour-detail-card">
                <div className="mobile-labour-detail-heading">
                    <div className="mobile-labour-detail-avatar">
                        {(record.labourName || "L")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="mobile-labour-detail-identity">
                        <h3>{record.labourName || "—"}</h3>
                        <span>Labour ID: {record.labourId ?? "—"}</span>
                    </div>

                    <span
                        className={`mobile-labour-status ${
                            isActive ? "active" : "inactive"
                        }`}
                    >
                        {record.status || "—"}
                    </span>
                </div>

                <div className="mobile-labour-detail-section">
                    <h4>Personal Information</h4>

                    <DetailRow
                        label="Labour ID"
                        value={record.labourId}
                    />

                    <DetailRow
                        label="Labour Name"
                        value={record.labourName}
                    />

                    <DetailRow
                        label="Phone"
                        value={record.phone}
                    />

                    <DetailRow
                        label="Address"
                        value={record.address}
                    />

                    <DetailRow
                        label="Joining Date"
                        value={formatDate(record.joiningDate)}
                    />
                </div>

                <div className="mobile-labour-detail-section">
                    <h4>Work Information</h4>

                    <DetailRow
                        label="Skill Type"
                        value={record.skillType}
                    />

                    <DetailRow
                        label="Status"
                        value={record.status}
                    />
                </div>

                <div className="mobile-labour-detail-section">
                    <h4>Rate Information</h4>

                    <DetailRow
                        label="Daily Rate"
                        value={formatCurrency(dailyRate)}
                    />

                    <DetailRow
                        label="Weekly Rate (7 days)"
                        value={formatCurrency(weeklyRate)}
                    />

                    <DetailRow
                        label="Monthly Rate (30 days)"
                        value={formatCurrency(monthlyRate)}
                    />
                </div>

                <div className="mobile-labour-detail-section">
                    <h4>Record Information</h4>

                    <DetailRow
                        label="Created At"
                        value={formatDateTime(record.createdAt)}
                    />
                </div>

                <div className="mobile-labour-detail-actions">
                    <button
                        type="button"
                        className="primary"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit Labour
                    </button>
                </div>
            </section>
        </div>
    );
}
