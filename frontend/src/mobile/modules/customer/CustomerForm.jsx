
import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";
import MobileFormActions from "../../components/common/MobileFormActions";
import "./Customer.css";

const EMPTY_FORM = {
    customerName: "",
    mobileNumber: "",
    alternateMobile: "",
    gstNumber: "",
    village: "",
    city: "",
    pincode: "",
    address: "",
    remarks: "",
};

export default function CustomerForm({
    mode = "add",
    customer = null,
    onCancel,
    onSaved,
}) {
    const isEdit = mode === "edit";
    const customerId = customer?.customerId;

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        if (!isEdit || !customerId) {
            setFormData(EMPTY_FORM);
            setLoading(false);
            return;
        }

        let mounted = true;

        const loadCustomer = async () => {
            setLoading(true);
            setError("");

            try {
                const result = await apiGet(`/api/customers/${customerId}`);
                const data = result?.data || result;

                if (!mounted) return;

                setFormData({
                    customerName: data?.customerName || "",
                    mobileNumber: data?.mobileNumber || "",
                    alternateMobile: data?.alternateMobile || "",
                    gstNumber: data?.gstNumber || "",
                    village: data?.village || "",
                    city: data?.city || "",
                    pincode: data?.pincode || "",
                    address: data?.address || "",
                    remarks: data?.remarks || "",
                });
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message || "Unable to load customer details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadCustomer();

        return () => {
            mounted = false;
        };
    }, [isEdit, customerId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
        }));

        setError("");
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.customerName.trim()) {
            errors.customerName = "Customer name is required.";
        }

        if (!formData.mobileNumber.trim()) {
            errors.mobileNumber = "Mobile number is required.";
        }

        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        setError("");

        const payload = {
            customerName: formData.customerName.trim(),
            mobileNumber: formData.mobileNumber.trim(),
            alternateMobile: formData.alternateMobile.trim() || null,
            gstNumber: formData.gstNumber.trim() || null,
            village: formData.village.trim() || null,
            city: formData.city.trim() || null,
            pincode: formData.pincode.trim() || null,
            address: formData.address.trim() || null,
            remarks: formData.remarks.trim() || null,
        };

        setSaving(true);

        try {
            if (isEdit) {
                await apiPut(
                    `/api/customers/${customerId}`,
                    payload
                );

                onSaved?.("Customer updated successfully.");
            } else {
                const result = await apiPost("/api/customers", payload);
                const createdCustomer = result?.data;

                if (!createdCustomer?.customerId) {
                    throw new Error(
                        "Customer was saved, but the customer ID was not returned."
                    );
                }

                onSaved?.("Customer created successfully.");
            }
        } catch (err) {
            setError(err?.message || "Unable to save customer.");
        } finally {
            setSaving(false);
        }
    };

    const renderInput = (
        label,
        name,
        { required = false, type = "text", placeholder = "" } = {}
    ) => (
        <div className="mobile-customer-field" key={name}>
            <label htmlFor={`customer-${name}`}>
                {label}
                {required && (
                    <span className="mobile-customer-required">*</span>
                )}
            </label>

            <input
                id={`customer-${name}`}
                name={name}
                type={type}
                value={formData[name]}
                onChange={handleChange}
                placeholder={
                    placeholder || `Enter ${label.toLowerCase()}`
                }
                required={required}
                autoComplete="off"
                className={fieldErrors[name] ? "has-error" : ""}
            />

            {fieldErrors[name] && (
                <span className="mobile-customer-field-error">
                    {fieldErrors[name]}
                </span>
            )}
        </div>
    );

    const renderTextarea = (label, name, placeholder) => (
        <div
            className="mobile-customer-field mobile-customer-field-full"
            key={name}
        >
            <label htmlFor={`customer-${name}`}>{label}</label>

            <textarea
                id={`customer-${name}`}
                name={name}
                value={formData[name]}
                onChange={handleChange}
                placeholder={placeholder}
                rows={3}
            />
        </div>
    );

    if (loading) {
        return (
            <div className="mobile-customer-page">
                <div className="mobile-customer-state">
                    Loading customer details...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-customer-page mobile-customer-form-page">
            <div className="mobile-customer-page-header">
                <div>
                    <h2>{isEdit ? "Edit Customer" : "Add Customer"}</h2>
                    <p>
                        {isEdit
                            ? `Customer #${customerId}`
                            : "Enter the customer information"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-customer-back-button"
                    onClick={onCancel}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-customer-form-error" role="alert">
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
                <section className="mobile-customer-form-section">
                    <h3>Customer Information</h3>
                    <p>Basic contact and business details.</p>

                    <div className="mobile-customer-form-grid">
                        {renderInput("Customer Name", "customerName", {
                            required: true,
                        })}

                        {renderInput("Mobile Number", "mobileNumber", {
                            required: true,
                            type: "tel",
                        })}

                        {renderInput("Alternate Mobile", "alternateMobile", {
                            type: "tel",
                        })}

                        {renderInput("GST Number", "gstNumber")}
                    </div>
                </section>

                <section className="mobile-customer-form-section">
                    <h3>Address Information</h3>
                    <p>Customer location and address.</p>

                    <div className="mobile-customer-form-grid">
                        {renderInput("Village", "village")}
                        {renderInput("City", "city")}
                        {renderInput("Pincode", "pincode")}

                        {renderTextarea(
                            "Address",
                            "address",
                            "Enter complete address"
                        )}
                    </div>
                </section>

                <section className="mobile-customer-form-section">
                    <h3>Additional Information</h3>
                    <p>Any other useful details.</p>

                    <div className="mobile-customer-form-grid">
                        {renderTextarea(
                            "Remarks",
                            "remarks",
                            "Enter remarks (optional)"
                        )}
                    </div>
                </section>

                <MobileFormActions
                    onCancel={onCancel}
                    onSubmit={handleSubmit}
                    submitLabel={
                        isEdit ? "Update Customer" : "Save Customer"
                    }
                    loading={saving}
                    disabled={saving}
                />
            </form>
        </div>
    );
}
