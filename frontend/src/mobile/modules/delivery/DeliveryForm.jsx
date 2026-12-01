
import { useEffect, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const DELIVERY_STATUSES = [
    "PENDING",
    "IN_PROGRESS",
    "DELIVERED",
    "CANCELLED",
];

const INITIAL_FORM = {
    orderId: "",
    deliveryDate: "",
    tripNumber: "1",
    totalTrips: "1",
    vehicleType: "",
    vehicleNumber: "",
    driverName: "",
    transportMode: "",
    transportCost: "",
    deliveryStatus: "PENDING",
    remarks: "",
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const unwrapResponse = (result) => result?.data || result;

const formatDateForInput = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value).slice(0, 10);
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const formatDeliveryStatus = (status) =>
    String(status || "PENDING").replaceAll("_", " ");

function DeliveryForm({
    mode = "create",
    deliveryId = null,
    onBack,
    onSuccess,
    onNotify,
}) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState(INITIAL_FORM);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [errors, setErrors] = useState({});
    const [statusPickerOpen, setStatusPickerOpen] = useState(false);

    useEffect(() => {
        let active = true;

        const loadDelivery = async () => {
            if (!isEdit || !deliveryId) {
                setForm(INITIAL_FORM);
                setLoading(false);
                return;
            }

            setLoading(true);
            setLoadError("");

            try {
                const result = await apiGet(`/api/deliveries/${deliveryId}`);
                const delivery = unwrapResponse(result);

                if (!active) return;

                setForm({
                    orderId: delivery?.orderId ?? "",
                    deliveryDate: formatDateForInput(delivery?.deliveryDate),
                    tripNumber: delivery?.tripNumber ?? "1",
                    totalTrips: delivery?.totalTrips ?? "1",
                    vehicleType: delivery?.vehicleType ?? "",
                    vehicleNumber: delivery?.vehicleNumber ?? "",
                    driverName: delivery?.driverName ?? "",
                    transportMode: delivery?.transportMode ?? "",
                    transportCost: delivery?.transportCost ?? "",
                    deliveryStatus: delivery?.deliveryStatus || "PENDING",
                    remarks: delivery?.remarks ?? "",
                });
            } catch (error) {
                if (!active) return;

                setLoadError(getErrorMessage(error));
                onNotify?.(getErrorMessage(error));
            } finally {
                if (active) setLoading(false);
            }
        };

        loadDelivery();

        return () => {
            active = false;
        };
    }, [isEdit, deliveryId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: "",
        }));
    };

    const handleStatusSelect = (status) => {
        setForm((previous) => ({
            ...previous,
            deliveryStatus: status,
        }));

        setErrors((previous) => ({
            ...previous,
            deliveryStatus: "",
        }));

        setStatusPickerOpen(false);
    };

    const validateForm = () => {
        const nextErrors = {};

        const orderId = Number(form.orderId);
        const tripNumber = Number(form.tripNumber);
        const totalTrips = Number(form.totalTrips);
        const transportCost =
            form.transportCost === "" ? 0 : Number(form.transportCost);

        if (!form.orderId || !Number.isInteger(orderId) || orderId <= 0) {
            nextErrors.orderId = "Enter a valid Order ID.";
        }

        if (!form.deliveryDate) {
            nextErrors.deliveryDate = "Delivery date is required.";
        }

        if (
            !form.tripNumber ||
            !Number.isInteger(tripNumber) ||
            tripNumber <= 0
        ) {
            nextErrors.tripNumber = "Enter a valid trip number.";
        }

        if (
            !form.totalTrips ||
            !Number.isInteger(totalTrips) ||
            totalTrips <= 0
        ) {
            nextErrors.totalTrips = "Enter a valid total number of trips.";
        }

        if (
            Number.isInteger(tripNumber) &&
            Number.isInteger(totalTrips) &&
            tripNumber > totalTrips
        ) {
            nextErrors.tripNumber = "Trip number cannot exceed total trips.";
        }

        if (!form.transportMode.trim()) {
            nextErrors.transportMode = "Transport mode is required.";
        } else if (form.transportMode.trim().length > 20) {
            nextErrors.transportMode = "Maximum 20 characters allowed.";
        }

        if (form.vehicleType.trim().length > 50) {
            nextErrors.vehicleType = "Maximum 50 characters allowed.";
        }

        if (form.vehicleNumber.trim().length > 20) {
            nextErrors.vehicleNumber = "Maximum 20 characters allowed.";
        }

        if (form.driverName.trim().length > 100) {
            nextErrors.driverName = "Maximum 100 characters allowed.";
        }

        if (
            form.transportCost !== "" &&
            (!Number.isFinite(transportCost) || transportCost < 0)
        ) {
            nextErrors.transportCost = "Enter a valid non-negative amount.";
        }

        if (
            isEdit &&
            !DELIVERY_STATUSES.includes(form.deliveryStatus)
        ) {
            nextErrors.deliveryStatus = "Select a valid delivery status.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        const payload = {
            orderId: Number(form.orderId),
            deliveryDate: form.deliveryDate,
            tripNumber: Number(form.tripNumber),
            totalTrips: Number(form.totalTrips),
            vehicleType: form.vehicleType.trim() || null,
            vehicleNumber: form.vehicleNumber.trim() || null,
            driverName: form.driverName.trim() || null,
            transportMode: form.transportMode.trim(),
            transportCost:
                form.transportCost === ""
                    ? 0
                    : Number(form.transportCost),
            remarks: form.remarks.trim() || null,
        };

        if (isEdit) {
            payload.deliveryStatus = form.deliveryStatus;
        }

        setSaving(true);

        try {
            if (isEdit) {
                await apiPut(`/api/deliveries/${deliveryId}`, payload);
                onNotify?.("Delivery updated successfully.");
            } else {
                await apiPost("/api/deliveries", payload);
                onNotify?.("Delivery created successfully.");
            }

            onSuccess?.();
        } catch (error) {
            onNotify?.(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-deliveries-loading">
                Loading delivery details...
            </div>
        );
    }

    if (loadError && isEdit) {
        return (
            <div className="mobile-deliveries-form-page">
                <div className="mobile-deliveries-error">
                    <p>{loadError}</p>

                    <button
                        type="button"
                        className="mobile-deliveries-secondary-btn"
                        onClick={onBack}
                    >
                        Back to Deliveries
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-deliveries-form-page">
            <div className="mobile-deliveries-form-header">
                <div className="mobile-deliveries-form-heading">
                    <h2>{isEdit ? "Edit Delivery" : "Add Delivery"}</h2>

                    <p>
                        {isEdit
                            ? `Update delivery #${deliveryId}`
                            : "Enter the delivery details"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-deliveries-form-back-btn"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            <form
                className="mobile-deliveries-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <section className="mobile-deliveries-form-section">
                    <h3>Order Details</h3>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-order-id">
                            Order ID <span>*</span>
                        </label>

                        <input
                            id="delivery-order-id"
                            type="number"
                            name="orderId"
                            min="1"
                            step="1"
                            value={form.orderId}
                            onChange={handleChange}
                            placeholder="Enter order ID"
                            required
                        />

                        {errors.orderId && (
                            <small className="mobile-deliveries-field-error">
                                {errors.orderId}
                            </small>
                        )}
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-date">
                            Delivery Date <span>*</span>
                        </label>

                        <input
                            id="delivery-date"
                            type="date"
                            name="deliveryDate"
                            value={form.deliveryDate}
                            onChange={handleChange}
                            required
                        />

                        {errors.deliveryDate && (
                            <small className="mobile-deliveries-field-error">
                                {errors.deliveryDate}
                            </small>
                        )}
                    </div>
                </section>

                <section className="mobile-deliveries-form-section">
                    <h3>Trip Details</h3>

                    <div className="mobile-deliveries-form-grid">
                        <div className="mobile-deliveries-field">
                            <label htmlFor="delivery-trip-number">
                                Trip Number <span>*</span>
                            </label>

                            <input
                                id="delivery-trip-number"
                                type="number"
                                name="tripNumber"
                                min="1"
                                step="1"
                                value={form.tripNumber}
                                onChange={handleChange}
                                required
                            />

                            {errors.tripNumber && (
                                <small className="mobile-deliveries-field-error">
                                    {errors.tripNumber}
                                </small>
                            )}
                        </div>

                        <div className="mobile-deliveries-field">
                            <label htmlFor="delivery-total-trips">
                                Total Trips <span>*</span>
                            </label>

                            <input
                                id="delivery-total-trips"
                                type="number"
                                name="totalTrips"
                                min="1"
                                step="1"
                                value={form.totalTrips}
                                onChange={handleChange}
                                required
                            />

                            {errors.totalTrips && (
                                <small className="mobile-deliveries-field-error">
                                    {errors.totalTrips}
                                </small>
                            )}
                        </div>
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-transport-mode">
                            Transport Mode <span>*</span>
                        </label>

                        <input
                            id="delivery-transport-mode"
                            type="text"
                            name="transportMode"
                            maxLength="20"
                            value={form.transportMode}
                            onChange={handleChange}
                            placeholder="Enter transport mode"
                            required
                        />

                        {errors.transportMode && (
                            <small className="mobile-deliveries-field-error">
                                {errors.transportMode}
                            </small>
                        )}
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-transport-cost">
                            Transport Cost
                        </label>

                        <input
                            id="delivery-transport-cost"
                            type="number"
                            name="transportCost"
                            min="0"
                            step="0.01"
                            value={form.transportCost}
                            onChange={handleChange}
                            placeholder="Enter transport cost"
                        />

                        {errors.transportCost && (
                            <small className="mobile-deliveries-field-error">
                                {errors.transportCost}
                            </small>
                        )}
                    </div>
                </section>

                <section className="mobile-deliveries-form-section">
                    <h3>Vehicle & Driver</h3>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-vehicle-type">
                            Vehicle Type
                        </label>

                        <input
                            id="delivery-vehicle-type"
                            type="text"
                            name="vehicleType"
                            maxLength="50"
                            value={form.vehicleType}
                            onChange={handleChange}
                            placeholder="Enter vehicle type"
                        />

                        {errors.vehicleType && (
                            <small className="mobile-deliveries-field-error">
                                {errors.vehicleType}
                            </small>
                        )}
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-vehicle-number">
                            Vehicle Number
                        </label>

                        <input
                            id="delivery-vehicle-number"
                            type="text"
                            name="vehicleNumber"
                            maxLength="20"
                            value={form.vehicleNumber}
                            onChange={handleChange}
                            placeholder="Enter vehicle number"
                        />

                        {errors.vehicleNumber && (
                            <small className="mobile-deliveries-field-error">
                                {errors.vehicleNumber}
                            </small>
                        )}
                    </div>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-driver-name">
                            Driver Name
                        </label>

                        <input
                            id="delivery-driver-name"
                            type="text"
                            name="driverName"
                            maxLength="100"
                            value={form.driverName}
                            onChange={handleChange}
                            placeholder="Enter driver name"
                        />

                        {errors.driverName && (
                            <small className="mobile-deliveries-field-error">
                                {errors.driverName}
                            </small>
                        )}
                    </div>
                </section>

                {isEdit && (
                    <section className="mobile-deliveries-form-section">
                        <h3>Delivery Status</h3>

                        <div className="mobile-deliveries-field">
                            <label htmlFor="delivery-status-trigger">
                                Status <span>*</span>
                            </label>

                            <button
                                id="delivery-status-trigger"
                                type="button"
                                className="mobile-deliveries-status-trigger"
                                onClick={() => setStatusPickerOpen(true)}
                                aria-haspopup="dialog"
                                aria-expanded={statusPickerOpen}
                            >
                                <span>
                                    {formatDeliveryStatus(form.deliveryStatus)}
                                </span>

                                <span
                                    className="mobile-deliveries-status-trigger-arrow"
                                    aria-hidden="true"
                                >
                                    ▼
                                </span>
                            </button>

                            {errors.deliveryStatus && (
                                <small className="mobile-deliveries-field-error">
                                    {errors.deliveryStatus}
                                </small>
                            )}
                        </div>
                    </section>
                )}

                <section className="mobile-deliveries-form-section">
                    <h3>Additional Information</h3>

                    <div className="mobile-deliveries-field">
                        <label htmlFor="delivery-remarks">Remarks</label>

                        <textarea
                            id="delivery-remarks"
                            name="remarks"
                            rows="3"
                            value={form.remarks}
                            onChange={handleChange}
                            placeholder="Enter any additional remarks"
                        />
                    </div>
                </section>

                <div className="mobile-deliveries-form-actions">
                    <button
                        type="button"
                        className="mobile-deliveries-secondary-btn"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="mobile-deliveries-primary-btn"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Delivery"
                                : "Save Delivery"}
                    </button>
                </div>

                {isEdit && statusPickerOpen && (
                    <div className="mobile-deliveries-status-picker-overlay">
                        <button
                            type="button"
                            className="mobile-deliveries-status-picker-backdrop"
                            aria-label="Close status picker"
                            onClick={() => setStatusPickerOpen(false)}
                        />

                        <div
                            className="mobile-deliveries-status-picker"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="mobile-deliveries-status-picker-title"
                        >
                            <div className="mobile-deliveries-status-picker-header">
                                <h3 id="mobile-deliveries-status-picker-title">
                                    Select Delivery Status
                                </h3>

                                <button
                                    type="button"
                                    onClick={() => setStatusPickerOpen(false)}
                                    aria-label="Close status picker"
                                >
                                    ×
                                </button>
                            </div>

                            <div className="mobile-deliveries-status-picker-options">
                                {DELIVERY_STATUSES.map((status) => (
                                    <button
                                        key={status}
                                        type="button"
                                        className={
                                            form.deliveryStatus === status
                                                ? "active"
                                                : ""
                                        }
                                        onClick={() => handleStatusSelect(status)}
                                    >
                                        <span>
                                            {formatDeliveryStatus(status)}
                                        </span>

                                        {form.deliveryStatus === status && (
                                            <span
                                                className="mobile-deliveries-status-picker-check"
                                                aria-label="Selected"
                                            >
                                                ✓
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
}

export default DeliveryForm;
