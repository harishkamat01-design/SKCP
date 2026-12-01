
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const SIZE_OPTIONS = [
    { value: "4-inch", label: "4-inch (8 × 4 × 16)" },
    { value: "6-inch", label: "6-inch (8 × 6 × 16)" },
    { value: "8-inch", label: "8-inch (8 × 8 × 16)" },
    { value: "1 foot", label: "1 foot (8 × 6 × 12)" },
];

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

const getToday = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getInitialForm = () => ({
    productionDate: getToday(),
    size: "",
    assetId: "",
    quantityProduced: "",
    morningCementBags: "0",
    afternoonCementBags: "0",
    remarks: "",
});

const ProductionForm = ({
    mode = "add",
    production = null,
    onBack,
    onSuccess,
}) => {
    const isEdit = mode === "edit";

    const [products, setProducts] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [sizePickerOpen, setSizePickerOpen] = useState(false);

    const [form, setForm] = useState(getInitialForm);

    useEffect(() => {
        const loadProducts = async () => {
            try {
                setLoadingProducts(true);
                const response = await apiGet("/api/products");
                setProducts(unwrapArray(response));
            } catch (err) {
                setError(
                    `Unable to load Product Master: ${getErrorMessage(err)}`
                );
            } finally {
                setLoadingProducts(false);
            }
        };

        loadProducts();
    }, []);

    useEffect(() => {
        if (!isEdit || !production) {
            setForm(getInitialForm());
            return;
        }

        const size = SIZE_OPTIONS.some(
            (option) => option.value === production.productSize
        )
            ? production.productSize
            : "";

        setForm({
            productionDate: String(
                production.productionDate || ""
            ).slice(0, 10),
            size,
            assetId: production.assetId ?? "",
            quantityProduced: production.quantityProduced ?? "",
            morningCementBags: production.morningCementBags ?? 0,
            afternoonCementBags: production.afternoonCementBags ?? 0,
            remarks: production.remarks || "",
        });
    }, [isEdit, production]);

    const activeProducts = useMemo(
        () =>
            products.filter(
                (product) => product.status === "ACTIVE"
            ),
        [products]
    );

    const selectedProduct = useMemo(
        () =>
            activeProducts.find(
                (product) => product.size === form.size
            ),
        [activeProducts, form.size]
    );

    const selectedSizeOption = useMemo(
        () =>
            SIZE_OPTIONS.find(
                (option) => option.value === form.size
            ),
        [form.size]
    );

    const totalCementBags =
        Number(form.morningCementBags || 0) +
        Number(form.afternoonCementBags || 0);

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const handleSizeChange = (value) => {
        const selectedSize = SIZE_OPTIONS.find(
            (option) => option.value === value
        );

        setForm((previous) => ({
            ...previous,
            size: value,
            remarks: selectedSize
                ? selectedSize.label.replace(/^.*\((.*)\)$/, "$1")
                : previous.remarks,
        }));

        setSizePickerOpen(false);
    };

    const validateForm = () => {
        if (!form.productionDate) {
            return "Please select the production date.";
        }

        if (!form.size) {
            return "Please select the production size.";
        }

        if (!selectedProduct) {
            return "No active Product Master record exists for the selected size.";
        }

        if (
            form.quantityProduced === "" ||
            Number.isNaN(Number(form.quantityProduced)) ||
            Number(form.quantityProduced) <= 0
        ) {
            return "Please enter a valid production quantity greater than zero.";
        }

        if (
            form.assetId !== "" &&
            (!Number.isInteger(Number(form.assetId)) ||
                Number(form.assetId) <= 0)
        ) {
            return "Please enter a valid Asset ID.";
        }

        if (
            form.morningCementBags === "" ||
            Number.isNaN(Number(form.morningCementBags)) ||
            Number(form.morningCementBags) < 0
        ) {
            return "Please enter a valid morning cement bag quantity.";
        }

        if (
            form.afternoonCementBags === "" ||
            Number.isNaN(Number(form.afternoonCementBags)) ||
            Number(form.afternoonCementBags) < 0
        ) {
            return "Please enter a valid afternoon cement bag quantity.";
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
            productionDate: form.productionDate,
            productId: Number(selectedProduct.productId),
            assetId: form.assetId ? Number(form.assetId) : null,
            quantityProduced: Number(form.quantityProduced),
            morningCementBags: Number(form.morningCementBags || 0),
            afternoonCementBags: Number(form.afternoonCementBags || 0),
            remarks: form.remarks.trim() || null,
        };

        try {
            setSaving(true);

            if (isEdit) {
                await apiPut(
                    `/api/productions/${production.productionId}`,
                    payload
                );
            } else {
                await apiPost("/api/productions", payload);
            }

            onSuccess?.(
                isEdit
                    ? "Production record updated successfully."
                    : "Production record added successfully."
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="mobile-production-form-page">
            <div className="mobile-production-form-header">
                <div>
                    <h2>{isEdit ? "Edit Production" : "Add Production"}</h2>
                    <p>
                        {isEdit
                            ? `Update Production #${production?.productionId}`
                            : "Enter daily production information"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-production-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-production-form-error" role="alert">
                    {error}
                </div>
            )}

            {loadingProducts ? (
                <div className="mobile-production-message">
                    Loading Product Master...
                </div>
            ) : (
                <form
                    className="mobile-production-form"
                    onSubmit={handleSubmit}
                >
                    {isEdit && (
                        <div className="mobile-production-field">
                            <label>Production ID</label>
                            <input
                                type="text"
                                value={production?.productionId ?? ""}
                                disabled
                            />
                        </div>
                    )}

                    <section className="mobile-production-form-section">
                        <h3>Production Information</h3>

                        <div className="mobile-production-field">
                            <label htmlFor="productionDate">
                                Production Date *
                            </label>
                            <input
                                id="productionDate"
                                type="date"
                                value={form.productionDate}
                                onChange={(event) =>
                                    updateField(
                                        "productionDate",
                                        event.target.value
                                    )
                                }
                                required
                            />
                        </div>

                        <div className="mobile-production-field">
                            <label htmlFor="productionSize">
                                Product Size *
                            </label>

                            <button
                                id="productionSize"
                                type="button"
                                className="mobile-production-picker-trigger"
                                onClick={() => setSizePickerOpen(true)}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={sizePickerOpen}
                            >
                                <span>
                                    {selectedSizeOption?.label ||
                                        "Select product size"}
                                </span>
                                <span aria-hidden="true">▾</span>
                            </button>
                        </div>

                        {form.size && (
                            <div className="mobile-production-product-info">
                                <span>Selected Product</span>
                                <strong>
                                    {selectedProduct?.productName ||
                                        selectedProduct?.name ||
                                        form.size}
                                </strong>
                                {!selectedProduct && (
                                    <small>
                                        No active Product Master record found
                                        for this size.
                                    </small>
                                )}
                            </div>
                        )}

                        <div className="mobile-production-field">
                            <label htmlFor="productionAssetId">
                                Asset ID
                            </label>
                            <input
                                id="productionAssetId"
                                type="number"
                                min="1"
                                step="1"
                                placeholder="Enter asset ID (optional)"
                                value={form.assetId}
                                onChange={(event) =>
                                    updateField(
                                        "assetId",
                                        event.target.value
                                    )
                                }
                            />
                        </div>

                        <div className="mobile-production-field">
                            <label htmlFor="quantityProduced">
                                Quantity Produced *
                            </label>
                            <input
                                id="quantityProduced"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Enter quantity produced"
                                value={form.quantityProduced}
                                onChange={(event) =>
                                    updateField(
                                        "quantityProduced",
                                        event.target.value
                                    )
                                }
                                required
                            />
                        </div>
                    </section>

                    <section className="mobile-production-form-section">
                        <h3>Cement Consumption</h3>

                        <div className="mobile-production-field">
                            <label htmlFor="morningCementBags">
                                Morning Cement Bags
                            </label>
                            <input
                                id="morningCementBags"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.morningCementBags}
                                onChange={(event) =>
                                    updateField(
                                        "morningCementBags",
                                        event.target.value
                                    )
                                }
                            />
                        </div>

                        <div className="mobile-production-field">
                            <label htmlFor="afternoonCementBags">
                                Afternoon Cement Bags
                            </label>
                            <input
                                id="afternoonCementBags"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.afternoonCementBags}
                                onChange={(event) =>
                                    updateField(
                                        "afternoonCementBags",
                                        event.target.value
                                    )
                                }
                            />
                        </div>

                        <div className="mobile-production-total">
                            <span>Total Cement Bags</span>
                            <strong>
                                {totalCementBags.toLocaleString("en-IN", {
                                    maximumFractionDigits: 2,
                                })}
                            </strong>
                        </div>
                    </section>

                    <section className="mobile-production-form-section">
                        <h3>Additional Information</h3>

                        <div className="mobile-production-field">
                            <label htmlFor="productionRemarks">
                                Remarks
                            </label>
                            <textarea
                                id="productionRemarks"
                                rows={3}
                                placeholder="Enter remarks (optional)"
                                value={form.remarks}
                                onChange={(event) =>
                                    updateField(
                                        "remarks",
                                        event.target.value
                                    )
                                }
                            />
                        </div>
                    </section>

                    <div className="mobile-production-form-actions">
                        <button
                            type="button"
                            className="mobile-production-cancel-button"
                            onClick={onBack}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="mobile-production-save-button"
                            disabled={saving || !selectedProduct}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                    ? "Update Production"
                                    : "Save Production"}
                        </button>
                    </div>
                </form>
            )}

            {sizePickerOpen && (
                <div
                    className="mobile-production-picker-backdrop"
                    onClick={() => setSizePickerOpen(false)}
                >
                    <div
                        className="mobile-production-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="production-size-picker-heading"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-production-picker-heading">
                            <h3 id="production-size-picker-heading">
                                Select Product Size
                            </h3>

                            <button
                                type="button"
                                onClick={() => setSizePickerOpen(false)}
                                aria-label="Close product size selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-production-picker-options">
                            {SIZE_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className={
                                        form.size === option.value
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleSizeChange(option.value)
                                    }
                                >
                                    <span>{option.label}</span>
                                    {form.size === option.value && (
                                        <span aria-hidden="true">✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductionForm;
