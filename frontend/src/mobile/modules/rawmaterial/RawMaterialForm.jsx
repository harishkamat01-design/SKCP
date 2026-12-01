
import React, { useEffect, useState } from "react";

import { apiGet, apiPost, apiPut } from "../../../services/api";

import MobilePageHeader from "../../components/common/MobilePageHeader";
import MobileFormActions from "../../components/common/MobileFormActions";

import "./RawMaterial.css";

const MATERIAL_OPTIONS = [
    { value: "", label: "Select material name" },
    { value: "Cement", label: "Cement" },
    { value: "Fly Ash", label: "Fly Ash" },
    { value: "Hardner", label: "Hardner" },
    { value: "Jelly", label: "Jelly" },
    { value: "Sand", label: "Sand" },
    { value: "Water", label: "Water" },
];

const CATEGORY_OPTIONS = [
    { value: "", label: "Select material category" },
    { value: "Binding material", label: "Binding material" },
];

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "ACTIVE" },
    { value: "INACTIVE", label: "INACTIVE" },
];

const EMPTY_FORM = {
    materialName: "",
    materialCategory: "",
    unit: "",
    description: "",
    status: "ACTIVE",
};

const getMaterialUnit = (materialName, fallbackUnit = "") => {
    const name = String(materialName || "").trim().toLowerCase();

    const units = {
        cement: "BAG",
        "fly ash": "TON",
        hardner: "LITRE",
        hardener: "LITRE",
        jelly: "CUBIC_METER",
        sand: "CUBIC_METER",
        water: "LITRE",
    };

    return units[name] || fallbackUnit || "";
};

const normalizeMaterialName = (materialName) => {
    const name = String(materialName || "").trim();

    return name.toLowerCase() === "hardener" ? "Hardner" : name;
};

const RawMaterialForm = ({
    rawMaterial = null,
    onBack,
    onSuccess,
}) => {
    const isEdit = Boolean(rawMaterial?.rawMaterialId);

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [activePicker, setActivePicker] = useState(null);

    useEffect(() => {
        let mounted = true;

        const loadRawMaterial = async () => {
            if (!isEdit) {
                setFormData(EMPTY_FORM);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/raw-materials/${rawMaterial.rawMaterialId}`
                );

                const data = response?.data;

                if (!data) {
                    throw new Error(
                        "Raw material details could not be loaded."
                    );
                }

                if (mounted) {
                    const materialName = normalizeMaterialName(
                        data.materialName
                    );

                    setFormData({
                        materialName,
                        materialCategory: data.materialCategory ?? "",
                        unit: getMaterialUnit(materialName, data.unit),
                        description: data.description ?? "",
                        status: data.status ?? "ACTIVE",
                    });
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Failed to load raw material details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadRawMaterial();

        return () => {
            mounted = false;
        };
    }, [isEdit, rawMaterial?.rawMaterialId]);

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

    const updateField = (field, value) => {
        setFormData((previous) => {
            const updated = {
                ...previous,
                [field]: value,
            };

            if (field === "materialName") {
                updated.unit = getMaterialUnit(value);
            }

            return updated;
        });

        setFieldErrors((previous) => ({
            ...previous,
            [field]: "",
            ...(field === "materialName" ? { unit: "" } : {}),
        }));
    };

    const materialNameOptions = [
        ...MATERIAL_OPTIONS.filter((option) => option.value !== ""),
        ...(formData.materialName &&
        !MATERIAL_OPTIONS.some(
            (option) =>
                option.value.toLowerCase() ===
                formData.materialName.toLowerCase()
        )
            ? [{
                value: formData.materialName,
                label: formData.materialName,
            }]
            : []),
    ];

    const categoryOptions = [
        ...CATEGORY_OPTIONS.filter((option) => option.value !== ""),
        ...(formData.materialCategory &&
        !CATEGORY_OPTIONS.some(
            (option) => option.value === formData.materialCategory
        )
            ? [{
                value: formData.materialCategory,
                label: formData.materialCategory,
            }]
            : []),
    ];

    const getPickerLabel = (picker) => {
        if (picker === "materialName") {
            return (
                materialNameOptions.find(
                    (option) => option.value === formData.materialName
                )?.label || "Select material name"
            );
        }

        if (picker === "materialCategory") {
            return (
                categoryOptions.find(
                    (option) => option.value === formData.materialCategory
                )?.label || "Select material category"
            );
        }

        return (
            STATUS_OPTIONS.find(
                (option) => option.value === formData.status
            )?.label || "Select status"
        );
    };

    const handlePickerSelect = (value) => {
        if (activePicker === "materialName") {
            updateField("materialName", value);
        } else if (activePicker === "materialCategory") {
            updateField("materialCategory", value);
        } else if (activePicker === "status") {
            updateField("status", value);
        }

        setActivePicker(null);
    };

    const validateForm = () => {
        const errors = {};

        const materialName = formData.materialName.trim();
        const materialCategory = formData.materialCategory.trim();

        if (!materialName) {
            errors.materialName = "Material name is required.";
        }

        if (!materialCategory) {
            errors.materialCategory = "Material category is required.";
        }

        if (!getMaterialUnit(materialName, formData.unit)) {
            errors.unit = "Unit could not be determined.";
        }

        if (isEdit && !formData.status) {
            errors.status = "Please select a status.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async () => {
        if (saving || !validateForm()) return;

        setSaving(true);
        setError("");

        const materialName = normalizeMaterialName(
            formData.materialName
        );

        const payload = {
            materialName,
            materialCategory: formData.materialCategory.trim(),
            unit: getMaterialUnit(materialName, formData.unit),
            description: formData.description.trim() || null,
        };

        try {
            if (isEdit) {
                payload.status = formData.status;

                await apiPut(
                    `/api/raw-materials/${rawMaterial.rawMaterialId}`,
                    payload
                );

                onSuccess?.("Raw material updated successfully.");
            } else {
                await apiPost("/api/raw-materials", payload);

                onSuccess?.("Raw material added successfully.");
            }
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                `Failed to ${isEdit ? "update" : "add"} raw material.`
            );
        } finally {
            setSaving(false);
        }
    };

    const fieldClass = (field) =>
        fieldErrors[field] ? "has-error" : "";

    const renderError = (field) =>
        fieldErrors[field] ? (
            <span className="mobile-raw-material-field-error">
                {fieldErrors[field]}
            </span>
        ) : null;

    if (loading) {
        return (
            <div className="mobile-raw-material-page">
                <MobilePageHeader
                    title="Edit Raw Material"
                    onBack={onBack}
                />

                <div className="mobile-raw-material-loading">
                    Loading raw material details...
                </div>
            </div>
        );
    }

    const pickerOptions =
        activePicker === "materialName"
            ? materialNameOptions
            : activePicker === "materialCategory"
                ? categoryOptions
                : STATUS_OPTIONS;

    return (
        <div className="mobile-raw-material-page mobile-raw-material-form-page">
            <MobilePageHeader
                title={isEdit ? "Edit Raw Material" : "Add Raw Material"}
                subtitle={
                    isEdit
                        ? `Raw Material ID: ${rawMaterial.rawMaterialId}`
                        : "Enter the raw material details"
                }
                onBack={onBack}
            />

            {error && (
                <div className="mobile-raw-material-form-error" role="alert">
                    <span>{error}</span>

                    {isEdit && (
                        <button
                            type="button"
                            className="mobile-raw-material-retry"
                            onClick={async () => {
                                setError("");
                                setLoading(true);

                                try {
                                    const response = await apiGet(
                                        `/api/raw-materials/${rawMaterial.rawMaterialId}`
                                    );

                                    const data = response?.data;

                                    if (!data) {
                                        throw new Error(
                                            "Raw material details could not be loaded."
                                        );
                                    }

                                    const materialName =
                                        normalizeMaterialName(data.materialName);

                                    setFormData({
                                        materialName,
                                        materialCategory:
                                            data.materialCategory ?? "",
                                        unit: getMaterialUnit(
                                            materialName,
                                            data.unit
                                        ),
                                        description: data.description ?? "",
                                        status: data.status ?? "ACTIVE",
                                    });
                                } catch (err) {
                                    setError(
                                        err?.response?.data?.message ||
                                        err?.message ||
                                        "Failed to load raw material details."
                                    );
                                } finally {
                                    setLoading(false);
                                }
                            }}
                        >
                            Retry
                        </button>
                    )}
                </div>
            )}

            <section className="mobile-raw-material-form-section">
                <h3>Basic Information</h3>
                <p>Select the material name and its category.</p>

                <div className="mobile-raw-material-form-grid">
                    <div className="mobile-raw-material-field">
                        <label htmlFor="rawMaterialName">
                            Material Name{" "}
                            <span className="mobile-raw-material-required">
                                *
                            </span>
                        </label>

                        <button
                            id="rawMaterialName"
                            type="button"
                            className={`mobile-raw-material-picker-trigger ${fieldClass(
                                "materialName"
                            )}`}
                            onClick={() => setActivePicker("materialName")}
                            disabled={saving}
                            aria-haspopup="dialog"
                            aria-expanded={activePicker === "materialName"}
                        >
                            <span>{getPickerLabel("materialName")}</span>
                            <span
                                className="mobile-raw-material-picker-arrow"
                                aria-hidden="true"
                            >
                                ⌄
                            </span>
                        </button>

                        {renderError("materialName")}
                    </div>

                    <div className="mobile-raw-material-field">
                        <label htmlFor="rawMaterialCategory">
                            Material Category{" "}
                            <span className="mobile-raw-material-required">
                                *
                            </span>
                        </label>

                        <button
                            id="rawMaterialCategory"
                            type="button"
                            className={`mobile-raw-material-picker-trigger ${fieldClass(
                                "materialCategory"
                            )}`}
                            onClick={() =>
                                setActivePicker("materialCategory")
                            }
                            disabled={saving}
                            aria-haspopup="dialog"
                            aria-expanded={
                                activePicker === "materialCategory"
                            }
                        >
                            <span>{getPickerLabel("materialCategory")}</span>
                            <span
                                className="mobile-raw-material-picker-arrow"
                                aria-hidden="true"
                            >
                                ⌄
                            </span>
                        </button>

                        {renderError("materialCategory")}
                    </div>

                    <div className="mobile-raw-material-field">
                        <label htmlFor="rawMaterialUnit">
                            Unit
                        </label>

                        <input
                            id="rawMaterialUnit"
                            type="text"
                            value={formData.unit}
                            placeholder="Automatically assigned"
                            readOnly
                            disabled
                            className={fieldClass("unit")}
                        />

                        <span className="mobile-raw-material-field-hint">
                            Unit is assigned automatically based on material name.
                        </span>

                        {renderError("unit")}
                    </div>
                </div>
            </section>

            <section className="mobile-raw-material-form-section">
                <h3>Additional Information</h3>

                <div className="mobile-raw-material-form-grid">
                    <div className="mobile-raw-material-field">
                        <label htmlFor="rawMaterialDescription">
                            Description
                        </label>

                        <textarea
                            id="rawMaterialDescription"
                            value={formData.description}
                            onChange={(event) =>
                                updateField("description", event.target.value)
                            }
                            placeholder="Enter material description (optional)"
                            className={fieldClass("description")}
                            disabled={saving}
                        />

                        {renderError("description")}
                    </div>

                    {isEdit && (
                        <div className="mobile-raw-material-field">
                            <label htmlFor="rawMaterialStatus">
                                Status{" "}
                                <span className="mobile-raw-material-required">
                                    *
                                </span>
                            </label>

                            <button
                                id="rawMaterialStatus"
                                type="button"
                                className={`mobile-raw-material-picker-trigger ${fieldClass(
                                    "status"
                                )}`}
                                onClick={() => setActivePicker("status")}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={activePicker === "status"}
                            >
                                <span>{getPickerLabel("status")}</span>
                                <span
                                    className="mobile-raw-material-picker-arrow"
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

            <div style={{ marginTop: 20 }}>
                <MobileFormActions
                    onCancel={onBack}
                    onSubmit={handleSubmit}
                    submitLabel={
                        isEdit ? "Update Raw Material" : "Save Raw Material"
                    }
                    cancelLabel="Cancel"
                    loading={saving}
                />
            </div>

            {activePicker && (
                <div className="mobile-raw-material-picker-overlay">
                    <button
                        type="button"
                        className="mobile-raw-material-picker-backdrop"
                        aria-label="Close selection"
                        onClick={() => setActivePicker(null)}
                    />

                    <section
                        className="mobile-raw-material-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mobile-raw-material-picker-title"
                    >
                        <div className="mobile-raw-material-picker-heading">
                            <h3 id="mobile-raw-material-picker-title">
                                {activePicker === "materialName"
                                    ? "Select Material Name"
                                    : activePicker === "materialCategory"
                                        ? "Select Material Category"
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
                            className="mobile-raw-material-picker-options"
                            role="listbox"
                            aria-label={
                                activePicker === "materialName"
                                    ? "Material names"
                                    : activePicker === "materialCategory"
                                        ? "Material categories"
                                        : "Status options"
                            }
                        >
                            {pickerOptions.map((option) => {
                                const selectedValue =
                                    activePicker === "materialName"
                                        ? formData.materialName
                                        : activePicker === "materialCategory"
                                            ? formData.materialCategory
                                            : formData.status;

                                const isSelected =
                                    selectedValue === option.value;

                                return (
                                    <button
                                        key={option.value || "empty"}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        className={`mobile-raw-material-picker-option${
                                            isSelected ? " selected" : ""
                                        }`}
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

export default RawMaterialForm;
