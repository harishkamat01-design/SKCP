
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";
import "./Product.css";

const SIZE_OPTIONS = [
    {
        value: "4-inch",
        label: "4-inch Block — 8 × 4 × 16",
        length: 16,
        width: 4,
        height: 8,
        description: "4-inch Block",
    },
    {
        value: "6-inch",
        label: "6-inch Block — 8 × 6 × 16",
        length: 16,
        width: 6,
        height: 8,
        description: "6-inch Block",
    },
    {
        value: "8-inch",
        label: "8-inch Block — 8 × 8 × 16",
        length: 16,
        width: 8,
        height: 8,
        description: "8-inch Block",
    },
    {
        value: "1 foot",
        label: "1 foot Block — 8 × 6 × 12",
        length: 12,
        width: 6,
        height: 8,
        description: "1 foot Block",
    },
];

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "ACTIVE" },
    { value: "INACTIVE", label: "INACTIVE" },
];

const EMPTY_FORM = {
    productCode: "",
    productName: "Solid Block",
    size: "",
    length: "",
    width: "",
    height: "",
    unit: "",
    price: "",
    description: "",
    status: "ACTIVE",
};

const ProductForm = ({ product = null, onBack, onSuccess }) => {
    const isEdit = Boolean(product?.productId);

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [activePicker, setActivePicker] = useState(null);

    useEffect(() => {
        let mounted = true;

        const loadProduct = async () => {
            if (!isEdit) {
                setFormData(EMPTY_FORM);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/products/${product.productId}`
                );

                const data = response?.data;

                if (!data) {
                    throw new Error("Product details could not be loaded.");
                }

                if (mounted) {
                    setFormData({
                        productCode: data.productCode ?? "",
                        productName: data.productName ?? "",
                        size: data.size ?? "",
                        length: data.length ?? "",
                        width: data.width ?? "",
                        height: data.height ?? "",
                        unit: data.unit ?? "",
                        price: data.price ?? "",
                        description: data.description ?? "",
                        status: data.status ?? "ACTIVE",
                    });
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
                if (mounted) setLoading(false);
            }
        };

        loadProduct();

        return () => {
            mounted = false;
        };
    }, [isEdit, product?.productId]);

    useEffect(() => {
        if (!activePicker) return;

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setActivePicker(null);
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("keydown", handleEscape);
        };
    }, [activePicker]);

    const handleRetry = async () => {
        if (!isEdit || !product?.productId) return;

        setLoading(true);
        setError("");

        try {
            const response = await apiGet(
                `/api/products/${product.productId}`
            );

            const data = response?.data;

            if (!data) {
                throw new Error("Product details could not be loaded.");
            }

            setFormData({
                productCode: data.productCode ?? "",
                productName: data.productName ?? "",
                size: data.size ?? "",
                length: data.length ?? "",
                width: data.width ?? "",
                height: data.height ?? "",
                unit: data.unit ?? "",
                price: data.price ?? "",
                description: data.description ?? "",
                status: data.status ?? "ACTIVE",
            });
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to load product details."
            );
        } finally {
            setLoading(false);
        }
    };

    const updateField = (field, value) => {
        setFormData((previous) => ({
            ...previous,
            [field]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [field]: "",
        }));
    };

    const handleSizeChange = (value) => {
        const selected = SIZE_OPTIONS.find(
            (option) => option.value === value
        );

        setFormData((previous) => ({
            ...previous,
            size: value,
            ...(selected
                ? {
                    length: String(selected.length),
                    width: String(selected.width),
                    height: String(selected.height),
                    description: selected.description,
                }
                : {}),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            size: "",
            length: "",
            width: "",
            height: "",
        }));
    };

    const productNameOptions = [
        { value: "", label: "Select product name" },
        ...(formData.productName &&
        formData.productName !== "Solid Block"
            ? [
                {
                    value: formData.productName,
                    label: formData.productName,
                },
            ]
            : []),
        { value: "Solid Block", label: "Solid Block" },
    ];

    const sizeOptions = [
        { value: "", label: "Select block size" },
        ...(!SIZE_OPTIONS.some(
            (option) => option.value === formData.size
        ) && formData.size
            ? [
                {
                    value: formData.size,
                    label: formData.size,
                },
            ]
            : []),
        ...SIZE_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
        })),
    ];

    const getPickerLabel = (picker) => {
        if (picker === "productName") {
            return formData.productName || "Select product name";
        }

        if (picker === "status") {
            return formData.status || "Select status";
        }

        return (
            sizeOptions.find(
                (option) => option.value === formData.size
            )?.label || "Select block size"
        );
    };

    const handlePickerSelect = (value) => {
        if (activePicker === "productName") {
            updateField("productName", value);
        } else if (activePicker === "size") {
            handleSizeChange(value);
        } else if (activePicker === "status") {
            updateField("status", value);
        }

        setActivePicker(null);
    };

    const pickerOptions =
        activePicker === "productName"
            ? productNameOptions
            : activePicker === "status"
                ? STATUS_OPTIONS
                : sizeOptions;

    const validateForm = () => {
        const errors = {};

        const productCode = formData.productCode.trim();
        const productName = formData.productName.trim();
        const size = formData.size.trim();
        const unit = formData.unit.trim();
        const description = formData.description.trim();

        if (!productCode) {
            errors.productCode = "Product code is required.";
        } else if (productCode.length > 20) {
            errors.productCode = "Maximum 20 characters allowed.";
        }

        if (!productName) {
            errors.productName = "Product name is required.";
        } else if (
            productName.length < 2 ||
            productName.length > 100
        ) {
            errors.productName = "Product name must be 2–100 characters.";
        }

        if (!size) {
            errors.size = "Please select a product size.";
        } else if (size.length > 10) {
            errors.size = "Maximum 10 characters allowed.";
        }

        ["length", "width", "height"].forEach((field) => {
            const value = Number(formData[field]);

            if (
                formData[field] === "" ||
                !Number.isFinite(value) ||
                value < 0.01
            ) {
                errors[field] = "Enter a value greater than zero.";
            }
        });

        if (isEdit && !unit) {
            errors.unit = "Unit is required when editing.";
        } else if (unit.length > 20) {
            errors.unit = "Maximum 20 characters allowed.";
        }

        if (
            formData.price === "" ||
            !Number.isFinite(Number(formData.price)) ||
            Number(formData.price) < 0
        ) {
            errors.price = "Enter a valid price (zero or greater).";
        }

        if (description.length > 500) {
            errors.description = "Maximum 500 characters allowed.";
        }

        if (isEdit && !formData.status) {
            errors.status = "Please select a status.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        setSaving(true);
        setError("");

        const payload = {
            productCode: formData.productCode.trim(),
            productName: formData.productName.trim(),
            size: formData.size.trim(),
            length: Number(formData.length),
            width: Number(formData.width),
            height: Number(formData.height),
            unit: formData.unit.trim(),
            price: Number(formData.price),
            description: formData.description.trim() || null,
        };

        try {
            if (isEdit) {
                payload.status = formData.status;

                await apiPut(
                    `/api/products/${product.productId}`,
                    payload
                );

                onSuccess?.("Product updated successfully.");
            } else {
                await apiPost("/api/products", payload);

                onSuccess?.("Product added successfully.");
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                `Failed to ${isEdit ? "update" : "add"} product.`
            );
        } finally {
            setSaving(false);
        }
    };

    const fieldClass = (field) =>
        fieldErrors[field] ? "has-error" : "";

    const renderError = (field) =>
        fieldErrors[field] ? (
            <span className="mobile-product-field-error">
                {fieldErrors[field]}
            </span>
        ) : null;

    if (loading) {
        return (
            <div className="mobile-product-page">
                <div className="mobile-product-page-header">
                    <div>
                        <h2>Edit Product</h2>
                        <p>Loading product information</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-product-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-product-loading">
                    Loading product details...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-product-page mobile-product-form-page">
            <div className="mobile-product-page-header">
                <div>
                    <h2>{isEdit ? "Edit Product" : "Add Product"}</h2>
                    <p>
                        {isEdit
                            ? `Product ID: ${product.productId}`
                            : "Enter the product details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-product-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-product-form-error" role="alert">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>

                    {isEdit && (
                        <button
                            type="button"
                            className="mobile-product-retry"
                            onClick={handleRetry}
                        >
                            Retry
                        </button>
                    )}
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
                <section className="mobile-product-form-section">
                    <h3>Basic Information</h3>
                    <p>Enter the product name, size and product code.</p>

                    <div className="mobile-product-form-grid">
                        <div className="mobile-product-field">
                            <label htmlFor="productName">
                                Product Name{" "}
                                <span className="mobile-product-required">*</span>
                            </label>

                            <button
                                id="productName"
                                type="button"
                                className={`mobile-product-picker-trigger ${fieldClass("productName")}`}
                                onClick={() => setActivePicker("productName")}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={activePicker === "productName"}
                            >
                                <span>{getPickerLabel("productName")}</span>
                                <span
                                    className="mobile-product-picker-arrow"
                                    aria-hidden="true"
                                >
                                    ⌄
                                </span>
                            </button>

                            {renderError("productName")}
                        </div>

                        <div className="mobile-product-field">
                            <label htmlFor="productSize">
                                Size{" "}
                                <span className="mobile-product-required">*</span>
                            </label>

                            <button
                                id="productSize"
                                type="button"
                                className={`mobile-product-picker-trigger ${fieldClass("size")}`}
                                onClick={() => setActivePicker("size")}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={activePicker === "size"}
                            >
                                <span>{getPickerLabel("size")}</span>
                                <span
                                    className="mobile-product-picker-arrow"
                                    aria-hidden="true"
                                >
                                    ⌄
                                </span>
                            </button>

                            {renderError("size")}
                        </div>

                        <div className="mobile-product-field">
                            <label htmlFor="productCode">
                                Product Code{" "}
                                <span className="mobile-product-required">*</span>
                            </label>

                            <input
                                id="productCode"
                                type="text"
                                maxLength={20}
                                value={formData.productCode}
                                onChange={(event) =>
                                    updateField("productCode", event.target.value)
                                }
                                placeholder="Enter product code"
                                className={fieldClass("productCode")}
                                disabled={saving}
                            />

                            {renderError("productCode")}
                        </div>

                        <div className="mobile-product-field">
                            <label htmlFor="productUnit">
                                Unit{" "}
                                {isEdit && (
                                    <span className="mobile-product-required">*</span>
                                )}
                            </label>

                            <input
                                id="productUnit"
                                type="text"
                                maxLength={20}
                                value={formData.unit}
                                onChange={(event) =>
                                    updateField("unit", event.target.value)
                                }
                                placeholder="Enter unit"
                                className={fieldClass("unit")}
                                disabled={saving}
                            />

                            {renderError("unit")}
                        </div>

                        <div className="mobile-product-field">
                            <label htmlFor="productPrice">
                                Price{" "}
                                <span className="mobile-product-required">*</span>
                            </label>

                            <input
                                id="productPrice"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.price}
                                onChange={(event) =>
                                    updateField("price", event.target.value)
                                }
                                placeholder="Enter price"
                                className={fieldClass("price")}
                                disabled={saving}
                            />

                            {renderError("price")}
                        </div>
                    </div>
                </section>

                <section className="mobile-product-form-section">
                    <h3>Product Dimensions</h3>
                    <p>
                        Selecting a standard size fills in the dimensions
                        automatically. You can adjust them if required.
                    </p>

                    <div className="mobile-product-dimensions">
                        {[
                            ["length", "Length"],
                            ["width", "Width"],
                            ["height", "Height"],
                        ].map(([field, label]) => (
                            <div
                                className="mobile-product-field"
                                key={field}
                            >
                                <label htmlFor={`product-${field}`}>
                                    {label}{" "}
                                    <span className="mobile-product-required">*</span>
                                </label>

                                <input
                                    id={`product-${field}`}
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={formData[field]}
                                    onChange={(event) =>
                                        updateField(field, event.target.value)
                                    }
                                    placeholder={label}
                                    className={fieldClass(field)}
                                    disabled={saving}
                                />

                                {renderError(field)}
                            </div>
                        ))}
                    </div>
                </section>

                <section className="mobile-product-form-section">
                    <h3>Additional Information</h3>

                    <div className="mobile-product-form-grid">
                        <div className="mobile-product-field">
                            <label htmlFor="productDescription">
                                Description
                            </label>

                            <textarea
                                id="productDescription"
                                maxLength={500}
                                value={formData.description}
                                onChange={(event) =>
                                    updateField("description", event.target.value)
                                }
                                placeholder="Enter product description"
                                className={fieldClass("description")}
                                disabled={saving}
                            />

                            {renderError("description")}
                        </div>

                        {isEdit && (
                            <div className="mobile-product-field">
                                <label htmlFor="productStatus">
                                    Status{" "}
                                    <span className="mobile-product-required">*</span>
                                </label>

                                <button
                                    id="productStatus"
                                    type="button"
                                    className={`mobile-product-picker-trigger ${fieldClass("status")}`}
                                    onClick={() => setActivePicker("status")}
                                    disabled={saving}
                                    aria-haspopup="dialog"
                                    aria-expanded={activePicker === "status"}
                                >
                                    <span>{getPickerLabel("status")}</span>
                                    <span
                                        className="mobile-product-picker-arrow"
                                        aria-hidden="true"
                                    >
                                        ⌄
                                    </span>
                                </button>

                                {renderError("status")}
                            </div>
                        )}
                    </div>
                </section>

                <div className="mobile-product-form-actions">
                    <button
                        type="button"
                        className="secondary"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="primary"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Product"
                                : "Save Product"}
                    </button>
                </div>
            </form>

            {activePicker && (
                <div className="mobile-product-picker-overlay">
                    <button
                        type="button"
                        className="mobile-product-picker-backdrop"
                        aria-label="Close selection"
                        onClick={() => setActivePicker(null)}
                    />

                    <section
                        className="mobile-product-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mobile-product-picker-title"
                    >
                        <div className="mobile-product-picker-heading">
                            <h3 id="mobile-product-picker-title">
                                {activePicker === "productName"
                                    ? "Select Product Name"
                                    : activePicker === "size"
                                        ? "Select Block Size"
                                        : "Select Status"}
                            </h3>

                            <button
                                type="button"
                                onClick={() => setActivePicker(null)}
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div
                            className="mobile-product-picker-options"
                            role="listbox"
                            aria-label={
                                activePicker === "productName"
                                    ? "Product names"
                                    : activePicker === "size"
                                        ? "Block sizes"
                                        : "Product status"
                            }
                        >
                            {pickerOptions.map((option) => {
                                const selectedValue =
                                    activePicker === "productName"
                                        ? formData.productName
                                        : activePicker === "status"
                                            ? formData.status
                                            : formData.size;

                                const isSelected =
                                    selectedValue === option.value;

                                return (
                                    <button
                                        key={option.value || "empty"}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        className={`mobile-product-picker-option${isSelected ? " selected" : ""}`}
                                        onClick={() =>
                                            handlePickerSelect(option.value)
                                        }
                                    >
                                        <span>{option.label}</span>

                                        {isSelected && (
                                            <span aria-hidden="true">✓</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};

export default ProductForm;
