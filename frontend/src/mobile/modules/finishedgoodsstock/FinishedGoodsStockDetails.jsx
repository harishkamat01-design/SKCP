
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const unwrapRecord = (response) =>
    response?.data?.data ?? response?.data ?? response;

const formatDate = (value) => {
    if (!value) return "—";

    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(value));
    const date = dateOnly
        ? new Date(`${value}T00:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);

    const formattedDate = date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });

    const formattedTime = date.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    });

    return `${formattedDate}, ${formattedTime}`;
};

const DetailItem = ({ label, value }) => (
    <div className="mobile-fgs-detail-item">
        <span className="mobile-fgs-detail-label">{label}</span>
        <span className="mobile-fgs-detail-value">
            {value === null || value === undefined || value === ""
                ? "—"
                : String(value)}
        </span>
    </div>
);

const FinishedGoodsStockDetails = ({ stock, onBack, onEdit }) => {
    const [record, setRecord] = useState(stock || null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const stockId = stock?.finishedGoodsStockId;

    useEffect(() => {
        let active = true;

        const loadDetails = async () => {
            if (!stockId) {
                setRecord(null);
                setError("Finished Goods Stock record not found.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/finished-goods-stock/${stockId}`
                );

                const latestRecord = unwrapRecord(response);

                if (!latestRecord?.finishedGoodsStockId) {
                    throw new Error("Finished Goods Stock record not found.");
                }

                if (active) setRecord(latestRecord);
            } catch (err) {
                if (active) setError(getErrorMessage(err));
            } finally {
                if (active) setLoading(false);
            }
        };

        loadDetails();

        return () => {
            active = false;
        };
    }, [stockId]);

    if (loading) {
        return (
            <div className="mobile-fgs-details-page">
                <div className="mobile-fgs-details-header">
                    <div>
                        <h2>Stock Details</h2>
                        <p>
                            Stock ID: {record?.finishedGoodsStockId ?? "—"}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="mobile-fgs-back-btn"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-fgs-message">
                    Loading stock details...
                </div>
            </div>
        );
    }

    if (error || !record) {
        return (
            <div className="mobile-fgs-details-page">
                <div className="mobile-fgs-details-header">
                    <div>
                        <h2>Stock Details</h2>
                        <p>
                            Stock ID: {record?.finishedGoodsStockId ?? "—"}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="mobile-fgs-back-btn"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-fgs-error" role="alert">
                    {error || "Finished Goods Stock record not found."}
                </div>

                <div className="mobile-fgs-details-actions">
                    <button type="button" onClick={onBack}>
                        Back to Stock List
                    </button>
                </div>
            </div>
        );
    }

    const status = record.status || "—";

    return (
        <div className="mobile-fgs-details-page">
            <div className="mobile-fgs-details-header">
                <div>
                    <h2>Finished Goods Stock Details</h2>
                    <p>Stock ID: {record?.finishedGoodsStockId ?? "—"}</p>
                </div>

                <button
                    type="button"
                    className="mobile-fgs-back-btn"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            <section className="mobile-fgs-details-section">
                <h3>Product Information</h3>

                <div className="mobile-fgs-details-grid">
                    <DetailItem
                        label="Finished Goods Stock ID"
                        value={record.finishedGoodsStockId}
                    />
                    <DetailItem label="Product ID" value={record.productId} />
                    <DetailItem label="Product" value={record.productName} />
                    <DetailItem label="Size" value={record.size} />
                </div>
            </section>

            <section className="mobile-fgs-details-section">
                <h3>Stock Information</h3>

                <div className="mobile-fgs-details-grid">
                    <DetailItem
                        label="Current Stock Level"
                        value={record.currentStockLevel}
                    />
                    <DetailItem
                        label="Minimum Stock Level"
                        value={record.minimumStockLevel}
                    />
                    <DetailItem label="Stock Status" value={status} />
                    <DetailItem
                        label="Last Updated Date"
                        value={formatDate(record.lastUpdatedDate)}
                    />
                </div>
            </section>

            <section className="mobile-fgs-details-section">
                <h3>Record Information</h3>

                <div className="mobile-fgs-details-grid">
                    <DetailItem
                        label="Created At"
                        value={formatDateTime(record.createdAt)}
                    />
                    <DetailItem
                        label="Updated At"
                        value={formatDateTime(record.updatedAt)}
                    />
                    <DetailItem
                        label="Notes"
                        value={record.notes}
                    />
                </div>
            </section>

            <div className="mobile-fgs-details-actions">
                <button
                    type="button"
                    className="mobile-fgs-primary-btn"
                    onClick={() => onEdit?.(record)}
                >
                    Edit Stock
                </button>
            </div>
        </div>
    );
};

export default FinishedGoodsStockDetails;
