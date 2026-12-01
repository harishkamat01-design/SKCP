
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const EMPTY_ITEM = {
    purchaseItemId: "",
    rawMaterialId: "",
    quantity: "",
    unit: "",
    unitPrice: "",
    remarks: "",
};

const INITIAL_FORM = {
    supplierId: "",
    purchaseDate: "",
    invoiceDate: "",
    invoiceSequence: "01",
    invoiceNumber: "",
    paymentStatus: "PENDING",
    items: [{ ...EMPTY_ITEM }],
};

const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatInvoiceDate = (value) => {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

const generateInvoiceNumber = (invoiceDate, sequence) => {
    if (!invoiceDate || !sequence) return "";

    const formattedDate = formatInvoiceDate(invoiceDate);

    if (!formattedDate) return "";

    return `Purchase/Invoice/${formattedDate}/${sequence}`;
};

const parseInvoiceNumber = (invoiceNumber, fallbackDate) => {
    const match = String(invoiceNumber || "").match(
        /^Purchase\/Invoice\/(.+)\/(\d+)$/
    );

    if (!match) {
        return {
            invoiceDate: fallbackDate || "",
            invoiceSequence: "01",
        };
    }

    const parsedDate = new Date(match[1]);

    return {
        invoiceDate: Number.isNaN(parsedDate.getTime())
            ? fallbackDate || ""
            : [
                  parsedDate.getFullYear(),
                  String(parsedDate.getMonth() + 1).padStart(2, "0"),
                  String(parsedDate.getDate()).padStart(2, "0"),
              ].join("-"),
        invoiceSequence: match[2],
    };
};

const getResponseRecords = (response) => {
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response)) return response;
    return [];
};

const getResponseRecord = (response) =>
    response?.data?.data ?? response?.data ?? response;

const getMaterialName = (material) =>
    material?.materialName ||
    material?.rawMaterialName ||
    "";

const getRawMaterialId = (item) =>
    item?.rawMaterialId ??
    item?.rawMaterial?.rawMaterialId ??
    "";

const getUnitForRawMaterial = (materialName) => {
    const name = String(materialName || "").trim().toLowerCase();

    const units = {
        cement: "BAG",
        "fly ash": "TON",
        hardner: "LITER",
        jelly: "CUBIC_METER",
        sand: "CUBIC_METER",
        water: "LITER",
    };

    return units[name] || "";
};

const calculateItemTotal = (item) => {
    const quantity = Number(item?.quantity || 0);
    const unitPrice = Number(item?.unitPrice || 0);

    const total = quantity * unitPrice;

    return Number.isFinite(total) ? total : 0;
};

const calculatePurchaseTotal = (items) =>
    Array.isArray(items)
        ? items.reduce(
              (total, item) => total + calculateItemTotal(item),
              0
          )
        : 0;

const formatCurrency = (value) =>
    `INR ${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const sanitizeInteger = (value) =>
    String(value || "").replace(/\D/g, "");

export default function PurchaseForm({
    mode = "add",
    purchase = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState(() => {
        const today = getTodayDate();

        return {
            ...INITIAL_FORM,
            purchaseDate: today,
            invoiceDate: today,
            invoiceNumber: generateInvoiceNumber(today, "01"),
        };
    });

    const [suppliers, setSuppliers] = useState([]);
    const [rawMaterials, setRawMaterials] = useState([]);

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const [supplierPickerOpen, setSupplierPickerOpen] = useState(false);
    const [materialPickerIndex, setMaterialPickerIndex] = useState(null);
    const [paymentStatusPickerOpen, setPaymentStatusPickerOpen] = useState(false);
    

    useEffect(() => {
        let mounted = true;

        const loadData = async () => {
            try {
                const [supplierResponse, materialResponse] =
                    await Promise.all([
                        apiGet("/api/suppliers"),
                        apiGet("/api/raw-materials"),
                    ]);

                const supplierRecords =
                    getResponseRecords(supplierResponse);

                const materialRecords =
                    getResponseRecords(materialResponse);

                if (mounted) {
                    setSuppliers(supplierRecords);
                    setRawMaterials(materialRecords);
                }

                if (isEdit && purchase?.purchaseId != null) {
                    const response = await apiGet(
                        `/api/purchases/${purchase.purchaseId}`
                    );

                    const record = getResponseRecord(response);

                    if (!record) {
                        throw new Error(
                            "Unable to load purchase details."
                        );
                    }

                    const purchaseDate = record.purchaseDate
                        ? String(record.purchaseDate).slice(0, 10)
                        : "";

                    const invoiceParts = parseInvoiceNumber(
                        record.invoiceNumber,
                        purchaseDate
                    );

                    const purchaseItems = Array.isArray(
                        record.purchaseItems
                    )
                        ? record.purchaseItems
                        : Array.isArray(record.items)
                            ? record.items
                            : [];

                    const mappedItems = purchaseItems.map((item) => {
                        const rawMaterialId = getRawMaterialId(item);

                        const material = materialRecords.find(
                            (entry) =>
                                String(
                                    entry.rawMaterialId
                                ) === String(rawMaterialId)
                        );

                        const materialName =
                            item.materialName ||
                            item.rawMaterialName ||
                            item.rawMaterial?.materialName ||
                            item.rawMaterial?.rawMaterialName ||
                            getMaterialName(material);

                        return {
                            purchaseItemId:
                                item.purchaseItemId ?? "",
                            rawMaterialId: String(
                                rawMaterialId || ""
                            ),
                            quantity: String(item.quantity ?? ""),
                            unit:
                                item.unit ||
                                getUnitForRawMaterial(materialName),
                            unitPrice: String(item.unitPrice ?? ""),
                            remarks: item.remarks || "",
                        };
                    });

                    if (mounted) {
                        setForm({
                            supplierId: String(
                                record.supplierId ??
                                record.supplier?.supplierId ??
                                ""
                            ),
                            purchaseDate,
                            invoiceDate: invoiceParts.invoiceDate,
                            invoiceSequence:
                                invoiceParts.invoiceSequence,
                            invoiceNumber:
                                record.invoiceNumber ||
                                generateInvoiceNumber(
                                    invoiceParts.invoiceDate,
                                    invoiceParts.invoiceSequence
                                ),
                            paymentStatus:
                                record.paymentStatus || "PENDING",
                            items:
                                mappedItems.length > 0
                                    ? mappedItems
                                    : [{ ...EMPTY_ITEM }],
                        });
                    }
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message ||
                            "Unable to load purchase information."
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
    }, [isEdit, purchase?.purchaseId]);

    const availableSuppliers = useMemo(
        () =>
            isEdit
                ? suppliers
                : suppliers.filter(
                      (supplier) =>
                          String(supplier.status || "").toUpperCase() ===
                          "ACTIVE"
                  ),
        [suppliers, isEdit]
    );

    const selectedSupplier = useMemo(
        () =>
            suppliers.find(
                (supplier) =>
                    String(supplier.supplierId) ===
                    String(form.supplierId)
            ),
        [suppliers, form.supplierId]
    );

    const purchaseTotal = calculatePurchaseTotal(form.items);

    const updateInvoiceNumber = (invoiceDate, sequence) => {
        setForm((previous) => ({
            ...previous,
            invoiceDate,
            invoiceSequence: sequence,
            invoiceNumber: generateInvoiceNumber(
                invoiceDate,
                sequence
            ),
        }));
    };

    const handlePurchaseDateChange = (value) => {
        updateInvoiceNumber(value, form.invoiceSequence);

        setForm((previous) => ({
            ...previous,
            purchaseDate: value,
            invoiceDate: value,
            invoiceNumber: generateInvoiceNumber(
                value,
                previous.invoiceSequence
            ),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            purchaseDate: "",
            invoiceDate: "",
        }));
    };

    const handleInvoiceDateChange = (value) => {
        updateInvoiceNumber(value, form.invoiceSequence);

        setFieldErrors((previous) => ({
            ...previous,
            invoiceDate: "",
        }));
    };

    const handleInvoiceSequenceChange = (value) => {
        const sequence = sanitizeInteger(value);

        setForm((previous) => ({
            ...previous,
            invoiceSequence: sequence,
            invoiceNumber: generateInvoiceNumber(
                previous.invoiceDate,
                sequence
            ),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            invoiceSequence: "",
        }));
    };

    const handleFieldChange = (event) => {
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

    const handleItemChange = (index, field, value) => {
        setForm((previous) => ({
            ...previous,
            items: previous.items.map((item, itemIndex) => {
                if (itemIndex !== index) return item;

                return {
                    ...item,
                    [field]: value,
                };
            }),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [`item-${index}-${field}`]: "",
        }));

        setError("");
    };

    const handleMaterialSelect = (index, material) => {
        const materialName = getMaterialName(material);

        setForm((previous) => ({
            ...previous,
            items: previous.items.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                          ...item,
                          rawMaterialId: String(
                              material.rawMaterialId
                          ),
                          unit: getUnitForRawMaterial(materialName),
                      }
                    : item
            ),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [`item-${index}-rawMaterialId`]: "",
        }));

        setMaterialPickerIndex(null);
    };

    const handleAddItem = () => {
        setForm((previous) => ({
            ...previous,
            items: [...previous.items, { ...EMPTY_ITEM }],
        }));
    };

    const handleRemoveItem = (index) => {
        if (form.items.length <= 1 || saving) return;

        setForm((previous) => ({
            ...previous,
            items: previous.items.filter(
                (_, itemIndex) => itemIndex !== index
            ),
        }));

        setFieldErrors({});
    };

    const validateForm = () => {
        const errors = {};

        if (!form.supplierId) {
            errors.supplierId = "Please select a supplier.";
        }

        if (!form.purchaseDate) {
            errors.purchaseDate = "Purchase date is required.";
        }

        if (!form.invoiceDate) {
            errors.invoiceDate = "Invoice date is required.";
        }

        if (
            !form.invoiceSequence ||
            !Number.isInteger(Number(form.invoiceSequence)) ||
            Number(form.invoiceSequence) < 1
        ) {
            errors.invoiceSequence =
                "Enter a valid invoice sequence (minimum 1).";
        }

        if (!form.invoiceNumber) {
            errors.invoiceNumber = "Invoice number is required.";
        }

        if (!["PENDING", "PAID"].includes(form.paymentStatus)) {
            errors.paymentStatus = "Select a valid payment status.";
        }

        if (!form.items.length) {
            errors.items = "At least one purchase item is required.";
        }

        form.items.forEach((item, index) => {
            if (!item.rawMaterialId) {
                errors[`item-${index}-rawMaterialId`] =
                    "Select a raw material.";
            }

            if (
                item.quantity === "" ||
                !Number.isInteger(Number(item.quantity)) ||
                Number(item.quantity) < 0
            ) {
                errors[`item-${index}-quantity`] =
                    "Enter a valid non-negative whole quantity.";
            }

            if (
                item.unitPrice === "" ||
                !Number.isInteger(Number(item.unitPrice)) ||
                Number(item.unitPrice) < 0
            ) {
                errors[`item-${index}-unitPrice`] =
                    "Enter a valid non-negative whole unit price.";
            }
        });

        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        const payload = {
            supplierId: Number(form.supplierId),
            purchaseDate: form.purchaseDate,
            invoiceNumber: form.invoiceNumber,
            paymentStatus: form.paymentStatus,
            items: form.items.map((item) => ({
                ...(item.purchaseItemId
                    ? {
                          purchaseItemId: item.purchaseItemId,
                      }
                    : {}),
                rawMaterialId: Number(item.rawMaterialId),
                quantity: Number(item.quantity),
                unit: item.unit,
                unitPrice: Number(item.unitPrice),
                remarks: item.remarks.trim(),
            })),
        };

        setSaving(true);
        setError("");

        try {
            if (isEdit) {
                await apiPut(
                    `/api/purchases/${purchase.purchaseId}`,
                    payload
                );
            } else {
                await apiPost("/api/purchases", payload);
            }

            onSuccess?.();
        } catch (err) {
            setError(
                err?.message ||
                    (isEdit
                        ? "Unable to update purchase."
                        : "Unable to create purchase.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-purchase-page">
                <div className="mobile-purchase-state">
                    Loading purchase details...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-purchase-page mobile-purchase-form-page">
            <div className="mobile-purchase-page-header">
                <div>
                    <h2>
                        {isEdit ? "Edit Purchase" : "Add Purchase"}
                    </h2>
                    <p>
                        {isEdit
                            ? "Update purchase information"
                            : "Enter purchase details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-purchase-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-purchase-error">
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
                <section className="mobile-purchase-form-section">
                    <h3>Purchase Information</h3>
                    <p>Enter the supplier and purchase details.</p>

                    <div className="mobile-purchase-form-grid">
                        <div className="mobile-purchase-field">
                            <label>
                                Supplier
                                <span className="mobile-purchase-required">
                                    *
                                </span>
                            </label>

                            <button
                                type="button"
                                className={`mobile-purchase-picker-trigger ${
                                    fieldErrors.supplierId ? "has-error" : ""
                                }`}
                                onClick={() =>
                                    setSupplierPickerOpen(true)
                                }
                                disabled={saving}
                            >
                                <span>
                                    {selectedSupplier?.supplierName ||
                                        "Select supplier"}
                                </span>
                                <span>⌄</span>
                            </button>

                            {fieldErrors.supplierId && (
                                <span className="mobile-purchase-field-error">
                                    {fieldErrors.supplierId}
                                </span>
                            )}
                        </div>

                        <div className="mobile-purchase-field">
                            <label htmlFor="purchaseDate">
                                Purchase Date
                                <span className="mobile-purchase-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="purchaseDate"
                                type="date"
                                value={form.purchaseDate}
                                onChange={(event) =>
                                    handlePurchaseDateChange(
                                        event.target.value
                                    )
                                }
                                disabled={saving}
                                className={
                                    fieldErrors.purchaseDate
                                        ? "has-error"
                                        : ""
                                }
                            />

                            {fieldErrors.purchaseDate && (
                                <span className="mobile-purchase-field-error">
                                    {fieldErrors.purchaseDate}
                                </span>
                            )}
                        </div>

                        <div className="mobile-purchase-field">
                            <label htmlFor="invoiceDate">
                                Invoice Date
                                <span className="mobile-purchase-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="invoiceDate"
                                type="date"
                                value={form.invoiceDate}
                                onChange={(event) =>
                                    handleInvoiceDateChange(
                                        event.target.value
                                    )
                                }
                                disabled={saving}
                                className={
                                    fieldErrors.invoiceDate
                                        ? "has-error"
                                        : ""
                                }
                            />

                            {fieldErrors.invoiceDate && (
                                <span className="mobile-purchase-field-error">
                                    {fieldErrors.invoiceDate}
                                </span>
                            )}
                        </div>

                        <div className="mobile-purchase-field">
                            <label htmlFor="invoiceSequence">
                                Invoice Sequence
                                <span className="mobile-purchase-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="invoiceSequence"
                                type="text"
                                inputMode="numeric"
                                value={form.invoiceSequence}
                                onChange={(event) =>
                                    handleInvoiceSequenceChange(
                                        event.target.value
                                    )
                                }
                                placeholder="01"
                                disabled={saving}
                                className={
                                    fieldErrors.invoiceSequence
                                        ? "has-error"
                                        : ""
                                }
                            />

                            {fieldErrors.invoiceSequence && (
                                <span className="mobile-purchase-field-error">
                                    {fieldErrors.invoiceSequence}
                                </span>
                            )}
                        </div>

                        <div className="mobile-purchase-field full-width">
                            <label htmlFor="invoiceNumber">
                                Invoice Number
                            </label>

                            <input
                                id="invoiceNumber"
                                value={form.invoiceNumber}
                                readOnly
                                className="is-readonly"
                            />
                        </div>

                        <div className="mobile-purchase-field">
                            <label>
                                Payment Status
                                <span className="mobile-purchase-required">*</span>
                            </label>

                            <button
                                type="button"
                                className={`mobile-purchase-picker-trigger ${
                                    fieldErrors.paymentStatus ? "has-error" : ""
                                }`}
                                onClick={() => setPaymentStatusPickerOpen(true)}
                                disabled={saving}
                            >
                                <span>
                                    {form.paymentStatus === "PAID"
                                        ? "SKCP-PAID"
                                        : "SKCP-PENDING"}
                                </span>
                                <span>⌄</span>
                            </button>

                            {fieldErrors.paymentStatus && (
                                <span className="mobile-purchase-field-error">
                                    {fieldErrors.paymentStatus}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="mobile-purchase-form-section">
                    <div className="mobile-purchase-section-heading">
                        <div>
                            <h3>Purchase Items</h3>
                            <p>Add the raw materials purchased.</p>
                        </div>

                        <button
                            type="button"
                            className="mobile-purchase-add-item-button"
                            onClick={handleAddItem}
                            disabled={saving}
                        >
                            + Add Item
                        </button>
                    </div>

                    {fieldErrors.items && (
                        <span className="mobile-purchase-field-error">
                            {fieldErrors.items}
                        </span>
                    )}

                    <div className="mobile-purchase-items">
                        {form.items.map((item, index) => {
                            const selectedMaterial =
                                rawMaterials.find(
                                    (material) =>
                                        String(
                                            material.rawMaterialId
                                        ) ===
                                        String(item.rawMaterialId)
                                );

                            return (
                                <article
                                    className="mobile-purchase-item-card"
                                    key={
                                        item.purchaseItemId ||
                                        `purchase-item-${index}`
                                    }
                                >
                                    <div className="mobile-purchase-item-heading">
                                        <strong>
                                            Item {index + 1}
                                        </strong>

                                        {form.items.length > 1 && (
                                            <button
                                                type="button"
                                                className="mobile-purchase-remove-item"
                                                onClick={() =>
                                                    handleRemoveItem(index)
                                                }
                                                disabled={saving}
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>

                                    <div className="mobile-purchase-form-grid">
                                        <div className="mobile-purchase-field full-width">
                                            <label>
                                                Raw Material
                                                <span className="mobile-purchase-required">
                                                    *
                                                </span>
                                            </label>

                                            <button
                                                type="button"
                                                className={`mobile-purchase-picker-trigger ${
                                                    fieldErrors[
                                                        `item-${index}-rawMaterialId`
                                                    ]
                                                        ? "has-error"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setMaterialPickerIndex(
                                                        index
                                                    )
                                                }
                                                disabled={saving}
                                            >
                                                <span>
                                                    {selectedMaterial
                                                        ? getMaterialName(
                                                              selectedMaterial
                                                          )
                                                        : "Select raw material"}
                                                </span>
                                                <span>⌄</span>
                                            </button>

                                            {fieldErrors[
                                                `item-${index}-rawMaterialId`
                                            ] && (
                                                <span className="mobile-purchase-field-error">
                                                    {
                                                        fieldErrors[
                                                            `item-${index}-rawMaterialId`
                                                        ]
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <div className="mobile-purchase-field">
                                            <label>
                                                Quantity
                                                <span className="mobile-purchase-required">
                                                    *
                                                </span>
                                            </label>

                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min="0"
                                                step="1"
                                                value={item.quantity}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "quantity",
                                                        sanitizeInteger(
                                                            event.target.value
                                                        )
                                                    )
                                                }
                                                placeholder="Enter quantity"
                                                disabled={saving}
                                                className={
                                                    fieldErrors[
                                                        `item-${index}-quantity`
                                                    ]
                                                        ? "has-error"
                                                        : ""
                                                }
                                            />

                                            {fieldErrors[
                                                `item-${index}-quantity`
                                            ] && (
                                                <span className="mobile-purchase-field-error">
                                                    {
                                                        fieldErrors[
                                                            `item-${index}-quantity`
                                                        ]
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <div className="mobile-purchase-field">
                                            <label>Unit</label>

                                            <input
                                                value={item.unit}
                                                readOnly
                                                className="is-readonly"
                                                placeholder="Auto selected"
                                            />
                                        </div>

                                        <div className="mobile-purchase-field">
                                            <label>
                                                Unit Price (INR)
                                                <span className="mobile-purchase-required">
                                                    *
                                                </span>
                                            </label>

                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                min="0"
                                                step="1"
                                                value={item.unitPrice}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "unitPrice",
                                                        sanitizeInteger(
                                                            event.target.value
                                                        )
                                                    )
                                                }
                                                placeholder="Enter unit price"
                                                disabled={saving}
                                                className={
                                                    fieldErrors[
                                                        `item-${index}-unitPrice`
                                                    ]
                                                        ? "has-error"
                                                        : ""
                                                }
                                            />

                                            {fieldErrors[
                                                `item-${index}-unitPrice`
                                            ] && (
                                                <span className="mobile-purchase-field-error">
                                                    {
                                                        fieldErrors[
                                                            `item-${index}-unitPrice`
                                                        ]
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <div className="mobile-purchase-field">
                                            <label>Item Total</label>

                                            <input
                                                value={formatCurrency(
                                                    calculateItemTotal(item)
                                                )}
                                                readOnly
                                                className="is-readonly"
                                            />
                                        </div>

                                        <div className="mobile-purchase-field full-width">
                                            <label>Remarks</label>

                                            <textarea
                                                value={item.remarks}
                                                onChange={(event) =>
                                                    handleItemChange(
                                                        index,
                                                        "remarks",
                                                        event.target.value
                                                    )
                                                }
                                                rows={2}
                                                placeholder="Enter remarks (optional)"
                                                disabled={saving}
                                            />
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>

                <section className="mobile-purchase-total-section">
                    <span>Purchase Total Amount</span>
                    <strong>{formatCurrency(purchaseTotal)}</strong>
                </section>

                <div className="mobile-purchase-form-actions">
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
                                ? "Update Purchase"
                                : "Save Purchase"}
                    </button>
                </div>
            </form>

            {supplierPickerOpen && (
                <div
                    className="mobile-purchase-picker-backdrop"
                    onClick={() => setSupplierPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-purchase-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select supplier"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-purchase-picker-heading">
                            <strong>Select Supplier</strong>
                            <button
                                type="button"
                                onClick={() =>
                                    setSupplierPickerOpen(false)
                                }
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-purchase-picker-options">
                            {availableSuppliers.length === 0 ? (
                                <p>No suppliers available.</p>
                            ) : (
                                availableSuppliers.map((supplier) => (
                                    <button
                                        type="button"
                                        key={supplier.supplierId}
                                        className={
                                            String(form.supplierId) ===
                                            String(supplier.supplierId)
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() => {
                                            setForm((previous) => ({
                                                ...previous,
                                                supplierId: String(
                                                    supplier.supplierId
                                                ),
                                            }));

                                            setFieldErrors((previous) => ({
                                                ...previous,
                                                supplierId: "",
                                            }));

                                            setSupplierPickerOpen(false);
                                        }}
                                    >
                                        {supplier.supplierName}
                                        {String(form.supplierId) ===
                                            String(supplier.supplierId) && (
                                            <span>✓</span>
                                        )}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {paymentStatusPickerOpen && (
    <div
        className="mobile-purchase-picker-backdrop"
        onClick={() => setPaymentStatusPickerOpen(false)}
        role="presentation"
    >
        <div
            className="mobile-purchase-picker-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Select payment status"
            onClick={(event) => event.stopPropagation()}
        >
            <div className="mobile-purchase-picker-heading">
                <strong>Select Payment Status</strong>

                <button
                    type="button"
                    onClick={() => setPaymentStatusPickerOpen(false)}
                >
                    ×
                </button>
            </div>

            <div className="mobile-purchase-picker-options">
                {[
                    { value: "PENDING", label: "SKCP-PENDING" },
                    { value: "PAID", label: "SKCP-PAID" },
                ].map((option) => (
                    <button
                        type="button"
                        key={option.value}
                        className={
                            form.paymentStatus === option.value
                                ? "selected"
                                : ""
                        }
                        onClick={() => {
                            setForm((previous) => ({
                                ...previous,
                                paymentStatus: option.value,
                            }));

                            setFieldErrors((previous) => ({
                                ...previous,
                                paymentStatus: "",
                            }));

                            setPaymentStatusPickerOpen(false);
                        }}
                    >
                        {option.label}

                        {form.paymentStatus === option.value && (
                            <span>✓</span>
                        )}
                    </button>
                ))}
            </div>
        </div>
    </div>
)}

            
            {materialPickerIndex !== null && (
                <div
                    className="mobile-purchase-picker-backdrop"
                    onClick={() => setMaterialPickerIndex(null)}
                    role="presentation"
                >
                    <div
                        className="mobile-purchase-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select raw material"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-purchase-picker-heading">
                            <strong>Select Raw Material</strong>
                            <button
                                type="button"
                                onClick={() =>
                                    setMaterialPickerIndex(null)
                                }
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-purchase-picker-options">
                            {rawMaterials
                                .filter(
                                    (material) =>
                                        String(
                                            material.status || ""
                                        ).toUpperCase() === "ACTIVE"
                                )
                                .map((material) => (
                                    <button
                                        type="button"
                                        key={material.rawMaterialId}
                                        className={
                                            String(
                                                form.items[
                                                    materialPickerIndex
                                                ]?.rawMaterialId
                                            ) ===
                                            String(
                                                material.rawMaterialId
                                            )
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() =>
                                            handleMaterialSelect(
                                                materialPickerIndex,
                                                material
                                            )
                                        }
                                    >
                                        {getMaterialName(material)}
                                        {String(
                                            form.items[
                                                materialPickerIndex
                                            ]?.rawMaterialId
                                        ) ===
                                            String(
                                                material.rawMaterialId
                                            ) && <span>✓</span>}
                                    </button>
                                ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
