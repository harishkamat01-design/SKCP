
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

function formatDateTime(dateTimeValue) {
    if (!dateTimeValue) return "-";

    const date = new Date(dateTimeValue);

    if (Number.isNaN(date.getTime())) return dateTimeValue;

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    });
}

const CuringStockDetails = ({
    curingStock,
    onBack,
    onEdit,
}) => {
    if (!curingStock) {
        return (
            <section className="mobile-curing-stock-details">
                <p>Curing stock details are not available.</p>

                <button type="button" onClick={onBack}>
                    Back to List
                </button>
            </section>
        );
    }

    const expectedReadyDate =
        curingStock.expectedReadyDate ||
        addDaysToDate(curingStock.productionDate, 3);

    const productName =
        curingStock.productName ||
        `Product ${curingStock.productId}`;

    const details = [
        {
            label: "Curing Stock ID",
            value: curingStock.curingStockId,
        },
        {
            label: "Production ID",
            value: curingStock.productionId,
        },
        {
            label: "Product ID",
            value: curingStock.productId,
        },
        {
            label: "Product",
            value: productName,
        },
        {
            label: "Size",
            value: curingStock.size || "-",
        },
        {
            label: "Quantity",
            value: curingStock.quantity ?? "-",
        },
        {
            label: "Production Date",
            value: formatLongDate(curingStock.productionDate),
        },
        {
            label: "Expected Ready Date",
            value: formatLongDate(expectedReadyDate),
        },
        {
            label: "Status",
            value: curingStock.status || "-",
            isStatus: true,
        },
        {
            label: "Created At",
            value: formatDateTime(curingStock.createdAt),
        },
        {
            label: "Updated At",
            value: formatDateTime(curingStock.updatedAt),
        },
    ];

    return (
        <section className="mobile-curing-stock-details">
            <div className="mobile-curing-stock-details-header">

                <div>
                    <h2>Curing Stock Details</h2>
                    <p>View curing stock information.</p>
                </div>

                <button
                    type="button"
                    className="mobile-curing-stock-back"
                    onClick={onBack}
                >
                    ← Back
                </button>

            </div>

            <div className="mobile-curing-stock-details-card">
                <div className="mobile-curing-stock-details-grid">
                    {details.map((item) => (
                        <div
                            className="mobile-curing-stock-detail-item"
                            key={item.label}
                        >
                            <span className="mobile-curing-stock-detail-label">
                                {item.label}
                            </span>

                            {item.isStatus ? (
                                <span
                                    className={`mobile-curing-stock-status mobile-curing-stock-status-${String(
                                        item.value
                                    ).toLowerCase()}`}
                                >
                                    {item.value}
                                </span>
                            ) : (
                                <strong className="mobile-curing-stock-detail-value">
                                    {item.value}
                                </strong>
                            )}
                        </div>
                    ))}

                    <div className="mobile-curing-stock-detail-item mobile-curing-stock-detail-full">
                        <span className="mobile-curing-stock-detail-label">
                            Remarks
                        </span>

                        <strong className="mobile-curing-stock-detail-value">
                            {curingStock.remarks || "-"}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="mobile-curing-stock-details-actions">
                <button
                    type="button"
                    onClick={onBack}
                >
                    Back
                </button>

                <button
                    type="button"
                    onClick={() => onEdit?.(curingStock)}
                >
                    Edit Curing Stock
                </button>
            </div>
        </section>
    );
};

export default CuringStockDetails;
