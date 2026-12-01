
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const SKILL_TYPES = [
    "Mason",
    "Helper",
    "Machine Operator",
    "Production Worker",
    "Curing Worker",
    "Loading Worker",
    "Unloading Worker",
    "Material Handler",
    "Quality Checker",
    "Maintenance Worker",
    "Driver",
    "Other",
];

const INITIAL_FORM = {
    labourName: "",
    phone: "",
    address: "",
    joiningDate: "",
    skillType: "",
    dailyRate: "",
};

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function LabourForm({
    mode = "add",
    labour = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState(INITIAL_FORM);
    const [labours, setLabours] = useState([]);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [skillPickerOpen, setSkillPickerOpen] = useState(false);

    useEffect(() => {
        let mounted = true;

        const loadData = async () => {
            try {
                const listResponse = await apiGet("/api/labours");

                const records = Array.isArray(listResponse?.data)
                    ? listResponse.data
                    : Array.isArray(listResponse?.data?.data)
                        ? listResponse.data.data
                        : Array.isArray(listResponse)
                            ? listResponse
                            : [];

                if (mounted) setLabours(records);

                if (isEdit && labour?.labourId != null) {
                    const response = await apiGet(
                        `/api/labours/${labour.labourId}`
                    );

                    const record = response?.data?.data
                        ?? response?.data
                        ?? response;

                    if (mounted && record) {
                        setForm({
                            labourName: record.labourName || "",
                            phone: String(record.phone || ""),
                            address: record.address || "",
                            joiningDate: record.joiningDate
                                ? String(record.joiningDate).slice(0, 10)
                                : "",
                            skillType: record.skillType || "",
                            dailyRate: String(record.dailyRate ?? ""),
                        });
                    }
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message || "Unable to load labour information."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadData();

        return () => {
            mounted = false;
        };
    }, [isEdit, labour?.labourId]);

    const dailyRateValue = Number(form.dailyRate) || 0;

    // Preserve desktop Add/Edit calculations.
    const weeklyRate = dailyRateValue * 6;
    const monthlyRate = dailyRateValue * 26;

    const handleChange = (event) => {
        const { name, value } = event.target;

        if (name === "phone") {
            setForm((previous) => ({
                ...previous,
                phone: value.replace(/\D/g, "").slice(0, 10),
            }));
        } else if (name === "dailyRate") {
            setForm((previous) => ({
                ...previous,
                dailyRate: value.replace(/[^\d.]/g, ""),
            }));
        } else {
            setForm((previous) => ({
                ...previous,
                [name]: value,
            }));
        }

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
        }));
        setError("");
    };

    const duplicatePhone = useMemo(() => {
        if (form.phone.length !== 10) return false;

        return labours.some(
            (item) =>
                String(item.phone || "") === form.phone &&
                String(item.labourId) !== String(labour?.labourId)
        );
    }, [labours, form.phone, labour?.labourId]);

    const validateForm = () => {
        const errors = {};

        if (!form.labourName.trim()) {
            errors.labourName = "Labour name is required.";
        }

        if (!form.phone.trim()) {
            errors.phone = "Phone number is required.";
        } else if (!/^\d{10}$/.test(form.phone)) {
            errors.phone = "Phone number must contain exactly 10 digits.";
        } else if (duplicatePhone) {
            errors.phone = "This phone number already exists.";
        }

        if (!form.joiningDate) {
            errors.joiningDate = "Joining date is required.";
        }

        if (!form.skillType) {
            errors.skillType = "Please select a skill type.";
        } else if (!SKILL_TYPES.includes(form.skillType)) {
            errors.skillType = "Please select a valid skill type.";
        }

        if (
            form.dailyRate === "" ||
            !Number.isFinite(Number(form.dailyRate)) ||
            Number(form.dailyRate) <= 0
        ) {
            errors.dailyRate = "Enter a valid positive daily rate.";
        } else if (Number(form.dailyRate) % 25 !== 0) {
            errors.dailyRate = "Daily rate must be in multiples of ₹25.";
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        const payload = {
            labourName: form.labourName.trim(),
            phone: form.phone,
            address: form.address.trim(),
            joiningDate: form.joiningDate,
            skillType: form.skillType,
            dailyRate: Number(form.dailyRate),
        };

        setSaving(true);
        setError("");

        try {
            if (isEdit) {
                await apiPut(
                    `/api/labours/${labour.labourId}`,
                    payload
                );
            } else {
                await apiPost("/api/labours", payload);
            }

            onSuccess?.();
        } catch (err) {
            setError(
                err?.message ||
                (isEdit
                    ? "Unable to update labour."
                    : "Unable to create labour.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-labour-page">
                <div className="mobile-labour-state">
                    Loading labour information...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-labour-page mobile-labour-form-page">
            <div className="mobile-labour-page-header">
                <div>
                    <h2>{isEdit ? "Edit Labour" : "Add Labour"}</h2>
                    <p>
                        {isEdit
                            ? "Update labour information"
                            : "Enter the labour details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-labour-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-labour-error">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
                <section className="mobile-labour-form-section">
                    <h3>Personal Information</h3>
                    <p>Enter the basic labour details.</p>

                    <div className="mobile-labour-form-grid">
                        <div className="mobile-labour-field">
                            <label htmlFor="labourName">
                                Labour Name
                                <span className="mobile-labour-required">*</span>
                            </label>

                            <input
                                id="labourName"
                                name="labourName"
                                value={form.labourName}
                                onChange={handleChange}
                                placeholder="Enter labour name"
                                className={fieldErrors.labourName ? "has-error" : ""}
                            />

                            {fieldErrors.labourName && (
                                <span className="mobile-labour-field-error">
                                    {fieldErrors.labourName}
                                </span>
                            )}
                        </div>

                        <div className="mobile-labour-field">
                            <label htmlFor="phone">
                                Phone Number
                                <span className="mobile-labour-required">*</span>
                            </label>

                            <input
                                id="phone"
                                name="phone"
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={form.phone}
                                onChange={handleChange}
                                placeholder="10-digit phone number"
                                className={fieldErrors.phone ? "has-error" : ""}
                            />

                            {fieldErrors.phone && (
                                <span className="mobile-labour-field-error">
                                    {fieldErrors.phone}
                                </span>
                            )}
                        </div>

                        <div className="mobile-labour-field">
                            <label htmlFor="address">Address</label>

                            <textarea
                                id="address"
                                name="address"
                                value={form.address}
                                onChange={handleChange}
                                placeholder="Enter address (optional)"
                                rows={3}
                            />
                        </div>

                        <div className="mobile-labour-field">
                            <label htmlFor="joiningDate">
                                Joining Date
                                <span className="mobile-labour-required">*</span>
                            </label>

                            <input
                                id="joiningDate"
                                name="joiningDate"
                                type="date"
                                value={form.joiningDate}
                                onChange={handleChange}
                                className={fieldErrors.joiningDate ? "has-error" : ""}
                            />

                            {fieldErrors.joiningDate && (
                                <span className="mobile-labour-field-error">
                                    {fieldErrors.joiningDate}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="mobile-labour-form-section">
                    <h3>Work Information</h3>
                    <p>Select the skill and enter the daily wage.</p>

                    <div className="mobile-labour-form-grid">
                        <div className="mobile-labour-field">
                            <label>
                                Skill Type
                                <span className="mobile-labour-required">*</span>
                            </label>

                            <button
                                type="button"
                                className={`mobile-labour-picker-trigger ${
                                    fieldErrors.skillType ? "has-error" : ""
                                }`}
                                onClick={() => setSkillPickerOpen(true)}
                            >
                                <span>
                                    {form.skillType || "Select skill type"}
                                </span>
                                <span>⌄</span>
                            </button>

                            {fieldErrors.skillType && (
                                <span className="mobile-labour-field-error">
                                    {fieldErrors.skillType}
                                </span>
                            )}
                        </div>

                        <div className="mobile-labour-field">
                            <label htmlFor="dailyRate">
                                Daily Rate (₹)
                                <span className="mobile-labour-required">*</span>
                            </label>

                            <input
                                id="dailyRate"
                                name="dailyRate"
                                type="number"
                                inputMode="decimal"
                                min="25"
                                step="25"
                                value={form.dailyRate}
                                onChange={handleChange}
                                placeholder="Enter daily rate"
                                className={fieldErrors.dailyRate ? "has-error" : ""}
                            />

                            {fieldErrors.dailyRate && (
                                <span className="mobile-labour-field-error">
                                    {fieldErrors.dailyRate}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="mobile-labour-form-section">
                    <h3>Rate Summary</h3>
                    <p>Automatically calculated from the daily rate.</p>

                    <div className="mobile-labour-rate-summary">
                        <div>
                            <span>Daily Rate</span>
                            <strong>{formatCurrency(dailyRateValue)}</strong>
                        </div>

                        <div>
                            <span>Weekly Rate (6 days)</span>
                            <strong>{formatCurrency(weeklyRate)}</strong>
                        </div>

                        <div>
                            <span>Monthly Rate (26 days)</span>
                            <strong>{formatCurrency(monthlyRate)}</strong>
                        </div>
                    </div>
                </section>

                <div className="mobile-labour-form-actions">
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
                                ? "Update Labour"
                                : "Save Labour"}
                    </button>
                </div>
            </form>

            {skillPickerOpen && (
                <div
                    className="mobile-labour-picker-backdrop"
                    onClick={() => setSkillPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-labour-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select skill type"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-labour-picker-heading">
                            <strong>Select Skill Type</strong>
                            <button
                                type="button"
                                onClick={() => setSkillPickerOpen(false)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-labour-picker-options">
                            {SKILL_TYPES.map((skill) => (
                                <button
                                    type="button"
                                    key={skill}
                                    className={
                                        form.skillType === skill ? "selected" : ""
                                    }
                                    onClick={() => {
                                        setForm((previous) => ({
                                            ...previous,
                                            skillType: skill,
                                        }));
                                        setFieldErrors((previous) => ({
                                            ...previous,
                                            skillType: "",
                                        }));
                                        setSkillPickerOpen(false);
                                    }}
                                >
                                    {skill}
                                    {form.skillType === skill && <span>✓</span>}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
