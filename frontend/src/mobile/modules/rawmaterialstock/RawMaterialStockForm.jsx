import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const MATERIAL_UNITS = {
    Cement: "BAG",
    Sand: "CUBIC_METER",
    Water: "LITER",
    Hardner: "LITER",
    Jelly: "CUBIC_METER",
    "Fly Ash": "TON",
};

const APPROVED_MATERIALS = Object.keys(MATERIAL_UNITS);

const normalizeMaterialName = (name) => {
    const value = String(name || "").trim();

    if (value.toLowerCase() === "hardener") {
        return "Hardner";
    }

    return value;
};

const getResponseData = (response) => {
    let data = response?.data ?? response;

    if (data?.data !== undefined) {
        data = data.data;
    }

    return data;
};

const getErrorMessage = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback;

const getMaterialId = (material) =>
    material?.rawMaterialId ??
    material?.raw_material_id ??
    material?.id;

const getMaterialName = (material) =>
    normalizeMaterialName(
        material?.materialName ??
        material?.name ??
        material?.rawMaterialName ??
        ""
    );

const getStockId = (stock) =>
    stock?.rawMaterialStockId ??
    stock?.raw_material_stock_id ??
    stock?.id;

export default function RawMaterialStockForm({
    mode = "add",
    stock = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [materials, setMaterials] = useState([]);
    const [loadingMaterials, setLoadingMaterials] = useState(true);
    const [loadingStock, setLoadingStock] = useState(isEdit);
    const [materialPickerOpen, setMaterialPickerOpen] = useState(false);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        rawMaterialId: "",
        stockDate: new Date().toLocaleDateString("en-CA"),
        currentStockLevel: "",
        minimumStockLevel: "",
        notes: "",
    });

    const selectedMaterial = materials.find(
        (material) =>
            String(getMaterialId(material)) ===
            String(formData.rawMaterialId)
    );

    const selectedMaterialName = selectedMaterial
        ? getMaterialName(selectedMaterial)
        : "";

    const selectedUnit = selectedMaterialName
        ? MATERIAL_UNITS[selectedMaterialName]
        : "";

    useEffect(() => {
        const fetchMaterials = async () => {
            setLoadingMaterials(true);
            setError("");

            try {
                const response = await apiGet("/api/raw-materials");
                const records = getResponseData(response);

                const list = Array.isArray(records)
                    ? records
                    : Array.isArray(records?.content)
                      ? records.content
                      : [];

                const activeMaterials = list
                    .filter((material) => {
                        const status = String(
                            material?.recordStatus ??
                            material?.status ??
                            "ACTIVE"
                        ).toUpperCase();

                        return status === "ACTIVE";
                    })
                    .map((material) => ({
                        ...material,
                        normalizedName: getMaterialName(material),
                    }))
                    .filter((material) =>
                        APPROVED_MATERIALS.includes(
                            material.normalizedName
                        )
                    );

                setMaterials(activeMaterials);
            } catch (err) {
                setError(
                    getErrorMessage(
                        err,
                        "Unable to load raw materials."
                    )
                );
            } finally {
                setLoadingMaterials(false);
            }
        };

        fetchMaterials();
    }, []);

    useEffect(() => {
        if (!isEdit || !stock) {
            setLoadingStock(false);
            return;
        }

        const fetchStockDetails = async () => {
            setLoadingStock(true);
            setError("");

            try {
                const stockId = getStockId(stock);

                const response = await apiGet(
                    `/api/raw-material-stock/${stockId}`
                );

                const record = getResponseData(response);

                const rawMaterialId =
                    record?.rawMaterialId ??
                    record?.raw_material_id ??
                    record?.rawMaterial?.rawMaterialId ??
                    record?.rawMaterial?.id ??
                    stock?.rawMaterialId ??
                    stock?.rawMaterial?.rawMaterialId ??
                    stock?.rawMaterial?.id ??
                    "";

                setFormData({
                    rawMaterialId: rawMaterialId
                        ? String(rawMaterialId)
                        : "",
                    stockDate:
                        record?.stockDate ??
                        record?.stock_date ??
                        stock?.stockDate ??
                        "",
                    currentStockLevel: String(
                        record?.currentStockLevel ??
                        record?.current_stock_level ??
                        stock?.currentStockLevel ??
                        ""
                    ),
                    minimumStockLevel:
                        record?.minimumStockLevel ??
                        record?.minimum_stock_level ??
                        stock?.minimumStockLevel ??
                        stock?.minimum_stock_level ??
                        "",
                    notes: record?.notes ?? stock?.notes ?? "",
                });
            } catch (err) {
                setError(
                    getErrorMessage(
                        err,
                        "Unable to load stock record details."
                    )
                );
            } finally {
                setLoadingStock(false);
            }
        };

        fetchStockDetails();
    }, [isEdit, stock]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        if (error) {
            setError("");
        }
    };

    const validateForm = () => {
        if (!formData.stockDate) {
            return "Please select the stock date.";
        }

        if (!formData.rawMaterialId) {
            return "Please select a raw material.";
        }

        const currentStock = Number(formData.currentStockLevel);

        if (
            formData.currentStockLevel === "" ||
            !Number.isFinite(currentStock) ||
            currentStock < 0
        ) {
            return "Current stock must be a valid number greater than or equal to zero.";
        }

        if (formData.minimumStockLevel !== "") {
            const minimumStock = Number(formData.minimumStockLevel);

            if (
                !Number.isFinite(minimumStock) ||
                minimumStock < 0
            ) {
                return "Minimum stock must be a valid number greater than or equal to zero.";
            }
        }

        if (
            !materials.some(
                (material) =>
                    String(getMaterialId(material)) ===
                    String(formData.rawMaterialId)
            )
        ) {
            return "Please select a valid active raw material.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        const payload = {
            stockDate: formData.stockDate,
            rawMaterialId: Number(formData.rawMaterialId),
            currentStockLevel: Number(formData.currentStockLevel),
            minimumStockLevel:
                formData.minimumStockLevel === ""
                    ? null
                    : Number(formData.minimumStockLevel),
            notes: formData.notes.trim() || null,
        };

        setSaving(true);
        setError("");

        try {
            if (isEdit) {
                const stockId = getStockId(stock);

                await apiPut(
                    `/api/raw-material-stock/${stockId}`,
                    payload
                );
            } else {
                await apiPost(
                    "/api/raw-material-stock",
                    payload
                );
            }

            onSuccess?.();
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    `Unable to ${isEdit ? "update" : "create"} stock record.`
                )
            );
        } finally {
            setSaving(false);
        }
    };

    if (loadingMaterials || loadingStock) {
        return (
            <div className="mobile-raw-material-stock-form-page">
                <div className="mobile-raw-material-stock-state">
                    Loading stock form...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-raw-material-stock-form-page">
            <div className="mobile-raw-material-stock-form-header">
                <div>
                    <h2>{isEdit ? "Edit Stock" : "Add Stock"}</h2>
                    <p>
                        {isEdit
                            ? "Update raw material stock details"
                            : "Enter new raw material stock details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-raw-material-stock-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    Back
                </button>
            </div>

            <form
                className="mobile-raw-material-stock-form"
                onSubmit={handleSubmit}
            >
                {isEdit && (
                    <div className="mobile-raw-material-stock-form-section">
                        <h3>Stock Information</h3>

                        <label>
                            <span>Stock ID</span>
                            <input
                                type="text"
                                value={getStockId(stock) ?? ""}
                                readOnly
                            />
                        </label>
                    </div>
                )}

                <div className="mobile-raw-material-stock-form-section">
                    <h3>Raw Material Details</h3>

                    <label>
                        <span>
                            Raw Material <b>*</b>
                        </span>

                        <button
                            type="button"
                            className="mobile-raw-material-stock-picker-trigger"
                            onClick={() => setMaterialPickerOpen(true)}
                            disabled={loadingMaterials || materials.length === 0}
                        >
                            <span>
                                {selectedMaterialName || "Select Raw Material"}
                            </span>
                            <span>⌄</span>
                        </button>
                    </label>

                    <label>
                        <span>Unit</span>
                        <input
                            type="text"
                            value={selectedUnit}
                            placeholder="Select a raw material first"
                            readOnly
                        />
                    </label>

                    <label>
                        <span>
                            Stock Date <b>*</b>
                        </span>

                        <input
                            type="date"
                            name="stockDate"
                            value={formData.stockDate}
                            onChange={handleChange}
                            required
                        />
                    </label>
                </div>

                <div className="mobile-raw-material-stock-form-section">
                    <h3>Stock Levels</h3>

                    <label>
                        <span>
                            Current Stock Level <b>*</b>
                        </span>

                        <input
                            type="number"
                            name="currentStockLevel"
                            value={formData.currentStockLevel}
                            onChange={handleChange}
                            min="0"
                            step="any"
                            placeholder="Enter current stock"
                            required
                        />
                    </label>

                    <label>
                        <span>Minimum Stock Level</span>

                        <input
                            type="number"
                            name="minimumStockLevel"
                            value={formData.minimumStockLevel}
                            onChange={handleChange}
                            min="0"
                            step="any"
                            placeholder="Optional"
                        />
                    </label>
                </div>

                <div className="mobile-raw-material-stock-form-section">
                    <h3>Additional Information</h3>

                    <label>
                        <span>Notes</span>

                        <textarea
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            rows={4}
                            placeholder="Enter notes (optional)"
                        />
                    </label>
                </div>

                {error && (
                    <div className="mobile-raw-material-stock-error">
                        {error}
                    </div>
                )}

                <div className="mobile-raw-material-stock-form-actions">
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
                        disabled={saving || materials.length === 0}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                              ? "Update Stock"
                              : "Save Stock"}
                    </button>
                </div>
            </form>


            {materialPickerOpen && (
                <div
                    className="mobile-raw-material-stock-picker-backdrop"
                    onClick={() => setMaterialPickerOpen(false)}
                >
                    <div
                        className="mobile-raw-material-stock-picker-sheet"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-raw-material-stock-picker-heading">
                            <strong>Select Raw Material</strong>

                            <button
                                type="button"
                                onClick={() => setMaterialPickerOpen(false)}
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-raw-material-stock-picker-options">
                            {materials.map((material) => {
                                const materialId = String(getMaterialId(material));
                                const materialName = getMaterialName(material);
                                const isSelected =
                                    materialId === String(formData.rawMaterialId);

                                return (
                                    <button
                                        key={materialId}
                                        type="button"
                                        className={isSelected ? "selected" : ""}
                                        onClick={() => {
                                            setFormData((previous) => ({
                                                ...previous,
                                                rawMaterialId: materialId,
                                            }));
                                            setMaterialPickerOpen(false);
                                            setError("");
                                        }}
                                    >
                                        {materialName}
                                        {isSelected && <span>✓</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}





        </div>
    );
}