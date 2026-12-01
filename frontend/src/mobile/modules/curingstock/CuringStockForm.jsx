import { useEffect, useState } from "react";
import {
    apiGet,
    apiPost,
    apiPut,
    apiPatch,
} from "../../../services/api";

const EMPTY_ADD_FORM = {
    productionId: "",
    productId: "",
    quantity: "",
    productionDate: "",
    remarks: "",
};

function addDaysToDate(dateValue, days) {
    if (!dateValue) return "";

    const date = new Date(
        `${String(dateValue).slice(0, 10)}T00:00:00`
    );

    if (Number.isNaN(date.getTime())) return "";

    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatLongDate(dateValue) {
    if (!dateValue) return "-";

    const value = String(dateValue).slice(0, 10);
    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return dateValue;

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

function getTodayLocalDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getExpectedReadyDate(stock) {
    return (
        stock?.expectedReadyDate ||
        addDaysToDate(stock?.productionDate, 3)
    );
}

function isReadyDateReached(stock) {
    const expectedDate = getExpectedReadyDate(stock);

    return Boolean(
        expectedDate &&
        getTodayLocalDate() >= String(expectedDate).slice(0, 10)
    );
}

function getErrorMessage(error, fallback) {
    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallback
    );
}

function getStatusOptions(currentStatus) {
    if (currentStatus === "CURING") {
        return ["CURING", "READY"];
    }

    if (currentStatus === "READY") {
        return ["READY", "MOVED"];
    }

    if (currentStatus === "MOVED") {
        return ["MOVED"];
    }

    return [currentStatus || "CURING"];
}

const CuringStockForm = ({
    mode = "add",
    curingStock = null,
    onBack,
    onSuccess,
}) => {
    const isEdit = mode === "edit";

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [editingStock, setEditingStock] = useState(null);

    const [addForm, setAddForm] = useState({
        ...EMPTY_ADD_FORM,
    });

    const [editForm, setEditForm] = useState({
        status: "CURING",
        remarks: "",
    });

    // Load the complete server record before editing.
    useEffect(() => {
        if (!isEdit || !curingStock?.curingStockId) {
            setLoading(false);
            return;
        }

        let active = true;

        const loadStock = async () => {
            try {
                setLoading(true);
                setError("");

                const result = await apiGet(
                    `/api/curing-stock/${curingStock.curingStockId}`
                );

                const stockData = result?.data;

                if (!stockData) {
                    throw new Error(
                        "Curing stock details were not returned."
                    );
                }

                if (!active) return;

                const normalizedStock = {
                    ...curingStock,
                    ...stockData,
                    productName:
                        stockData.productName ||
                        curingStock.productName ||
                        "-",
                    size:
                        stockData.size ||
                        curingStock.size ||
                        "-",
                };

                setEditingStock(normalizedStock);

                setEditForm({
                    status: stockData.status || "CURING",
                    remarks: stockData.remarks || "",
                });
            } catch (err) {
                if (!active) return;

                console.error(
                    "Error loading curing stock for edit:",
                    err
                );

                setError(
                    getErrorMessage(
                        err,
                        "Unable to load the curing stock record."
                    )
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadStock();

        return () => {
            active = false;
        };
    }, [isEdit, curingStock]);

    const handleAddChange = (event) => {
        const { name, value } = event.target;

        setAddForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleEditChange = (event) => {
        const { name, value } = event.target;

        setEditForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Create curing stock — same API and validation as desktop.
    const handleCreateStock = async (event) => {
        event.preventDefault();
        setError("");

        if (
            !addForm.productionId ||
            Number(addForm.productionId) < 1
        ) {
            setError("Please enter a valid production ID.");
            return;
        }

        if (
            !addForm.productId ||
            Number(addForm.productId) < 1
        ) {
            setError("Please enter a valid product ID.");
            return;
        }

        if (
            addForm.quantity === "" ||
            !Number.isFinite(Number(addForm.quantity)) ||
            Number(addForm.quantity) <= 0
        ) {
            setError("Quantity must be greater than zero.");
            return;
        }

        if (!addForm.productionDate) {
            setError("Please enter a production date.");
            return;
        }

        const payload = {
            productionId: Number(addForm.productionId),
            productId: Number(addForm.productId),
            quantity: Number(addForm.quantity),
            productionDate: addForm.productionDate,
            remarks: addForm.remarks.trim() || null,
        };

        try {
            setSaving(true);

            await apiPost("/api/curing-stock", payload);

            onSuccess?.("Curing stock added successfully.");
        } catch (err) {
            console.error("Error creating curing stock:", err);

            setError(
                getErrorMessage(
                    err,
                    "Unable to create curing stock."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    // Update remarks and status — same sequence as desktop.
    const handleUpdateStock = async (event) => {
        event.preventDefault();

        if (!editingStock) return;

        setError("");

        const originalStatus =
            editingStock.status || "CURING";

        const requestedStatus = editForm.status;

        const remarksChanged =
            (editForm.remarks || "").trim() !==
            (editingStock.remarks || "").trim();

        const statusChanged =
            requestedStatus !== originalStatus;

        if (!["CURING", "READY", "MOVED"].includes(requestedStatus)) {
            setError("Please select a valid curing status.");
            return;
        }

        if (statusChanged) {
            const validTransition =
                (originalStatus === "CURING" &&
                    requestedStatus === "READY") ||
                (originalStatus === "READY" &&
                    requestedStatus === "MOVED");

            if (!validTransition) {
                setError(
                    "Invalid status transition. Only CURING → READY and READY → MOVED are allowed."
                );
                return;
            }

            if (
                originalStatus === "CURING" &&
                requestedStatus === "READY" &&
                !isReadyDateReached(editingStock)
            ) {
                setError(
                    `This stock cannot be marked READY before ${formatLongDate(
                        getExpectedReadyDate(editingStock)
                    )}.`
                );
                return;
            }
        }

        if (!statusChanged && !remarksChanged) {
            onBack?.();
            return;
        }

        if (remarksChanged && originalStatus !== "CURING") {
            setError(
                "Remarks can only be updated while the stock status is CURING."
            );
            return;
        }

        try {
            setSaving(true);

            // Save remarks first, using the required PUT DTO fields.
            if (remarksChanged) {
                await apiPut(
                    `/api/curing-stock/${editingStock.curingStockId}`,
                    {
                        productionId: Number(editingStock.productionId),
                        productId: Number(editingStock.productId),
                        quantity: Number(editingStock.quantity),
                        productionDate: String(
                            editingStock.productionDate
                        ).slice(0, 10),
                        remarks: editForm.remarks.trim() || null,
                    }
                );
            }

            // Update status through the dedicated PATCH endpoint.
            if (statusChanged) {
                await apiPatch(
                    `/api/curing-stock/${editingStock.curingStockId}/status`,
                    {
                        status: requestedStatus,
                    }
                );
            }

            onSuccess?.("Curing stock updated successfully.");
        } catch (err) {
            console.error("Error updating curing stock:", err);

            setError(
                getErrorMessage(
                    err,
                    "Unable to update curing stock. Please check the latest server status."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <section className="mobile-curing-stock-form">
                <p>Loading curing stock details...</p>
            </section>
        );
    }

    if (isEdit && !editingStock) {
        return (
            <section className="mobile-curing-stock-form">
                <div className="mobile-curing-stock-form-header">
                    <div className="mobile-curing-stock-form-title-row">
                        <h2>Edit Curing Stock</h2>
                        <button
                            type="button"
                            className="mobile-curing-stock-back"
                            onClick={onBack}
                            disabled={saving}
                        >
                            ← Back
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="mobile-curing-stock-error" role="alert">
                        {error}
                    </div>
                )}
            </section>
        );
    }

    const expectedReadyDate = isEdit
        ? getExpectedReadyDate(editingStock)
        : addDaysToDate(addForm.productionDate, 3);

    const originalStatus = editingStock?.status || "CURING";

    const statusOptions = isEdit
        ? getStatusOptions(originalStatus)
        : [];

    return (
        <section className="mobile-curing-stock-form">
            <div className="mobile-curing-stock-form-header">
                <div className="mobile-curing-stock-form-title-row">
                    <h2>
                        {isEdit ? "Edit Curing Stock" : "Add Curing Stock"}
                    </h2>

                    <button
                        type="button"
                        className="mobile-curing-stock-back"
                        onClick={onBack}
                        disabled={saving}
                    >
                        ← Back
                    </button>
                </div>

                <p>
                    {isEdit
                        ? "Update curing status or remarks."
                        : "Record new curing stock information."}
                </p>
            </div>

            {error && (
                <div
                    className="mobile-curing-stock-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <form
                onSubmit={
                    isEdit
                        ? handleUpdateStock
                        : handleCreateStock
                }
            >
                {!isEdit ? (
                    <>
                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-production-id">
                                Production ID
                            </label>

                            <input
                                id="curing-production-id"
                                type="number"
                                name="productionId"
                                min="1"
                                value={addForm.productionId}
                                onChange={handleAddChange}
                                placeholder="Enter production ID"
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-product-id">
                                Product ID
                            </label>

                            <input
                                id="curing-product-id"
                                type="number"
                                name="productId"
                                min="1"
                                value={addForm.productId}
                                onChange={handleAddChange}
                                placeholder="Enter product ID"
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-quantity">
                                Quantity
                            </label>

                            <input
                                id="curing-quantity"
                                type="number"
                                name="quantity"
                                min="0.01"
                                step="0.01"
                                value={addForm.quantity}
                                onChange={handleAddChange}
                                placeholder="Enter quantity"
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-production-date">
                                Production Date
                            </label>

                            <input
                                id="curing-production-date"
                                type="date"
                                name="productionDate"
                                value={addForm.productionDate}
                                onChange={handleAddChange}
                                required
                                disabled={saving}
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-expected-date">
                                Expected Ready Date
                            </label>

                            <input
                                id="curing-expected-date"
                                type="text"
                                value={
                                    expectedReadyDate
                                        ? formatLongDate(expectedReadyDate)
                                        : "-"
                                }
                                disabled
                            />

                            <small>
                                Calculated automatically as Production Date
                                + 3 days.
                            </small>
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-add-remarks">
                                Remarks
                            </label>

                            <textarea
                                id="curing-add-remarks"
                                name="remarks"
                                rows="3"
                                maxLength="255"
                                value={addForm.remarks}
                                onChange={handleAddChange}
                                placeholder="Enter remarks"
                                disabled={saving}
                            />
                        </div>
                    </>
                ) : (
                    <>
                        <div className="mobile-curing-stock-field">
                            <label>Curing Stock ID</label>
                            <input
                                type="text"
                                value={editingStock.curingStockId ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Production ID</label>
                            <input
                                type="text"
                                value={editingStock.productionId ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Product ID</label>
                            <input
                                type="text"
                                value={editingStock.productId ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Product</label>
                            <input
                                type="text"
                                value={
                                    editingStock.productName ||
                                    `Product ${editingStock.productId}`
                                }
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Size</label>
                            <input
                                type="text"
                                value={editingStock.size || "-"}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Quantity</label>
                            <input
                                type="text"
                                value={editingStock.quantity ?? ""}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Production Date</label>
                            <input
                                type="text"
                                value={formatLongDate(
                                    editingStock.productionDate
                                )}
                                disabled
                            />
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label>Expected Ready Date</label>
                            <input
                                type="text"
                                value={formatLongDate(expectedReadyDate)}
                                disabled
                            />

                            <small>
                                Production Date + 3 days. READY is allowed
                                only on or after this date.
                            </small>
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-edit-status">
                                Status
                            </label>

                            <select
                                id="curing-edit-status"
                                name="status"
                                value={editForm.status}
                                onChange={handleEditChange}
                                disabled={saving}
                                required
                            >
                                {statusOptions.map((status) => {
                                    const isEarlyReady =
                                        status === "READY" &&
                                        !isReadyDateReached(editingStock);

                                    return (
                                        <option
                                            key={status}
                                            value={status}
                                            disabled={isEarlyReady}
                                        >
                                            {status}
                                            {isEarlyReady
                                                ? " (Not yet due)"
                                                : ""}
                                        </option>
                                    );
                                })}
                            </select>

                            {originalStatus === "CURING" &&
                                !isReadyDateReached(editingStock) && (
                                    <small>
                                        READY becomes available on{" "}
                                        {formatLongDate(expectedReadyDate)}.
                                    </small>
                                )}

                            {originalStatus === "READY" && (
                                <small>
                                    After the stock has transferred
                                    successfully, change the status to MOVED.
                                </small>
                            )}

                            {originalStatus === "MOVED" && (
                                <small>
                                    This stock has been moved. Its status
                                    cannot be changed back.
                                </small>
                            )}
                        </div>

                        <div className="mobile-curing-stock-field">
                            <label htmlFor="curing-edit-remarks">
                                Remarks
                            </label>

                            <textarea
                                id="curing-edit-remarks"
                                name="remarks"
                                rows="3"
                                maxLength="255"
                                value={editForm.remarks}
                                onChange={handleEditChange}
                                placeholder="Enter remarks"
                                disabled={
                                    saving ||
                                    originalStatus !== "CURING"
                                }
                            />

                            {originalStatus !== "CURING" && (
                                <small>
                                    Remarks cannot be edited after the stock
                                    leaves the CURING status.
                                </small>
                            )}
                        </div>
                    </>
                )}

                <div className="mobile-curing-stock-form-actions">
                    <button
                        type="button"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Save Changes"
                                : "Add Curing Stock"}
                    </button>
                </div>
            </form>
        </section>
    );
};

export default CuringStockForm;
