
import { useEffect, useState } from "react";
import { apiGet } from "../../../services/api";

const getResponseData = (response) => {
    let data = response?.data ?? response;

    if (data?.data !== undefined) {
        data = data.data;
    }

    return data;
};

const getStockId = (stock) =>
    stock?.rawMaterialStockId ??
    stock?.raw_material_stock_id ??
    stock?.stockId ??
    stock?.id ??
    null;

const getMaterialName = (stock) =>
    stock?.rawMaterialName ??
    stock?.raw_material_name ??
    stock?.materialName ??
    stock?.rawMaterial?.materialName ??
    stock?.rawMaterial?.name ??
    "—";

const getUnit = (stock) =>
    stock?.unit ??
    stock?.unitOfMeasurement ??
    stock?.unit_of_measurement ??
    stock?.rawMaterial?.unit ??
    "—";

const getCurrentStock = (stock) =>
    stock?.currentStockLevel ??
    stock?.current_stock_level ??
    "—";

const getMinimumStock = (stock) =>
    stock?.minimumStockLevel ??
    stock?.minimum_stock_level ??
    "—";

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

const formatDateTime = (value) => {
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
};

const getStockStatus = (stock) => {
    if (stock?.stockStatus) return stock.stockStatus;

    const current = Number(getCurrentStock(stock));
    const minimum = getMinimumStock(stock);

    if (minimum === "—" || minimum === null || minimum === "") {
        return "Not Set";
    }

    return current <= Number(minimum) ? "Low Stock" : "In Stock";
};

const DetailRow = ({ label, value }) => (
    <div className="mobile-raw-material-stock-detail-row">
        <span className="mobile-raw-material-stock-detail-label">
            {label}
        </span>

        <span className="mobile-raw-material-stock-detail-value">
            {value === null || value === undefined || value === ""
                ? "—"
                : value}
        </span>
    </div>
);

export default function RawMaterialStockDetails({
    stock,
    onBack,
    onEdit,
}) {
    const [stockDetails, setStockDetails] = useState(stock || null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const stockId = getStockId(stock);

    useEffect(() => {
        let isMounted = true;

        const fetchDetails = async () => {
            if (stockId === null || stockId === undefined || stockId === "") {
                setError("Stock record ID is missing.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const response = await apiGet(
                    `/api/raw-material-stock/${stockId}`
                );

                const data = getResponseData(response);

                if (isMounted) {
                    if (data && typeof data === "object") {
                        setStockDetails(data);
                    } else {
                        setStockDetails(stock || null);
                        setError("Stock details were not returned by the server.");
                    }
                }
            } catch (err) {
                if (isMounted) {
                    setError(
                        err?.response?.data?.message ||
                        err?.response?.data?.error ||
                        err?.message ||
                        "Failed to load stock details."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchDetails();

        return () => {
            isMounted = false;
        };
    }, [stockId]);

    if (loading) {
        return (
            <div className="mobile-raw-material-stock-state">
                Loading stock details...
            </div>
        );
    }

    if (!stockDetails) {
        return (
            <div className="mobile-raw-material-stock-state">
                <p>{error || "Stock record not found."}</p>

                <button
                    type="button"
                    className="mobile-raw-material-stock-back-btn"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>
        );
    }

    const detailsId = getStockId(stockDetails);
    const material = getMaterialName(stockDetails);
    const unit = getUnit(stockDetails);

    return (
        <div className="mobile-raw-material-stock-details">
            <div className="mobile-raw-material-stock-details-header">
                <div className="mobile-raw-material-stock-details-title">
                    <h2>Stock Details</h2>
                    <p>Stock ID: {detailsId ?? "—"}</p>
                </div>

                <div className="mobile-raw-material-stock-details-actions">
                    <button
                        type="button"
                        className="mobile-raw-material-stock-back-btn"
                        onClick={onBack}
                    >
                        ← Back
                    </button>

                    <button
                        type="button"
                        className="mobile-raw-material-stock-edit-btn"
                        onClick={() => onEdit?.(stockDetails)}
                    >
                        Edit
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-raw-material-stock-error">
                    {error}
                </div>
            )}

            <section className="mobile-raw-material-stock-detail-card">
                <h3>Stock Information</h3>

                <DetailRow label="Stock ID" value={detailsId} />

                <DetailRow
                    label="Date"
                    value={formatDate(
                        stockDetails.stockDate ??
                        stockDetails.stock_date
                    )}
                />

                <DetailRow label="Raw Material" value={material} />
                <DetailRow label="Unit" value={unit} />

                <DetailRow
                    label="Current Stock Level"
                    value={getCurrentStock(stockDetails)}
                />

                <DetailRow
                    label="Minimum Stock Level"
                    value={getMinimumStock(stockDetails)}
                />

                <DetailRow
                    label="Stock Status"
                    value={getStockStatus(stockDetails)}
                />

                <DetailRow
                    label="Record Status"
                    value={
                        stockDetails.recordStatus ??
                        stockDetails.record_status ??
                        stockDetails.status ??
                        "—"
                    }
                />
            </section>

            <section className="mobile-raw-material-stock-detail-card">
                <h3>Record Information</h3>

                <DetailRow
                    label="Last Updated"
                    value={formatDateTime(
                        stockDetails.lastUpdated ??
                        stockDetails.updatedAt ??
                        stockDetails.updated_at
                    )}
                />

                <DetailRow
                    label="Created At"
                    value={formatDateTime(
                        stockDetails.createdAt ??
                        stockDetails.created_at
                    )}
                />

                <div className="mobile-raw-material-stock-notes">
                    <span className="mobile-raw-material-stock-detail-label">
                        Notes
                    </span>

                    <p>{stockDetails.notes || "No notes available."}</p>
                </div>
            </section>
        </div>
    );
}
