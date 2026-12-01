function PaymentAllocationDetails({ allocation, onClose }) {
    if (!allocation) return null;

    const formatAmount = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    const formatDate = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return date;
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const formatDateTime = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return date;
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const details = [
        ["Allocation ID", allocation.paymentAllocationId],
        ["Payment ID", allocation.paymentId],
        ["Order ID", allocation.orderId],
        ["Customer ID", allocation.customerId],
        ["Customer Name", allocation.customerName],
        ["Allocated Amount", formatAmount(allocation.allocatedAmount)],
        ["Allocation Date", formatDate(allocation.allocationDate)],
        ["Allocation Status", allocation.allocationStatus],
        ["Record Status", allocation.recordStatus],
        ["Created At", formatDateTime(allocation.createdAt)],
        ["Updated At", formatDateTime(allocation.updatedAt)],
    ];

    return (
        <section className="mobile-allocation-details-page">

            {/* Page Header */}
            <div className="mobile-allocation-details-page-header">
                <div className="mobile-allocation-details-heading">
                    <h2>Payment Allocation Details</h2>

                    <p>
                        Allocation #{allocation.paymentAllocationId}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-allocation-details-back"
                    onClick={onClose}
                >
                    <span aria-hidden="true">←</span>
                    Back
                </button>
            </div>

            {/* Allocation Information Card */}
            <section className="mobile-allocation-information-card">

                <div className="mobile-allocation-information-header">
                    <h3>Allocation Information</h3>
                </div>

                <div className="mobile-allocation-information-grid">
                    {details.map(([label, value]) => (
                        <div
                            className="mobile-allocation-information-item"
                            key={label}
                        >
                            <span>{label}</span>

                            <strong>
                                {value !== null &&
                                value !== undefined &&
                                value !== ""
                                    ? value
                                    : "—"}
                            </strong>
                        </div>
                    ))}
                </div>

                {allocation.remarks && (
                    <div className="mobile-allocation-information-remarks">
                        <span>Remarks</span>
                        <p>{allocation.remarks}</p>
                    </div>
                )}
            </section>
        </section>
    );
}

export default PaymentAllocationDetails;