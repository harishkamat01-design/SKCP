
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to load delivery details.";

const unwrapResponse = (result) => result?.data || result;

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatAmount = (value) => {
    if (value === null || value === undefined || value === "") {
        return "—";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) return String(value);

    return `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

const formatStatus = (value) =>
    value ? String(value).replaceAll("_", " ") : "—";

const getStatusClass = (status) => {
    switch (status) {
        case "DELIVERED":
            return "delivered";

        case "IN_PROGRESS":
            return "in-progress";

        case "CANCELLED":
            return "cancelled";

        case "PENDING":
        default:
            return "pending";
    }
};

function DetailItem({ label, value }) {
    return (
        <div className="mobile-deliveries-detail-item">
            <span className="mobile-deliveries-detail-label">
                {label}
            </span>

            <strong className="mobile-deliveries-detail-value">
                {value === null || value === undefined || value === ""
                    ? "—"
                    : value}
            </strong>
        </div>
    );
}

function DeliveryDetails({
    deliveryId,
    onBack,
    onEdit,
    onNotify,
}) {
    const [delivery, setDelivery] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        const loadDetails = async () => {
            if (!deliveryId) {
                setDelivery(null);
                setError("Delivery ID is not available.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");
            setDelivery(null);

            try {
                const result = await apiGet(
                    `/api/deliveries/${deliveryId}`
                );

                if (!active) return;

                setDelivery(unwrapResponse(result));
            } catch (err) {
                if (!active) return;

                const message = getErrorMessage(err);
                setError(message);
                onNotify?.(message);
            } finally {
                if (active) setLoading(false);
            }
        };

        loadDetails();

        return () => {
            active = false;
        };
    }, [deliveryId]);

    if (loading) {
        return (
            <div className="mobile-deliveries-loading">
                Loading delivery details...
            </div>
        );
    }

    if (error || !delivery) {
        return (
            <div className="mobile-deliveries-details-page">
                <div className="mobile-deliveries-error">
                    <p>{error || "Delivery details not found."}</p>

                    <button
                        type="button"
                        className="mobile-deliveries-secondary-btn"
                        onClick={onBack}
                    >
                        Back to Deliveries
                    </button>
                </div>
            </div>
        );
    }

    const status = delivery.deliveryStatus || "PENDING";

    return (
        <div className="mobile-deliveries-details-page">
            <div className="mobile-deliveries-details-header">
                <button
                    type="button"
                    className="mobile-deliveries-back-btn"
                    onClick={onBack}
                    aria-label="Back to deliveries"
                >
                    ←
                </button>

                <div className="mobile-deliveries-details-heading">
                    <h2>Delivery Details</h2>
                    <p>Delivery #{delivery.deliveryId}</p>
                </div>

                <button
                    type="button"
                    className="mobile-deliveries-edit-btn"
                    onClick={() => onEdit?.(delivery.deliveryId)}
                >
                    Edit
                </button>
            </div>

            <section className="mobile-deliveries-details-card">
                <div className="mobile-deliveries-details-summary">
                    <div>
                        <span className="mobile-deliveries-detail-label">
                            Delivery ID
                        </span>

                        <h3>#{delivery.deliveryId}</h3>
                    </div>

                    <span
                        className={`mobile-deliveries-status ${getStatusClass(
                            status
                        )}`}
                    >
                        {formatStatus(status)}
                    </span>
                </div>

                <div className="mobile-deliveries-details-grid">
                    <DetailItem
                        label="Order ID"
                        value={
                            delivery.orderId
                                ? `#${delivery.orderId}`
                                : "—"
                        }
                    />

                    <DetailItem
                        label="Customer"
                        value={delivery.customerName}
                    />

                    <DetailItem
                        label="Delivery Date"
                        value={formatDate(delivery.deliveryDate)}
                    />

                    <DetailItem
                        label="Record Status"
                        value={formatStatus(delivery.recordStatus)}
                    />
                </div>
            </section>

            <section className="mobile-deliveries-details-card">
                <h3>Trip Information</h3>

                <div className="mobile-deliveries-details-grid">
                    <DetailItem
                        label="Trip Number"
                        value={delivery.tripNumber}
                    />

                    <DetailItem
                        label="Total Trips"
                        value={delivery.totalTrips}
                    />

                    <DetailItem
                        label="Transport Mode"
                        value={delivery.transportMode}
                    />

                    <DetailItem
                        label="Transport Cost"
                        value={formatAmount(delivery.transportCost)}
                    />
                </div>
            </section>

            <section className="mobile-deliveries-details-card">
                <h3>Vehicle & Driver</h3>

                <div className="mobile-deliveries-details-grid">
                    <DetailItem
                        label="Vehicle Type"
                        value={delivery.vehicleType}
                    />

                    <DetailItem
                        label="Vehicle Number"
                        value={delivery.vehicleNumber}
                    />

                    <DetailItem
                        label="Driver Name"
                        value={delivery.driverName}
                    />
                </div>
            </section>

            <section className="mobile-deliveries-details-card">
                <h3>Additional Information</h3>

                <DetailItem
                    label="Remarks"
                    value={delivery.remarks}
                />

                <DetailItem
                    label="Created At"
                    value={
                        delivery.createdAt
                            ? new Date(delivery.createdAt).toLocaleString(
                                "en-IN"
                            )
                            : "—"
                    }
                />
            </section>

            <div className="mobile-deliveries-details-actions">
                <button
                    type="button"
                    className="mobile-deliveries-secondary-btn"
                    onClick={onBack}
                >
                    Back to Deliveries
                </button>

                <button
                    type="button"
                    className="mobile-deliveries-primary-btn"
                    onClick={() => onEdit?.(delivery.deliveryId)}
                >
                    Edit Delivery
                </button>
            </div>
        </div>
    );
}

export default DeliveryDetails;
