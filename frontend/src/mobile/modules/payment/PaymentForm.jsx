
import { useEffect, useState } from "react";
import {
    apiGet,
    apiPost,
    apiPut,
} from "../../../services/api";

const PAYMENT_MODES = [
    "CASH",
    "UPI",
    "BANK_TRANSFER",
    "CHEQUE",
];

const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const initialFormData = {
    customerId: "",
    orderId: "",
    paymentDate: getToday(),
    totalAmountReceived: "",
    paymentMode: "CASH",
    referenceNumber: "",
    receivedBy: "",
    remarks: "",
};

const getResponseData = (response) =>
    response?.data?.data ?? response?.data ?? response;

const PaymentForm = ({
    mode = "add",
    payment,
    onBack,
    onSuccess,
}) => {
    const isEdit = mode === "edit";

    const [formData, setFormData] = useState(initialFormData);
    const [orderSummary, setOrderSummary] = useState(null);
    const [loading, setLoading] = useState(isEdit);
    const [orderLoading, setOrderLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [orderError, setOrderError] = useState("");

    useEffect(() => {
        if (!isEdit || !payment?.paymentId) {
            setFormData({
                ...initialFormData,
                paymentDate: getToday(),
            });
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadPayment = async () => {
            try {
                setLoading(true);
                setFormError("");

                const response = await apiGet(
                    `/api/payments/${payment.paymentId}`
                );

                const data = getResponseData(response);

                if (cancelled) return;

                setFormData({
                    customerId: data.customerId ?? "",
                    orderId: "",
                    paymentDate: data.paymentDate ?? getToday(),
                    totalAmountReceived:
                        data.totalAmountReceived ?? "",
                    paymentMode: data.paymentMode ?? "CASH",
                    referenceNumber: data.referenceNumber ?? "",
                    receivedBy: data.receivedBy ?? "",
                    remarks: data.remarks ?? "",
                });
            } catch (err) {
                if (!cancelled) {
                    setFormError(
                        err?.response?.data?.message ||
                        err?.message ||
                        "Failed to load payment details."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadPayment();

        return () => {
            cancelled = true;
        };
    }, [isEdit, payment?.paymentId]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFormError("");
    };

    const handleOrderLookup = async () => {
        const orderId = Number(formData.orderId);

        setOrderSummary(null);
        setOrderError("");

        if (!formData.orderId || !Number.isInteger(orderId) || orderId <= 0) {
            return;
        }

        try {
            setOrderLoading(true);

            const response = await apiGet(`/api/orders/${orderId}`);
            const orderData = getResponseData(response);

            setOrderSummary(orderData);

            if (
                formData.customerId &&
                Number(orderData.customerId) !==
                    Number(formData.customerId)
            ) {
                setOrderError(
                    "This order does not belong to the selected customer."
                );
            }
        } catch (err) {
            setOrderError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to retrieve order details."
            );
        } finally {
            setOrderLoading(false);
        }
    };

    const validateForm = () => {
        const customerId = Number(formData.customerId);
        const amount = Number(formData.totalAmountReceived);
        const orderId = formData.orderId.trim();

        if (!Number.isInteger(customerId) || customerId <= 0) {
            return "Please enter a valid Customer ID.";
        }

        if (!formData.paymentDate) {
            return "Please select the payment date.";
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            return "Payment amount must be greater than zero.";
        }

        if (!PAYMENT_MODES.includes(formData.paymentMode)) {
            return "Please select a valid payment mode.";
        }

        if (!formData.receivedBy.trim()) {
            return "Please enter the name of the receiver.";
        }

        if (formData.receivedBy.trim().length > 100) {
            return "Received By cannot exceed 100 characters.";
        }

        if (formData.referenceNumber.trim().length > 100) {
            return "Reference Number cannot exceed 100 characters.";
        }

        if (orderId) {
            const parsedOrderId = Number(orderId);

            if (
                !Number.isInteger(parsedOrderId) ||
                parsedOrderId <= 0
            ) {
                return "Please enter a valid Order ID.";
            }

            if (!orderSummary) {
                return "Please verify the Order ID before submitting.";
            }

            if (orderError) {
                return orderError;
            }

            const balance = Number(orderSummary.balance ?? 0);

            if (amount > balance) {
                return `Payment cannot exceed the outstanding balance of ₹${balance.toLocaleString("en-IN")}.`;
            }
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setFormError("");

        if (isEdit && !payment?.paymentId) {
            setFormError("Payment ID is missing.");
            return;
        }

        const validationError = validateForm();

        if (validationError) {
            setFormError(validationError);
            return;
        }

        const payload = {
            customerId: Number(formData.customerId),
            paymentDate: formData.paymentDate,
            totalAmountReceived: Number(
                formData.totalAmountReceived
            ),
            paymentMode: formData.paymentMode,
            referenceNumber:
                formData.referenceNumber.trim() || null,
            receivedBy: formData.receivedBy.trim(),
            remarks: formData.remarks.trim() || null,
        };

        // Order allocation is supported only during payment creation.
        if (!isEdit && formData.orderId.trim()) {
            payload.orderId = Number(formData.orderId);
        }

        try {
            setSaving(true);

            if (isEdit) {
                await apiPut(
                    `/api/payments/${payment.paymentId}`,
                    payload
                );

                onSuccess?.("Payment updated successfully.");
            } else {
                await apiPost("/api/payments", payload);

                onSuccess?.(
                    payload.orderId
                        ? "Payment received and allocated successfully."
                        : "Payment received successfully."
                );
            }
        } catch (err) {
            setFormError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to save payment."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-payment-loading">
                Loading payment details...
            </div>
        );
    }

    return (
        <div className="mobile-payment-form">
            <div className="mobile-payment-form-header">
                <button
                    type="button"
                    onClick={onBack}
                    className="mobile-payment-back-btn"
                >
                    ← Back
                </button>

                <h2>{isEdit ? "Edit Payment" : "Add Payment"}</h2>
            </div>

            {formError && (
                <div className="mobile-payment-error" role="alert">
                    {formError}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="mobile-payment-form-grid">
                    <div className="mobile-payment-field">
                        <label htmlFor="payment-customer-id">
                            Customer ID *
                        </label>

                        <input
                            id="payment-customer-id"
                            type="number"
                            name="customerId"
                            min="1"
                            value={formData.customerId}
                            onChange={handleChange}
                            required
                            disabled={isEdit}
                        />
                    </div>

                    {!isEdit && (
                        <div className="mobile-payment-field">
                            <label htmlFor="payment-order-id">
                                Order ID (Optional)
                            </label>

                            <input
                                id="payment-order-id"
                                type="number"
                                name="orderId"
                                min="1"
                                value={formData.orderId}
                                onChange={(event) => {
                                    handleChange(event);
                                    setOrderSummary(null);
                                    setOrderError("");
                                }}
                                onBlur={handleOrderLookup}
                                placeholder="Enter Order ID to allocate"
                            />

                            {orderLoading && (
                                <small>Checking order...</small>
                            )}

                            {orderError && (
                                <small className="mobile-payment-field-error">
                                    {orderError}
                                </small>
                            )}
                        </div>
                    )}

                    <div className="mobile-payment-field">
                        <label htmlFor="payment-date">
                            Payment Date *
                        </label>

                        <input
                            id="payment-date"
                            type="date"
                            name="paymentDate"
                            value={formData.paymentDate}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="mobile-payment-field">
                        <label htmlFor="payment-amount">
                            Amount Received (₹) *
                        </label>

                        <input
                            id="payment-amount"
                            type="number"
                            name="totalAmountReceived"
                            min="0.01"
                            step="0.01"
                            value={formData.totalAmountReceived}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="mobile-payment-field">
                        <label htmlFor="payment-mode">
                            Payment Mode *
                        </label>

                        <select
                            id="payment-mode"
                            name="paymentMode"
                            value={formData.paymentMode}
                            onChange={handleChange}
                            required
                        >
                            {PAYMENT_MODES.map((paymentMode) => (
                                <option
                                    key={paymentMode}
                                    value={paymentMode}
                                >
                                    {paymentMode.replace("_", " ")}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="mobile-payment-field">
                        <label htmlFor="payment-reference">
                            Reference Number
                        </label>

                        <input
                            id="payment-reference"
                            type="text"
                            name="referenceNumber"
                            maxLength="100"
                            value={formData.referenceNumber}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="mobile-payment-field">
                        <label htmlFor="payment-received-by">
                            Received By *
                        </label>

                        <input
                            id="payment-received-by"
                            type="text"
                            name="receivedBy"
                            maxLength="100"
                            value={formData.receivedBy}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="mobile-payment-field mobile-payment-field-full">
                        <label htmlFor="payment-remarks">
                            Remarks
                        </label>

                        <textarea
                            id="payment-remarks"
                            name="remarks"
                            rows="3"
                            value={formData.remarks}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                {orderSummary && !orderError && (
                    <div className="mobile-payment-order-summary">
                        <strong>Order Summary</strong>

                        <div>
                            Outstanding Balance:{" "}
                            <strong>
                                ₹{Number(
                                    orderSummary.balance || 0
                                ).toLocaleString("en-IN")}
                            </strong>
                        </div>
                    </div>
                )}

                <div className="mobile-payment-form-actions">
                    <button
                        type="button"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={saving || orderLoading}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Payment"
                                : "Save Payment"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default PaymentForm;
