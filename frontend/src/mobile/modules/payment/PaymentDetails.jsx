
import { useEffect, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getResponseData = (response) =>
    response?.data?.data ?? response?.data ?? response;

const getActiveAllocations = (allocations = []) =>
    allocations.filter(
        (allocation) => allocation.recordStatus === "ACTIVE"
    );

const PaymentDetails = ({ payment, onBack, onEdit, onNotify }) => {
    const [paymentDetails, setPaymentDetails] = useState(payment);
    const [allocations, setAllocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadDetails = async () => {
            if (!payment?.paymentId) {
                setError("Payment details are unavailable.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const [paymentResponse, allocationResponse] =
                    await Promise.all([
                        apiGet(`/api/payments/${payment.paymentId}`),
                        apiGet("/api/payment-allocations"),
                    ]);

                if (!isMounted) return;

                const paymentData = getResponseData(paymentResponse);
                const allocationData = getResponseData(allocationResponse);

                setPaymentDetails(paymentData);

                const allAllocations = Array.isArray(allocationData)
                    ? allocationData
                    : [];

                const activeAllocations = getActiveAllocations(
                    allAllocations
                ).filter(
                    (allocation) =>
                        Number(allocation.paymentId) ===
                        Number(payment.paymentId)
                );

                setAllocations(activeAllocations);
            } catch (err) {
                if (!isMounted) return;

                setError(
                    err?.response?.data?.message ||
                    err?.message ||
                    "Failed to load payment details."
                );
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadDetails();

        return () => {
            isMounted = false;
        };
    }, [payment?.paymentId]);

    const totalAmount = Number(
        paymentDetails?.totalAmountReceived || 0
    );

    const allocatedAmount = allocations.reduce(
        (total, allocation) =>
            total + Number(allocation.allocatedAmount || 0),
        0
    );

    const unallocatedAmount = Math.max(
        0,
        totalAmount - allocatedAmount
    );

    const hasActiveAllocations = allocations.length > 0;
    const canModify = !hasActiveAllocations;

    const handleDelete = async () => {
        if (!canModify || deleting) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this payment?"
        );

        if (!confirmed) return;

        try {
            setDeleting(true);

            await apiDelete(
                `/api/payments/${paymentDetails.paymentId}`
            );

            onNotify?.("Payment deleted successfully.");
            onBack?.();
        } catch (err) {
            onNotify?.(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to delete payment."
            );
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-payment-loading">
                Loading payment details...
            </div>
        );
    }

    if (error) {
        return (
            <div className="mobile-payment-details">
                <div className="mobile-payment-form-header">
                    <button
                        type="button"
                        className="mobile-payment-back-btn"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                    <h2>Payment Details</h2>
                </div>

                <div className="mobile-payment-error" role="alert">
                    {error}
                </div>
            </div>
        );
    }

    if (!paymentDetails) {
        return (
            <div className="mobile-payment-empty">
                Payment not found.
                <button type="button" onClick={onBack}>
                    Back to Payments
                </button>
            </div>
        );
    }

    return (
        <div className="mobile-payment-details">
            <div className="mobile-payment-form-header">
                <button
                    type="button"
                    className="mobile-payment-back-btn"
                    onClick={onBack}
                >
                    ← Back
                </button>

                <h2>Payment Details</h2>
            </div>

            <section className="mobile-payment-detail-card">
                <div className="mobile-payment-detail-heading">
                    <div>
                        <span className="mobile-payment-label">
                            Payment ID
                        </span>
                        <h3>#{paymentDetails.paymentId}</h3>
                    </div>

                    <span className="mobile-payment-status">
                        {paymentDetails.paymentStatus ||
                            paymentDetails.status ||
                            (unallocatedAmount <= 0
                                ? "ALLOCATED"
                                : allocatedAmount > 0
                                    ? "PARTIALLY ALLOCATED"
                                    : "UNALLOCATED")}
                    </span>
                </div>

                <div className="mobile-payment-detail-amount">
                    {formatCurrency(totalAmount)}
                    <span>Total Received</span>
                </div>

                <div className="mobile-payment-detail-grid">
                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Customer ID
                        </span>
                        <strong>{paymentDetails.customerId || "—"}</strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Payment Date
                        </span>
                        <strong>
                            {formatDate(paymentDetails.paymentDate)}
                        </strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Payment Mode
                        </span>
                        <strong>
                            {paymentDetails.paymentMode || "—"}
                        </strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Reference Number
                        </span>
                        <strong>
                            {paymentDetails.referenceNumber || "—"}
                        </strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Received By
                        </span>
                        <strong>
                            {paymentDetails.receivedBy || "—"}
                        </strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Order ID
                        </span>
                        <strong>
                            {paymentDetails.orderId || "—"}
                        </strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Allocated Amount
                        </span>
                        <strong>{formatCurrency(allocatedAmount)}</strong>
                    </div>

                    <div className="mobile-payment-info">
                        <span className="mobile-payment-label">
                            Unallocated Amount
                        </span>
                        <strong>
                            {formatCurrency(unallocatedAmount)}
                        </strong>
                    </div>
                </div>

                {paymentDetails.remarks && (
                    <div className="mobile-payment-detail-remarks">
                        <span className="mobile-payment-label">
                            Remarks
                        </span>
                        <p>{paymentDetails.remarks}</p>
                    </div>
                )}
            </section>

            <section className="mobile-payment-allocation-section">
                <h3>Payment Allocations</h3>

                {allocations.length === 0 ? (
                    <div className="mobile-payment-empty">
                        No active allocations for this payment.
                    </div>
                ) : (
                    <div className="mobile-payment-allocation-list">
                        {allocations.map((allocation) => (
                            <div
                                className="mobile-payment-allocation-card"
                                key={allocation.paymentAllocationId}
                            >
                                <div className="mobile-payment-info">
                                    <span className="mobile-payment-label">
                                        Order ID
                                    </span>
                                    <strong>
                                        {allocation.orderId || "—"}
                                    </strong>
                                </div>

                                <div className="mobile-payment-info">
                                    <span className="mobile-payment-label">
                                        Allocated Amount
                                    </span>
                                    <strong>
                                        {formatCurrency(
                                            allocation.allocatedAmount
                                        )}
                                    </strong>
                                </div>

                                <div className="mobile-payment-info">
                                    <span className="mobile-payment-label">
                                        Allocation Date
                                    </span>
                                    <strong>
                                        {formatDate(
                                            allocation.allocationDate
                                        )}
                                    </strong>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <div className="mobile-payment-actions mobile-payment-detail-actions">
                {canModify && (
                    <>
                        <button
                            type="button"
                            onClick={() => onEdit?.(paymentDetails)}
                        >
                            Edit Payment
                        </button>

                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? "Deleting..." : "Delete Payment"}
                        </button>
                    </>
                )}

                {!canModify && (
                    <p className="mobile-payment-readonly-note">
                        This payment has active allocations. Direct editing
                        and deletion are disabled. Use the controlled
                        allocation correction process if a correction is
                        required.
                    </p>
                )}
            </div>
        </div>
    );
};

export default PaymentDetails;
