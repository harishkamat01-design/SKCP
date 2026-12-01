
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";
import "./Supplier.css";

function formatValue(value) {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    return String(value);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function DetailRow({ label, value }) {
    return (
        <div className="mobile-supplier-detail-row">
            <span>{label}</span>
            <strong>{formatValue(value)}</strong>
        </div>
    );
}

export default function SupplierDetails({
    supplier,
    onBack,
    onEdit,
}) {
    const supplierId = supplier?.supplierId;

    const [record, setRecord] = useState(supplier || null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        const loadSupplier = async () => {
            if (!supplierId) {
                setLoading(false);
                setError("Supplier information is not available.");
                return;
            }

            try {
                const response = await apiGet(
                    `/api/suppliers/${supplierId}`
                );

                const data = response?.data || response;

                if (mounted && data) {
                    setRecord(data);
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message || "Unable to load supplier details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadSupplier();

        return () => {
            mounted = false;
        };
    }, [supplierId]);

    const handleRetry = async () => {
        if (!supplierId) return;

        setLoading(true);
        setError("");

        try {
            const response = await apiGet(
                `/api/suppliers/${supplierId}`
            );

            const data = response?.data || response;

            if (data) {
                setRecord(data);
            }
        } catch (err) {
            setError(
                err?.message || "Unable to load supplier details."
            );
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-supplier-page">
                <div className="mobile-supplier-state">
                    Loading supplier details...
                </div>
            </div>
        );
    }

    if (!record) {
        return (
            <div className="mobile-supplier-page">
                <div className="mobile-supplier-page-header">
                    <div>
                        <h2>Supplier Details</h2>
                        <p>Complete supplier information</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-supplier-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-supplier-form-error" role="alert">
                    <span>
                        {error || "Supplier record not found."}
                    </span>

                    {supplierId && (
                        <button
                            type="button"
                            className="mobile-supplier-retry"
                            onClick={handleRetry}
                        >
                            Retry
                        </button>
                    )}
                </div>
            </div>
        );
    }

    const status = String(record.status || "").toLowerCase();
    const isActive = status === "active";

    return (
        <div className="mobile-supplier-page mobile-supplier-details-page">
            <div className="mobile-supplier-page-header">
                <div>
                    <h2>Supplier Details</h2>
                    <p>Complete supplier information</p>
                </div>

                <button
                    type="button"
                    className="mobile-supplier-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-supplier-form-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        className="mobile-supplier-retry"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="mobile-supplier-detail-card">
                <div className="mobile-supplier-detail-heading">
                    <div className="mobile-supplier-avatar">
                        {(record.supplierName || "S")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="mobile-supplier-detail-title">
                        <h3>{formatValue(record.supplierName)}</h3>
                        <span>
                            Supplier ID: {formatValue(record.supplierId)}
                        </span>
                    </div>

                    <span
                        className={`mobile-supplier-status ${
                            isActive ? "is-active" : "is-inactive"
                        }`}
                    >
                        {formatValue(record.status)}
                    </span>
                </div>

                <div className="mobile-supplier-detail-section">
                    <h4>Contact Information</h4>

                    <DetailRow
                        label="Supplier ID"
                        value={record.supplierId}
                    />

                    <DetailRow
                        label="Supplier Name"
                        value={record.supplierName}
                    />

                    <DetailRow
                        label="Contact Person"
                        value={record.contactPerson}
                    />

                    <DetailRow
                        label="Phone Number"
                        value={record.phone}
                    />

                    <DetailRow
                        label="WhatsApp Number"
                        value={record.whatsapp}
                    />

                    <DetailRow
                        label="GST Number"
                        value={record.gstNumber}
                    />
                </div>

                <div className="mobile-supplier-detail-section">
                    <h4>Address Information</h4>

                    <DetailRow
                        label="Address"
                        value={record.address}
                    />
                </div>

                <div className="mobile-supplier-detail-section">
                    <h4>Additional Information</h4>

                    <DetailRow
                        label="Remarks"
                        value={record.remarks}
                    />
                </div>

                <div className="mobile-supplier-detail-section">
                    <h4>Record Information</h4>

                    <DetailRow
                        label="Status"
                        value={record.status}
                    />

                    <DetailRow
                        label="Created At"
                        value={formatDate(record.createdAt)}
                    />
                </div>

                <div className="mobile-supplier-detail-actions">
                    <button
                        type="button"
                        className="primary"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit Supplier
                    </button>
                </div>
            </section>
        </div>
    );
}
