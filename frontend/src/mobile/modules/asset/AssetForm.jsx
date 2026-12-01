
import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const INITIAL_FORM = {
    assetName: "",
    assetCategory: "",
    manufacturer: "",
    modelNumber: "",
    serialNumber: "",
    location: "",
    purchaseDate: "",
    installationDate: "",
    notes: "",
};

export default function AssetForm({
    mode = "add",
    asset = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    useEffect(() => {
        let mounted = true;

        const loadAsset = async () => {
            if (!isEdit || asset?.assetId == null) {
                setLoading(false);
                return;
            }

            try {
                const response = await apiGet(
                    `/api/assets/${asset.assetId}`
                );

                const record = response?.data?.data
                    ?? response?.data
                    ?? response;

                if (mounted && record) {
                    setForm({
                        assetName: record.assetName || "",
                        assetCategory: record.assetCategory || "",
                        manufacturer: record.manufacturer || "",
                        modelNumber: record.modelNumber || "",
                        serialNumber: record.serialNumber || "",
                        location: record.location || "",
                        purchaseDate: record.purchaseDate
                            ? String(record.purchaseDate).slice(0, 10)
                            : "",
                        installationDate: record.installationDate
                            ? String(record.installationDate).slice(0, 10)
                            : "",
                        notes: record.notes || "",
                    });
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message || "Unable to load asset information."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadAsset();

        return () => {
            mounted = false;
        };
    }, [isEdit, asset?.assetId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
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

        if (!form.assetName.trim()) {
            errors.assetName = "Asset name is required.";
        }

        if (!form.assetCategory.trim()) {
            errors.assetCategory = "Asset category is required.";
        }

        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        const payload = {
            assetName: form.assetName.trim(),
            assetCategory: form.assetCategory.trim(),
            manufacturer: form.manufacturer.trim(),
            modelNumber: form.modelNumber.trim(),
            serialNumber: form.serialNumber.trim(),
            location: form.location.trim(),
            purchaseDate: form.purchaseDate || null,
            installationDate: form.installationDate || null,
            notes: form.notes.trim(),
        };

        setSaving(true);
        setError("");

        try {
            if (isEdit) {
                await apiPut(
                    `/api/assets/${asset.assetId}`,
                    payload
                );
            } else {
                await apiPost("/api/assets", payload);
            }

            onSuccess?.();
        } catch (err) {
            setError(
                err?.message ||
                    (isEdit
                        ? "Unable to update asset."
                        : "Unable to create asset.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-asset-page">
                <div className="mobile-asset-state">
                    Loading asset information...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-asset-page mobile-asset-form-page">
            <div className="mobile-asset-page-header">
                <div>
                    <h2>{isEdit ? "Edit Asset" : "Add Asset"}</h2>
                    <p>
                        {isEdit
                            ? "Update asset information"
                            : "Enter the asset details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-asset-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-asset-error">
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
                <section className="mobile-asset-form-section">
                    <h3>Asset Information</h3>
                    <p>Enter the basic asset details.</p>

                    <div className="mobile-asset-form-grid">
                        <div className="mobile-asset-field">
                            <label htmlFor="assetName">
                                Asset Name
                                <span className="mobile-asset-required">*</span>
                            </label>

                            <input
                                id="assetName"
                                name="assetName"
                                value={form.assetName}
                                onChange={handleChange}
                                placeholder="Enter asset name"
                                className={
                                    fieldErrors.assetName ? "has-error" : ""
                                }
                            />

                            {fieldErrors.assetName && (
                                <span className="mobile-asset-field-error">
                                    {fieldErrors.assetName}
                                </span>
                            )}
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="assetCategory">
                                Asset Category
                                <span className="mobile-asset-required">*</span>
                            </label>

                            <input
                                id="assetCategory"
                                name="assetCategory"
                                value={form.assetCategory}
                                onChange={handleChange}
                                placeholder="Enter asset category"
                                className={
                                    fieldErrors.assetCategory ? "has-error" : ""
                                }
                            />

                            {fieldErrors.assetCategory && (
                                <span className="mobile-asset-field-error">
                                    {fieldErrors.assetCategory}
                                </span>
                            )}
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="manufacturer">
                                Manufacturer
                            </label>

                            <input
                                id="manufacturer"
                                name="manufacturer"
                                value={form.manufacturer}
                                onChange={handleChange}
                                placeholder="Enter manufacturer"
                            />
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="modelNumber">
                                Model Number
                            </label>

                            <input
                                id="modelNumber"
                                name="modelNumber"
                                value={form.modelNumber}
                                onChange={handleChange}
                                placeholder="Enter model number"
                            />
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="serialNumber">
                                Serial Number
                            </label>

                            <input
                                id="serialNumber"
                                name="serialNumber"
                                value={form.serialNumber}
                                onChange={handleChange}
                                placeholder="Enter serial number"
                            />
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="location">
                                Location
                            </label>

                            <input
                                id="location"
                                name="location"
                                value={form.location}
                                onChange={handleChange}
                                placeholder="Enter asset location"
                            />
                        </div>
                    </div>
                </section>

                <section className="mobile-asset-form-section">
                    <h3>Purchase & Installation</h3>
                    <p>Enter the relevant dates, if available.</p>

                    <div className="mobile-asset-form-grid">
                        <div className="mobile-asset-field">
                            <label htmlFor="purchaseDate">
                                Purchase Date
                            </label>

                            <input
                                id="purchaseDate"
                                name="purchaseDate"
                                type="date"
                                value={form.purchaseDate}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="mobile-asset-field">
                            <label htmlFor="installationDate">
                                Installation Date
                            </label>

                            <input
                                id="installationDate"
                                name="installationDate"
                                type="date"
                                value={form.installationDate}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </section>

                <section className="mobile-asset-form-section">
                    <h3>Additional Information</h3>
                    <p>Add any relevant asset notes.</p>

                    <div className="mobile-asset-form-grid">
                        <div className="mobile-asset-field">
                            <label htmlFor="notes">
                                Notes
                            </label>

                            <textarea
                                id="notes"
                                name="notes"
                                value={form.notes}
                                onChange={handleChange}
                                placeholder="Enter notes (optional)"
                                rows={4}
                            />
                        </div>
                    </div>
                </section>

                <div className="mobile-asset-form-actions">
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
                                ? "Update Asset"
                                : "Save Asset"}
                    </button>
                </div>
            </form>
        </div>
    );
}
