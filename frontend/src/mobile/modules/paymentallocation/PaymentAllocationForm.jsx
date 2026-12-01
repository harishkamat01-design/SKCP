
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

function PaymentAllocationForm({
    mode = "add",
    allocation = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [payments, setPayments] = useState([]);
    const [allocations, setAllocations] = useState([]);
    const [orders, setOrders] = useState([]);

    const [paymentId, setPaymentId] = useState(
        allocation?.paymentId ? String(allocation.paymentId) : ""
    );
    const [orderId, setOrderId] = useState(
        allocation?.orderId ? String(allocation.orderId) : ""
    );
    const [allocatedAmount, setAllocatedAmount] = useState(
        allocation?.allocatedAmount ?? ""
    );
    const [allocationDate, setAllocationDate] = useState(
        allocation?.allocationDate
            ? String(allocation.allocationDate).slice(0, 10)
            : new Date().toLocaleDateString("en-CA")
    );
    const [remarks, setRemarks] = useState(allocation?.remarks || "");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const allocationId = allocation?.paymentAllocationId;

    const unwrapData = (response) =>
        response?.data?.data ?? response?.data ?? response;

    const unwrapArray = (response) => {
        const candidates = [
            response?.data?.data,
            response?.data,
            response?.data?.content,
            response?.content,
            response,
        ];

        return candidates.find(Array.isArray) || [];
    };

    const getErrorMessage = (err, fallback) =>
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        fallback;

    const formatAmount = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    useEffect(() => {
        let cancelled = false;

        const loadFormData = async () => {
            try {
                setLoading(true);
                setError("");

                const [paymentResponse, allocationResponse, orderResponse] =
                    await Promise.all([
                        apiGet("/api/payments"),
                        apiGet("/api/payment-allocations"),
                        apiGet("/api/orders"),
                    ]);

                if (cancelled) return;

                const paymentList = unwrapArray(paymentResponse);
                const allocationList = unwrapArray(allocationResponse);
                const orderList = unwrapArray(orderResponse);

                setPayments(paymentList);
                setAllocations(allocationList);

                // Load order details using the same API pattern
                // used by the existing mobile Orders list.
                const detailedOrders = await Promise.all(
                    orderList.map(async (order) => {
                        if (!order?.orderId) return order;

                        try {
                            const detailResponse = await apiGet(
                                `/api/orders/${order.orderId}`
                            );

                            const details = unwrapData(detailResponse);

                            return {
                                ...order,
                                ...(details || {}),
                            };
                        } catch {
                            // Keep the list data if order details fail.
                            return order;
                        }
                    })
                );

                if (cancelled) return;

                setOrders(detailedOrders);
            } catch (err) {
                if (!cancelled) {
                    setError(
                        getErrorMessage(
                            err,
                            "Unable to load payment allocation data."
                        )
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadFormData();

        return () => {
            cancelled = true;
        };
    }, []);

    // Calculate available payment balances.
    // During editing, exclude the allocation currently being edited.
    const paymentOptions = useMemo(() => {
        return payments
            .filter(
                (payment) =>
                    !payment.recordStatus ||
                    payment.recordStatus === "ACTIVE"
            )
            .map((payment) => {
                const alreadyAllocated = allocations
                    .filter(
                        (item) =>
                            Number(item.paymentId) ===
                                Number(payment.paymentId) &&
                            item.recordStatus === "ACTIVE" &&
                            Number(item.paymentAllocationId) !==
                                Number(allocationId)
                    )
                    .reduce(
                        (total, item) =>
                            total + Number(item.allocatedAmount || 0),
                        0
                    );

                const totalReceived = Number(
                    payment.totalAmountReceived || 0
                );

                return {
                    ...payment,
                    availableAmount: Math.max(
                        0,
                        totalReceived - alreadyAllocated
                    ),
                };
            })
            .filter((payment) => payment.availableAmount > 0);
    }, [payments, allocations, allocationId]);

    const selectedPayment = paymentOptions.find(
        (payment) => Number(payment.paymentId) === Number(paymentId)
    );

    // Only show active orders belonging to the selected payment's customer.
    const orderOptions = useMemo(() => {
        if (!selectedPayment) return [];

        return orders
            .filter((order) => {
                const isActive =
                    !order.recordStatus ||
                    order.recordStatus === "ACTIVE";

                const sameCustomer =
                    String(order.customerId) ===
                    String(selectedPayment.customerId);

                const notCancelled =
                    String(order.orderStatus || "").toUpperCase() !==
                    "CANCELLED";

                return isActive && sameCustomer && notCancelled;
            })
            .map((order) => {
                let availableAmount = Number(order.balance || 0);

                // The existing allocation is already included in the
                // order's balance calculation. Add it back when editing
                // the same order so it can be reallocated.
                if (
                    isEdit &&
                    Number(order.orderId) === Number(allocation?.orderId)
                ) {
                    availableAmount += Number(
                        allocation?.allocatedAmount || 0
                    );
                }

                return {
                    ...order,
                    availableAmount: Math.max(0, availableAmount),
                };
            })
            .filter((order) => order.availableAmount > 0);
    }, [
        orders,
        selectedPayment,
        isEdit,
        allocation,
    ]);

    const selectedOrder = orderOptions.find(
        (order) => Number(order.orderId) === Number(orderId)
    );

    const amount = Number(allocatedAmount || 0);

    const amountError = useMemo(() => {
        if (allocatedAmount === "") return "";

        if (!Number.isFinite(amount) || amount <= 0) {
            return "Allocated amount must be greater than zero.";
        }

        if (
            selectedPayment &&
            amount > selectedPayment.availableAmount
        ) {
            return "Amount exceeds the available payment balance.";
        }

        if (
            selectedOrder &&
            amount > selectedOrder.availableAmount
        ) {
            return "Amount exceeds the order's outstanding balance.";
        }

        return "";
    }, [
        allocatedAmount,
        amount,
        selectedPayment,
        selectedOrder,
    ]);

    const handlePaymentChange = (value) => {
        setPaymentId(value);
        setOrderId("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        if (!paymentId) {
            setError("Please select a payment.");
            return;
        }

        if (!orderId) {
            setError("Please select an order.");
            return;
        }

        if (!allocationDate) {
            setError("Please select an allocation date.");
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            setError("Allocated amount must be greater than zero.");
            return;
        }

        if (!selectedPayment || !selectedOrder) {
            setError("Please select a valid payment and order.");
            return;
        }

        if (amountError) {
            setError(amountError);
            return;
        }

        const payload = {
            paymentId: Number(paymentId),
            orderId: Number(orderId),
            allocatedAmount: amount,
            allocationDate,
            remarks: remarks.trim(),
        };

        try {
            setSaving(true);

            if (isEdit) {
                await apiPut(
                    `/api/payment-allocations/${allocationId}`,
                    payload
                );
            } else {
                await apiPost("/api/payment-allocations", payload);
            }

            onSuccess?.(
                isEdit
                    ? "Payment allocation updated successfully."
                    : "Payment allocated successfully."
            );
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    "Unable to save payment allocation."
                )
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-allocation-message">
                Loading payment and order information...
            </div>
        );
    }

    return (
        <section className="mobile-payment-allocation-form-page">
            <div className="mobile-allocation-form-header">
                <div>
                    <h2>
                        {isEdit
                            ? "Edit Payment Allocation"
                            : "Add Payment Allocation"}
                    </h2>
                    <p>
                        Allocate a customer payment against an order.
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-allocation-back"
                    onClick={onBack}
                    disabled={saving}
                >
                    Back
                </button>
            </div>

            {error && (
                <div className="mobile-allocation-error" role="alert">
                    {error}
                </div>
            )}

            <form
                className="mobile-allocation-form"
                onSubmit={handleSubmit}
            >
                <div className="mobile-allocation-form-section">
                    <h3>Payment Information</h3>

                    <div className="mobile-allocation-field">
                        <label htmlFor="allocation-payment">
                            Select Payment *
                        </label>

                        <select
                            id="allocation-payment"
                            value={paymentId}
                            onChange={(event) =>
                                handlePaymentChange(event.target.value)
                            }
                            required
                            disabled={saving}
                        >
                            <option value="">Select Payment</option>

                            {paymentOptions.map((payment) => (
                                <option
                                    key={payment.paymentId}
                                    value={payment.paymentId}
                                >
                                    Payment #{payment.paymentId} -{" "}
                                    {payment.customerName || "Customer"} -{" "}
                                    Available{" "}
                                    {formatAmount(payment.availableAmount)}
                                </option>
                            ))}
                        </select>

                        {paymentOptions.length === 0 && (
                            <small>
                                No payments with an available balance found.
                            </small>
                        )}
                    </div>

                    {selectedPayment && (
                        <div className="mobile-allocation-info-card">
                            <div>
                                <span>Customer</span>
                                <strong>
                                    {selectedPayment.customerName || "—"}
                                </strong>
                            </div>

                            <div>
                                <span>Payment Amount</span>
                                <strong>
                                    {formatAmount(
                                        selectedPayment.totalAmountReceived
                                    )}
                                </strong>
                            </div>

                            <div>
                                <span>Available to Allocate</span>
                                <strong>
                                    {formatAmount(
                                        selectedPayment.availableAmount
                                    )}
                                </strong>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mobile-allocation-form-section">
                    <h3>Order Information</h3>

                    <div className="mobile-allocation-field">
                        <label htmlFor="allocation-order">
                            Select Order *
                        </label>

                        <select
                            id="allocation-order"
                            value={orderId}
                            onChange={(event) =>
                                setOrderId(event.target.value)
                            }
                            required
                            disabled={!selectedPayment || saving}
                        >
                            <option value="">Select Order</option>

                            {orderOptions.map((order) => (
                                <option
                                    key={order.orderId}
                                    value={order.orderId}
                                >
                                    Order #{order.orderId} - Outstanding{" "}
                                    {formatAmount(order.availableAmount)}
                                </option>
                            ))}
                        </select>

                        {selectedPayment && orderOptions.length === 0 && (
                            <small>
                                No active orders with an outstanding balance
                                were found for this customer.
                            </small>
                        )}
                    </div>

                    {selectedOrder && (
                        <div className="mobile-allocation-info-card">
                            <div>
                                <span>Order ID</span>
                                <strong>{selectedOrder.orderId}</strong>
                            </div>

                            <div>
                                <span>Order Total</span>
                                <strong>
                                    {formatAmount(selectedOrder.totalAmount)}
                                </strong>
                            </div>

                            <div>
                                <span>Outstanding Balance</span>
                                <strong>
                                    {formatAmount(
                                        selectedOrder.availableAmount
                                    )}
                                </strong>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mobile-allocation-form-section">
                    <h3>Allocation Details</h3>

                    <div className="mobile-allocation-field">
                        <label htmlFor="allocation-amount">
                            Allocated Amount (₹) *
                        </label>

                        <input
                            id="allocation-amount"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={allocatedAmount}
                            onChange={(event) =>
                                setAllocatedAmount(event.target.value)
                            }
                            placeholder="Enter allocation amount"
                            required
                            disabled={saving}
                        />

                        {amountError && (
                            <small className="mobile-allocation-field-error">
                                {amountError}
                            </small>
                        )}
                    </div>

                    <div className="mobile-allocation-field">
                        <label htmlFor="allocation-date">
                            Allocation Date *
                        </label>

                        <input
                            id="allocation-date"
                            type="date"
                            value={allocationDate}
                            onChange={(event) =>
                                setAllocationDate(event.target.value)
                            }
                            required
                            disabled={saving}
                        />
                    </div>

                    <div className="mobile-allocation-field">
                        <label htmlFor="allocation-remarks">
                            Remarks
                        </label>

                        <textarea
                            id="allocation-remarks"
                            value={remarks}
                            onChange={(event) =>
                                setRemarks(event.target.value)
                            }
                            rows="3"
                            placeholder="Enter remarks (optional)"
                            disabled={saving}
                        />
                    </div>
                </div>

                <div className="mobile-allocation-form-actions">
                    <button
                        type="button"
                        className="mobile-allocation-cancel"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="mobile-allocation-save"
                        disabled={
                            saving ||
                            !paymentId ||
                            !orderId ||
                            !allocatedAmount ||
                            Boolean(amountError)
                        }
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Allocation"
                                : "Save Allocation"}
                    </button>
                </div>
            </form>
        </section>
    );
}

export default PaymentAllocationForm;
