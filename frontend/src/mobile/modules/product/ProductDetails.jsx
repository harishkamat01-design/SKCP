
import { useCallback, useEffect, useState } from "react";
import { apiGet } from "../../../services/api";
import "./Product.css";

function DetailRow({ label, value }) {
    return (
        <div className="mobile-product-detail-row">
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
        </div>
    );
}

export default function ProductDetails({
    product,
    onBack,
    onEdit,
}) {
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDetails = useCallback(async () => {
        if (!product?.productId) {
            setLoading(false);
            setError("Product information is unavailable.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const response = await apiGet(
                `/api/products/${product.productId}`
            );

            const data = response?.data?.data
                ?? response?.data
                ?? response;

            if (!data || !data.productId) {
                throw new Error("Product details could not be loaded.");
            }

            setRecord(data);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load product details."
            );
        } finally {
            setLoading(false);
        }
    }, [product?.productId]);

    useEffect(() => {
        let mounted = true;

        const loadProduct = async () => {
            if (!product?.productId) {
                setLoading(false);
                setError("Product information is unavailable.");
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/products/${product.productId}`
                );

                const data = response?.data?.data
                    ?? response?.data
                    ?? response;

                if (!data || !data.productId) {
                    throw new Error("Product details could not be loaded.");
                }

                if (mounted) {
                    setRecord(data);
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Failed to load product details."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadProduct();

        return () => {
            mounted = false;
        };
    }, [product?.productId]);

    const formatPrice = (price) => {
        const amount = Number(price);

        if (!Number.isFinite(amount)) return "—";

        return `₹${amount.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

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

    if (loading) {
        return (
            <div className="mobile-product-page">
                <div className="mobile-product-state">
                    Loading product details...
                </div>
            </div>
        );
    }

    if (!record) {
        return (
            <div className="mobile-product-page mobile-product-details-page">
                <div className="mobile-product-page-header">
                    <div>
                        <h2>Product Details</h2>
                        <p>Complete product information</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-product-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-product-error">
                    <span>{error || "Product record not found."}</span>

                    <button
                        type="button"
                        onClick={fetchDetails}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-product-page mobile-product-details-page">
            <div className="mobile-product-page-header">
                <div>
                    <h2>Product Details</h2>
                    <p>Complete product information</p>
                </div>

                <div className="mobile-product-header-actions">
                    <button
                        type="button"
                        className="mobile-product-edit-top-button"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit 
                    </button>

                    <button
                        type="button"
                        className="mobile-product-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-product-error">
                    {error}
                </div>
            )}

            <section className="mobile-product-detail-card">
                <div className="mobile-product-detail-heading">
                    <div className="mobile-product-detail-avatar">
                        {(record.productName || "P")
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="mobile-product-detail-identity">
                        <h3>{record.productName || "—"}</h3>
                        <span>
                            Product ID: {record.productId ?? "—"}
                        </span>
                    </div>

                    <span
                        className={`mobile-product-status ${getStatusClass(record.status)}`}
                    >
                        {record.status || "UNKNOWN"}
                    </span>
                </div>

                <div className="mobile-product-detail-section">
                    <h4>Basic Information</h4>

                    <DetailRow label="Product ID" value={record.productId} />
                    <DetailRow label="Product Code" value={record.productCode} />
                    <DetailRow label="Product Name" value={record.productName} />
                    <DetailRow label="Size" value={record.size} />
                    <DetailRow label="Unit" value={record.unit} />
                    <DetailRow label="Price" value={formatPrice(record.price)} />
                </div>

                <div className="mobile-product-detail-section">
                    <h4>Dimensions</h4>

                    <DetailRow label="Length" value={record.length} />
                    <DetailRow label="Width" value={record.width} />
                    <DetailRow label="Height" value={record.height} />
                </div>

                <div className="mobile-product-detail-section">
                    <h4>Additional Information</h4>

                    <DetailRow
                        label="Description"
                        value={record.description || "No description available"}
                    />

                    <DetailRow
                        label="Created At"
                        value={formatDate(record.createdAt)}
                    />

                    <DetailRow label="Status" value={record.status} />
                </div>
            </section>
        </div>
    );
}
