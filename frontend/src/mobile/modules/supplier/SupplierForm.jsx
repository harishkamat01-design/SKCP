
import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";
import "./Supplier.css";

const EMPTY_FORM = {
    supplierName: "",
    contactPerson: "",
    phone: "",
    whatsapp: "",
    gstNumber: "",
    address: "",
    remarks: "",
};

function SupplierForm({
    mode = "add",
    supplier = null,
    onCancel,
    onSaved,
}) {
    const isEdit = mode === "edit";

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const supplierId = supplier?.supplierId;

    useEffect(() => {
        if (!isEdit || !supplierId) {
            setFormData(EMPTY_FORM);
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadSupplier = async () => {
            setLoading(true);
            setError("");

            try {
                const result = await apiGet(`/api/suppliers/${supplierId}`);
                const data = result?.data || result;

                if (cancelled) return;

                setFormData({
                    supplierName: data?.supplierName || "",
                    contactPerson: data?.contactPerson || "",
                    phone: data?.phone || "",
                    whatsapp: data?.whatsapp || "",
                    gstNumber: data?.gstNumber || "",
                    address: data?.address || "",
                    remarks: data?.remarks || "",
                });
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message || "Unable to load supplier details."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadSupplier();

        return () => {
            cancelled = true;
        };
    }, [isEdit, supplierId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: name === "gstNumber" ? value.toUpperCase() : value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setError("");
    };

    const validateForm = () => {
        const errors = {};

        const supplierName = formData.supplierName.trim();
        const phone = formData.phone.trim();
        const whatsapp = formData.whatsapp.trim();
        const gstNumber = formData.gstNumber.trim().toUpperCase();

        if (!supplierName) {
            errors.supplierName = "Supplier name is required.";
        } else if (
            supplierName.length < 2 ||
            supplierName.length > 100
        ) {
            errors.supplierName =
                "Supplier name must be between 2 and 100 characters.";
        }

        if (formData.contactPerson.trim().length > 100) {
            errors.contactPerson =
                "Contact person cannot exceed 100 characters.";
        }

        if (!phone) {
            errors.phone = "Phone number is required.";
        } else if (!/^[6-9]\d{9}$/.test(phone)) {
            errors.phone =
                "Enter a valid 10-digit mobile number starting with 6–9.";
        }

        if (whatsapp && !/^[6-9]\d{9}$/.test(whatsapp)) {
            errors.whatsapp =
                "Enter a valid 10-digit WhatsApp number starting with 6–9.";
        }

        if (
            gstNumber &&
            !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(
                gstNumber
            )
        ) {
            errors.gstNumber = "Enter a valid 15-character GST number.";
        }

        if (formData.address.trim().length > 500) {
            errors.address = "Address cannot exceed 500 characters.";
        }

        if (formData.remarks.trim().length > 500) {
            errors.remarks = "Remarks cannot exceed 500 characters.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving) return;

        setError("");

        if (!validateForm()) return;

        const payload = {
            supplierName: formData.supplierName.trim(),
            contactPerson: formData.contactPerson.trim() || null,
            phone: formData.phone.trim(),
            whatsapp: formData.whatsapp.trim() || null,
            gstNumber: formData.gstNumber.trim().toUpperCase() || null,
            address: formData.address.trim() || null,
            remarks: formData.remarks.trim() || null,
        };

        setSaving(true);

        try {
            if (isEdit) {
                await apiPut(
                    `/api/suppliers/${supplierId}`,
                    payload
                );

                onSaved?.("Supplier updated successfully.");
            } else {
                const result = await apiPost("/api/suppliers", payload);
                const createdSupplier = result?.data;

                if (!createdSupplier?.supplierId) {
                    throw new Error(
                        "Supplier was saved, but the supplier ID was not returned."
                    );
                }

                onSaved?.("Supplier created successfully.");
            }
        } catch (err) {
            setError(err.message || "Unable to save supplier.");
        } finally {
            setSaving(false);
        }
    };

    const renderInput = (
        label,
        name,
        {
            required = false,
            type = "text",
            placeholder = "",
            maxLength,
        } = {}
    ) => (
        <div className="mobile-supplier-field" key={name}>
            <label htmlFor={`supplier-${name}`}>
                {label}
                {required && (
                    <span className="mobile-supplier-required"> *</span>
                )}
            </label>

            <input
                id={`supplier-${name}`}
                type={type}
                name={name}
                value={formData[name]}
                onChange={handleChange}
                placeholder={
                    placeholder || `Enter ${label.toLowerCase()}`
                }
                required={required}
                maxLength={maxLength}
                autoComplete="off"
                className={fieldErrors[name] ? "has-error" : ""}
            />

            {fieldErrors[name] && (
                <small className="mobile-supplier-field-error">
                    {fieldErrors[name]}
                </small>
            )}
        </div>
    );

    const renderTextarea = (
        label,
        name,
        placeholder,
        maxLength = 500
    ) => (
        <div
            className="mobile-supplier-field mobile-supplier-field-full"
            key={name}
        >
            <label htmlFor={`supplier-${name}`}>{label}</label>

            <textarea
                id={`supplier-${name}`}
                name={name}
                value={formData[name]}
                onChange={handleChange}
                placeholder={placeholder}
                rows={3}
                maxLength={maxLength}
                className={fieldErrors[name] ? "has-error" : ""}
            />

            {fieldErrors[name] && (
                <small className="mobile-supplier-field-error">
                    {fieldErrors[name]}
                </small>
            )}
        </div>
    );

    if (loading) {
        return (
            <div className="mobile-supplier-page">
                <div className="mobile-supplier-page-header">
                    <div>
                        <h2>{isEdit ? "Edit Supplier" : "Add Supplier"}</h2>
                        <p>Loading supplier information...</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-supplier-back-button"
                        onClick={onCancel}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-supplier-loading">
                    Loading supplier details...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-supplier-page mobile-supplier-form-page">
            <div className="mobile-supplier-page-header">
                <div>
                    <h2>{isEdit ? "Edit Supplier" : "Add Supplier"}</h2>
                    <p>
                        {isEdit
                            ? "Update supplier information"
                            : "Enter the supplier details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-supplier-back-button"
                    onClick={onCancel}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-supplier-form-error" role="alert">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Dismiss error"
                    >
                        ×
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
                <section className="mobile-supplier-form-section">
                    <h3>Supplier Information</h3>
                    <p>Enter the basic supplier and contact details.</p>

                    <div className="mobile-supplier-form-grid">
                        {renderInput("Supplier Name", "supplierName", {
                            required: true,
                            maxLength: 100,
                        })}

                        {renderInput("Contact Person", "contactPerson", {
                            maxLength: 100,
                        })}

                        {renderInput("Phone Number", "phone", {
                            required: true,
                            type: "tel",
                            maxLength: 10,
                        })}

                        {renderInput("WhatsApp Number", "whatsapp", {
                            type: "tel",
                            maxLength: 10,
                        })}

                        {renderInput("GST Number", "gstNumber", {
                            maxLength: 15,
                        })}
                    </div>
                </section>

                <section className="mobile-supplier-form-section">
                    <h3>Address Information</h3>
                    <p>Enter the supplier address.</p>

                    <div className="mobile-supplier-form-grid">
                        {renderTextarea(
                            "Address",
                            "address",
                            "Enter complete address"
                        )}
                    </div>
                </section>

                <section className="mobile-supplier-form-section">
                    <h3>Additional Information</h3>
                    <p>Add any other useful supplier details.</p>

                    <div className="mobile-supplier-form-grid">
                        {renderTextarea(
                            "Remarks",
                            "remarks",
                            "Enter remarks (optional)"
                        )}
                    </div>
                </section>

                <div className="mobile-supplier-form-actions">
                    <button
                        type="button"
                        className="secondary"
                        onClick={onCancel}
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
                                ? "Update Supplier"
                                : "Save Supplier"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default SupplierForm;
