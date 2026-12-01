
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";
import "./Customer.css";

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
        <div className="mobile-customer-detail-item">
            <span>{label}</span>
            <strong>{formatValue(value)}</strong>
        </div>
    );
}

export default function CustomerDetails({ customer, onBack, onEdit }) {
    const customerId = customer?.customerId;

    const [record, setRecord] = useState(customer || null);
    const [loading, setLoading] = useState(Boolean(customerId));
    const [error, setError] = useState("");

    useEffect(() => {
        let mounted = true;

        const loadCustomer = async () => {
            if (!customerId) {
                setLoading(false);
                setError("Customer information is not available.");
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/customers/${customerId}`
                );

                const data =
                    response?.data?.data ??
                    response?.data ??
                    response;

                if (mounted && data) {
                    setRecord(data);
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message ||
                        "Unable to load customer details."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadCustomer();

        return () => {
            mounted = false;
        };
    }, [customerId]);

    const handleRetry = async () => {
        if (!customerId) return;

        setLoading(true);
        setError("");

        try {
            const response = await apiGet(
                `/api/customers/${customerId}`
            );

            const data =
                response?.data?.data ??
                response?.data ??
                response;

            if (data) {
                setRecord(data);
            }
        } catch (err) {
            setError(
                err?.message ||
                "Unable to load customer details."
            );
        } finally {
            setLoading(false);
        }
    };

    const status = String(record?.status || "").toUpperCase();
    const isActive = status === "ACTIVE";

    if (loading) {
        return (
            <div className="mobile-customer-page">
                <div className="mobile-customer-state">
                    Loading customer details...
                </div>
            </div>
        );
    }

    if (!record) {
        return (
            <div className="mobile-customer-page">
                <div className="mobile-customer-page-header">
                    <div>
                        <h2>Customer Details</h2>
                        <p>Customer information</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-customer-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-customer-form-error" role="alert">
                    <span>
                        {error || "Customer record not found."}
                    </span>

                    {customerId && (
                        <button
                            type="button"
                            className="mobile-customer-retry"
                            onClick={handleRetry}
                        >
                            Retry
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-customer-page mobile-customer-details-page">
            <div className="mobile-customer-page-header">
                <div>
                    <h2>Customer Details</h2>
                    <p>Customer #{record.customerId}</p>
                </div>

                <div className="mobile-customer-header-actions">
                    <button
                        type="button"
                        className="mobile-customer-edit-top"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        className="mobile-customer-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-customer-form-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        className="mobile-customer-retry"
                        onClick={handleRetry}
                    >
                        Retry
                    </button>
                </div>
            )}

            <section className="mobile-customer-detail-card">
                <div className="mobile-customer-detail-heading">
                    <div className="mobile-customer-avatar">
                        {(record.customerName || "C")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="mobile-customer-detail-title">
                        <h2>{formatValue(record.customerName)}</h2>
                        <span>
                            Customer ID: {formatValue(record.customerId)}
                        </span>
                    </div>

                    <span
                        className={`mobile-customer-status ${
                            isActive
                                ? "is-active"
                                : status
                                    ? "is-inactive"
                                    : "is-unknown"
                        }`}
                    >
                        {formatValue(record.status)}
                    </span>
                </div>

                <div className="mobile-customer-detail-section">
                    <h3>Contact Information</h3>
                    <div className="mobile-customer-detail-grid">
                        <DetailRow label="Mobile Number" value={record.mobileNumber} />
                        <DetailRow label="Alternate Mobile" value={record.alternateMobile} />
                        <DetailRow label="GST Number" value={record.gstNumber} />
                    </div>
                </div>

                <div className="mobile-customer-detail-section">
                    <h3>Address Information</h3>
                    <div className="mobile-customer-detail-grid">
                        <DetailRow label="Village" value={record.village} />
                        <DetailRow label="City" value={record.city} />
                        <DetailRow label="Pincode" value={record.pincode} />
                        <DetailRow label="Address" value={record.address} />
                    </div>
                </div>

                <div className="mobile-customer-detail-section">
                    <h3>Additional Information</h3>
                    <div className="mobile-customer-detail-grid">
                        <DetailRow label="Remarks" value={record.remarks} />
                    </div>
                </div>

                <div className="mobile-customer-detail-section">
                    <h3>Record Information</h3>
                    <div className="mobile-customer-detail-grid">
                        <DetailRow label="Customer ID" value={record.customerId} />
                        <DetailRow label="Record Status" value={record.status} />
                        <DetailRow label="Created At" value={formatDate(record.createdAt)} />
                    </div>
                </div>
            </section>
        </div>
    );
}
