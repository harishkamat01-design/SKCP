
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const unwrapArray = (response) => {
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response)) return response;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const getInitialForm = () => ({
    productId: "",
    currentStockLevel: "",
    minimumStockLevel: "",
    notes: "",
});

const FinishedGoodsStockForm = ({
    mode = "add",
    stock = null,
    onBack,
    onSuccess,
}) => {
    const isEdit = mode === "edit";

    const [products, setProducts] = useState([]);
    const [form, setForm] = useState(getInitialForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [editDetails, setEditDetails] = useState(null);
    const [productPickerOpen, setProductPickerOpen] = useState(false);

    useEffect(() => {
        let active = true;

        const loadFormData = async () => {
            setLoading(true);
            setError("");

            try {
                const productsResponse = await apiGet("/api/products");
                const productList = unwrapArray(productsResponse);

                if (!active) return;

                setProducts(productList);

                if (isEdit) {
                    if (!stock?.finishedGoodsStockId) {
                        throw new Error("Finished Goods Stock record not found.");
                    }

                    const response = await apiGet(
                        `/api/finished-goods-stock/${stock.finishedGoodsStockId}`
                    );

                    const record =
                        response?.data?.data ??
                        response?.data ??
                        response;

                    if (!active) return;

                    if (!record?.finishedGoodsStockId) {
                        throw new Error("Finished Goods Stock record not found.");
                    }

                    setEditDetails(record);

                    setForm({
                        productId: String(record.productId ?? ""),
                        currentStockLevel:
                            record.currentStockLevel ?? "",
                        minimumStockLevel:
                            record.minimumStockLevel ?? "",
                        notes: record.notes || "",
                    });
                } else {
                    setForm(getInitialForm());
                    setEditDetails(null);
                }
            } catch (err) {
                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadFormData();

        return () => {
            active = false;
        };
    }, [isEdit, stock?.finishedGoodsStockId]);

    const activeProducts = useMemo(
        () => products.filter((product) => product.status === "ACTIVE"),
        [products]
    );

    const selectedProduct = useMemo(
        () =>
            products.find(
                (product) =>
                    Number(product.productId) === Number(form.productId)
            ),
        [products, form.productId]
    );

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const validateForm = () => {
        if (!form.productId || Number(form.productId) <= 0) {
            return "Please select a valid product.";
        }

        if (
            form.currentStockLevel === "" ||
            !Number.isFinite(Number(form.currentStockLevel)) ||
            Number(form.currentStockLevel) < 0
        ) {
            return "Please enter a valid current stock level (zero or greater).";
        }

        if (
            form.minimumStockLevel === "" ||
            !Number.isFinite(Number(form.minimumStockLevel)) ||
            Number(form.minimumStockLevel) < 0
        ) {
            return "Please enter a valid minimum stock level (zero or greater).";
        }

        if (!isEdit && !selectedProduct) {
            return "Please select a valid Product Master record.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        const payload = {
            productId: Number(form.productId),
            currentStockLevel: Number(form.currentStockLevel),
            minimumStockLevel: Number(form.minimumStockLevel),
            notes: form.notes.trim() || null,
        };

        try {
            setSaving(true);

            if (isEdit) {
                await apiPut(
                    `/api/finished-goods-stock/${stock.finishedGoodsStockId}`,
                    payload
                );
            } else {
                await apiPost("/api/finished-goods-stock", payload);
            }

            onSuccess?.(
                isEdit
                    ? "Finished Goods Stock updated successfully."
                    : "Finished Goods Stock added successfully."
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-fgs-form-page">
                <div className="mobile-fgs-form-header">
                    <div>
                        <h2>{isEdit ? "Edit Finished Goods Stock" : "Add Finished Goods Stock"}</h2>
                        <p>Loading stock information...</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-fgs-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-fgs-message">
                    Loading Finished Goods Stock form...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-fgs-form-page">
            <div className="mobile-fgs-form-header">
                <div>
                    <h2>
                        {isEdit
                            ? "Edit Finished Goods Stock"
                            : "Add Finished Goods Stock"}
                    </h2>
                    <p>
                        {isEdit
                            ? `Update Stock #${editDetails?.finishedGoodsStockId}`
                            : "Enter finished goods stock information"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-fgs-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-fgs-form-error" role="alert">
                    {error}
                </div>
            )}

            <form
                className="mobile-fgs-form"
                onSubmit={handleSubmit}
            >
                {isEdit && (
                    <section className="mobile-fgs-form-section">
                        <h3>Stock Record Information</h3>

                        <div className="mobile-fgs-field">
                            <label>Finished Goods Stock ID</label>
                            <input
                                type="text"
                                value={editDetails?.finishedGoodsStockId ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-fgs-field">
                            <label>Product ID</label>
                            <input
                                type="text"
                                value={editDetails?.productId ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-fgs-field">
                            <label>Stock Status</label>
                            <input
                                type="text"
                                value={editDetails?.status ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-fgs-field">
                            <label>Last Updated Date</label>
                            <input
                                type="text"
                                value={editDetails?.lastUpdatedDate ?? ""}
                                disabled
                            />
                        </div>
                    </section>
                )}

                <section className="mobile-fgs-form-section">
                    <h3>Stock Information</h3>

                    
                    <div className="mobile-fgs-field">
                        <label htmlFor="fgsProduct">
                            Product *
                        </label>

                        {isEdit ? (
                            <input
                                id="fgsProduct"
                                type="text"
                                value={
                                    selectedProduct
                                        ? `${selectedProduct.productName || selectedProduct.name || "Product"}${selectedProduct.size ? ` - ${selectedProduct.size}` : ""}`
                                        : `Product ID: ${editDetails?.productId ?? form.productId}`
                                }
                                disabled
                            />
                        ) : (
                            <button
                                id="fgsProduct"
                                type="button"
                                className="mobile-fgs-picker-trigger"
                                onClick={() => setProductPickerOpen(true)}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={productPickerOpen}
                            >
                                <span>
                                    {selectedProduct
                                        ? `${selectedProduct.productName || selectedProduct.name || `Product ${selectedProduct.productId}`}${selectedProduct.size ? ` - ${selectedProduct.size}` : ""}`
                                        : "Select Product"}
                                </span>
                                <span aria-hidden="true">⌄</span>
                            </button>
                        )}
                    </div>


                    

                    <div className="mobile-fgs-field">
                        <label htmlFor="fgsMinimumStock">
                            Minimum Stock Level *
                        </label>
                        <input
                            id="fgsMinimumStock"
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Enter minimum stock level"
                            value={form.minimumStockLevel}
                            onChange={(event) =>
                                updateField("minimumStockLevel", event.target.value)
                            }
                            required
                            disabled={saving}
                        />
                    </div>

                    <div className="mobile-fgs-field">
                        <label htmlFor="fgsCurrentStock">
                            Current Stock Level *
                        </label>
                        <input
                            id="fgsCurrentStock"
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Enter current stock level"
                            value={form.currentStockLevel}
                            onChange={(event) =>
                                updateField("currentStockLevel", event.target.value)
                            }
                            required
                            disabled={saving}
                        />
                    </div>

                </section>

                <section className="mobile-fgs-form-section">
                    <h3>Additional Information</h3>

                    <div className="mobile-fgs-field">
                        <label htmlFor="fgsNotes">Notes</label>
                        <textarea
                            id="fgsNotes"
                            rows={3}
                            placeholder="Enter notes (optional)"
                            value={form.notes}
                            onChange={(event) =>
                                updateField("notes", event.target.value)
                            }
                            disabled={saving}
                        />
                    </div>
                </section>

                <div className="mobile-fgs-form-actions">
                    <button
                        type="button"
                        className="mobile-fgs-cancel-button"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="mobile-fgs-save-button"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Stock"
                                : "Save Stock"}
                    </button>
                </div>
            </form>

{!isEdit && productPickerOpen && (
    <div
        className="mobile-fgs-picker-backdrop"
        onClick={() => setProductPickerOpen(false)}
        role="presentation"
    >
        <div
            className="mobile-fgs-picker-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Select Product"
            onClick={(event) => event.stopPropagation()}
        >
            <div className="mobile-fgs-picker-heading">
                <h3>Select Product</h3>

                <button
                    type="button"
                    onClick={() => setProductPickerOpen(false)}
                    aria-label="Close product selector"
                >
                    ×
                </button>
            </div>

            <div className="mobile-fgs-picker-options">
                {activeProducts.length > 0 ? (
                    activeProducts.map((product) => (
                        <button
                            type="button"
                            key={product.productId}
                            className={
                                String(form.productId) ===
                                String(product.productId)
                                    ? "selected"
                                    : ""
                            }
                            onClick={() => {
                                updateField(
                                    "productId",
                                    String(product.productId)
                                );
                                setProductPickerOpen(false);
                            }}
                        >
                            {product.productName ||
                                product.name ||
                                `Product ${product.productId}`}
                            {product.size ? ` - ${product.size}` : ""}
                        </button>
                    ))
                ) : (
                    <p className="mobile-fgs-empty">
                        No active products available.
                    </p>
                )}
            </div>
        </div>
    </div>
)}

        </div>
    );
};

export default FinishedGoodsStockForm;
