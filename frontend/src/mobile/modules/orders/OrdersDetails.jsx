
import { useCallback, useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { apiGet } from "../../../services/api";

const unwrapObject = (response) =>
    response?.data?.data ??
    response?.data ??
    response ??
    {};

const unwrapArray = (response) => {
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response)) return response;
    return [];
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to load Order details.";

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatStatus = (value) =>
    String(value || "—").replaceAll("_", " ");

const getItems = (data) => {
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.orderItems)) return data.orderItems;
    return [];
};

const getCustomerName = (data) =>
    data?.customerName ||
    data?.customer?.customerName ||
    data?.customer?.name ||
    "Customer information unavailable";

const getItemName = (item, products) => {
    if (item.productName) return item.productName;
    if (item.product?.productName) return item.product.productName;
    if (item.product?.name) return item.product.name;

    const product = products.find(
        (entry) =>
            String(entry.productId) === String(item.productId)
    );

    return (
        product?.productName ||
        product?.name ||
        `Product #${item.productId ?? "—"}`
    );
};

const getItemAmount = (item) =>
    Number(item.orderedQuantity || 0) *
    Number(item.unitSellingPrice || 0);

const getOrderTotal = (data, items) => {
    const value =
        data?.totalAmount ??
        data?.orderTotal ??
        data?.grandTotal ??
        data?.total;

    if (value !== undefined && value !== null) {
        return Number(value) || 0;
    }

    return items.reduce(
        (total, item) => total + getItemAmount(item),
        0
    );
};

const getPaidAmount = (data) =>
    Number(
        data?.paidAmount ??
        data?.totalPaid ??
        data?.amountPaid ??
        0
    ) || 0;

const getBalance = (data, total, paid) => {
    const value =
        data?.balance ??
        data?.balanceAmount ??
        data?.pendingAmount;

    if (value !== undefined && value !== null) {
        return Number(value) || 0;
    }

    return Math.max(total - paid, 0);
};

const loadLogo = () =>
    new Promise((resolve) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = "/assets/skcp-logo.png";
    });

const OrdersDetails = ({
    order,
    onBack,
    onEdit,
    onNotify,
}) => {
    const [details, setDetails] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);

    const orderId = order?.orderId;

    const loadDetails = useCallback(async () => {
        if (!orderId) {
            setError("Order ID is not available.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const [orderResponse, itemResponse, productResponse] =
                await Promise.all([
                    apiGet(`/api/orders/${orderId}`),
                    apiGet("/api/order-items"),
                    apiGet("/api/products"),
                ]);

            const orderData = unwrapObject(orderResponse);
            const allItems = unwrapArray(itemResponse);
            const productList = unwrapArray(productResponse);

            const embeddedItems = getItems(orderData);

            const orderItems =
                embeddedItems.length > 0
                    ? embeddedItems
                    : allItems.filter(
                          (item) =>
                              String(item.orderId) === String(orderId)
                      );

            setProducts(productList);

            setDetails({
                ...order,
                ...orderData,
                items: orderItems,
            });
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [orderId, order]);

    useEffect(() => {
        let active = true;

        const load = async () => {
            if (!orderId) {
                setError("Order ID is not available.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const [orderResponse, itemResponse, productResponse] =
                    await Promise.all([
                        apiGet(`/api/orders/${orderId}`),
                        apiGet("/api/order-items"),
                        apiGet("/api/products"),
                    ]);

                if (!active) return;

                const orderData = unwrapObject(orderResponse);
                const allItems = unwrapArray(itemResponse);
                const productList = unwrapArray(productResponse);

                const embeddedItems = getItems(orderData);

                const orderItems =
                    embeddedItems.length > 0
                        ? embeddedItems
                        : allItems.filter(
                              (item) =>
                                  String(item.orderId) === String(orderId)
                          );

                setProducts(productList);

                setDetails({
                    ...order,
                    ...orderData,
                    items: orderItems,
                });
            } catch (err) {
                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            active = false;
        };
    }, [orderId, order]);

    const items = useMemo(
        () => getItems(details),
        [details]
    );

    const totalAmount = useMemo(
        () => getOrderTotal(details || {}, items),
        [details, items]
    );

    const paidAmount = useMemo(
        () => getPaidAmount(details || {}),
        [details]
    );

    const balance = useMemo(
        () => getBalance(details || {}, totalAmount, paidAmount),
        [details, totalAmount, paidAmount]
    );

    const paymentStatus =
        details?.paymentStatus ||
        (balance <= 0
            ? "PAID"
            : paidAmount > 0
                ? "PARTIALLY_PAID"
                : "PENDING");

    const handleDownloadPdf = async () => {
        if (!details) return;

        try {
            setPdfLoading(true);

            const pdf = new jsPDF("p", "mm", "a4");
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            const margin = 14;
            let y = 15;

            const addLine = (position = y) => {
                pdf.setDrawColor(190, 190, 190);
                pdf.line(
                    margin,
                    position,
                    pageWidth - margin,
                    position
                );
            };

            const ensureSpace = (required = 12) => {
                if (y + required > pageHeight - 18) {
                    pdf.addPage();
                    y = 18;
                }
            };

            const logo = await loadLogo();

            if (logo) {
                try {
                    pdf.addImage(logo, "PNG", margin, y, 22, 22);
                } catch {
                    // Continue PDF generation if the logo format is unsupported.
                }
            }

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(17);
            pdf.text("SHREE KUNDODARI CEMENT PRODUCTS", pageWidth / 2, y + 7, {
                align: "center",
            });

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(10);
            pdf.text("ORDER DETAILS", pageWidth / 2, y + 14, {
                align: "center",
            });

            y += 29;
            addLine();
            y += 8;

            pdf.setFont("helvetica", "bold");
            pdf.setFontSize(11);
            pdf.text(`Order ID: ${details.orderId ?? orderId}`, margin, y);

            pdf.setFont("helvetica", "normal");
            pdf.text(
                `Order Date: ${formatDate(details.orderDate)}`,
                pageWidth - margin,
                y,
                { align: "right" }
            );

            y += 8;

            pdf.text(
                `Expected Delivery: ${formatDate(details.expectedDeliveryDate)}`,
                margin,
                y
            );

            y += 8;

            pdf.text(
                `Order Status: ${formatStatus(details.orderStatus)}`,
                margin,
                y
            );

            pdf.text(
                `Transport: ${formatStatus(details.transportMode)}`,
                pageWidth - margin,
                y,
                { align: "right" }
            );

            y += 8;
            addLine();
            y += 8;

            pdf.setFont("helvetica", "bold");
            pdf.text("CUSTOMER INFORMATION", margin, y);
            y += 7;

            pdf.setFont("helvetica", "normal");
            pdf.text(`Customer: ${getCustomerName(details)}`, margin, y);
            y += 6;

            if (details.customer?.phone || details.customerPhone || details.phone) {
                pdf.text(
                    `Phone: ${
                        details.customer?.phone ||
                        details.customerPhone ||
                        details.phone
                    }`,
                    margin,
                    y
                );
                y += 6;
            }

            y += 3;
            addLine();
            y += 8;

            pdf.setFont("helvetica", "bold");
            pdf.text("ORDER ITEMS", margin, y);
            y += 8;

            const col = {
                item: margin,
                qty: 111,
                rate: 139,
                amount: pageWidth - margin,
            };

            const drawTableHeader = () => {
                pdf.setFont("helvetica", "bold");
                pdf.setFontSize(9);

                pdf.text("Product", col.item, y);
                pdf.text("Qty", col.qty, y, { align: "right" });
                pdf.text("Rate (INR)", col.rate, y, { align: "right" });
                pdf.text("Amount (INR)", col.amount, y, {
                    align: "right",
                });

                y += 3;
                addLine();
                y += 6;
            };

            drawTableHeader();

            pdf.setFont("helvetica", "normal");
            pdf.setFontSize(9);

            if (items.length === 0) {
                pdf.text("No order items found.", margin, y);
                y += 8;
            } else {
                items.forEach((item, index) => {
                    ensureSpace(12);

                    if (y === 18) {
                        drawTableHeader();
                        pdf.setFont("helvetica", "normal");
                        pdf.setFontSize(9);
                    }

                    const productName = getItemName(item, products);
                    const amount = getItemAmount(item);

                    const nameLines = pdf.splitTextToSize(
                        `${index + 1}. ${productName}`,
                        82
                    );

                    pdf.text(nameLines, col.item, y);
                    pdf.text(
                        String(item.orderedQuantity ?? 0),
                        col.qty,
                        y,
                        { align: "right" }
                    );
                    pdf.text(
                        Number(item.unitSellingPrice || 0).toFixed(2),
                        col.rate,
                        y,
                        { align: "right" }
                    );
                    pdf.text(amount.toFixed(2), col.amount, y, {
                        align: "right",
                    });

                    y += Math.max(7, nameLines.length * 5);

                    if (item.remarks) {
                        ensureSpace(7);
                        pdf.setFontSize(8);
                        pdf.text(
                            `Remarks: ${String(item.remarks).slice(0, 120)}`,
                            col.item + 3,
                            y
                        );
                        pdf.setFontSize(9);
                        y += 6;
                    }
                });
            }

            y += 3;
            addLine();
            y += 9;

            ensureSpace(38);

            pdf.setFont("helvetica", "bold");
            pdf.text("PAYMENT SUMMARY", margin, y);
            y += 8;

            pdf.setFont("helvetica", "normal");
            pdf.text("Order Total:", margin, y);
            pdf.text(
                formatCurrency(totalAmount),
                pageWidth - margin,
                y,
                { align: "right" }
            );

            y += 7;

            pdf.text("Paid Amount:", margin, y);
            pdf.text(
                formatCurrency(paidAmount),
                pageWidth - margin,
                y,
                { align: "right" }
            );

            y += 7;

            pdf.text("Balance:", margin, y);
            pdf.text(
                formatCurrency(balance),
                pageWidth - margin,
                y,
                { align: "right" }
            );

            y += 7;

            pdf.text(
                `Payment Status: ${formatStatus(paymentStatus)}`,
                margin,
                y
            );

            y += 10;

            if (details.remarks) {
                ensureSpace(18);
                addLine();
                y += 8;

                pdf.setFont("helvetica", "bold");
                pdf.text("REMARKS", margin, y);
                y += 6;

                pdf.setFont("helvetica", "normal");

                const remarksLines = pdf.splitTextToSize(
                    String(details.remarks),
                    pageWidth - margin * 2
                );

                remarksLines.forEach((line) => {
                    ensureSpace(6);
                    pdf.text(line, margin, y);
                    y += 5;
                });
            }

            const pageCount = pdf.internal.getNumberOfPages();

            for (let page = 1; page <= pageCount; page += 1) {
                pdf.setPage(page);
                pdf.setFontSize(8);
                pdf.setFont("helvetica", "normal");

                pdf.text(
                    `SKCP | Order #${details.orderId ?? orderId}`,
                    margin,
                    pageHeight - 8
                );

                pdf.text(
                    `Page ${page} of ${pageCount}`,
                    pageWidth - margin,
                    pageHeight - 8,
                    { align: "right" }
                );
            }

            const datePart = String(
                details.orderDate || new Date().toISOString()
            ).slice(0, 10);

            pdf.save(`SKCP_Order_${datePart}_${orderId}.pdf`);
        } catch (err) {
            onNotify?.(
                `Unable to generate PDF: ${getErrorMessage(err)}`
            );
        } finally {
            setPdfLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-orders-details-page">
                <div className="mobile-orders-details-header">
                    <div>
                        <h2>Order Details</h2>
                        <p>Loading Order information...</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-orders-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>
            </div>
        );
    }

    if (error && !details) {
        return (
            <div className="mobile-orders-details-page">
                <div className="mobile-orders-details-header">
                    <div>
                        <h2>Order Details</h2>
                        <p>Unable to display this Order</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-orders-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-orders-details-error" role="alert">
                    {error}
                </div>

                <button
                    type="button"
                    className="mobile-orders-retry-button"
                    onClick={loadDetails}
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!details) return null;

    return (
        <div className="mobile-orders-details-page">
            <div className="mobile-orders-details-header">
                <div>
                    <h2>Order Details</h2>
                    <p>Order #{details.orderId ?? orderId}</p>
                </div>

                <button
                    type="button"
                    className="mobile-orders-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-orders-details-error" role="alert">
                    {error}
                </div>
            )}

            <section className="mobile-orders-details-card">
                <div className="mobile-orders-details-card-heading">
                    <h3>Order Information</h3>

                    <span
                        className={`mobile-orders-status ${
                            String(details.orderStatus || "")
                                .toLowerCase()
                                .replaceAll("_", "-")
                        }`}
                    >
                        {formatStatus(details.orderStatus)}
                    </span>
                </div>

                <div className="mobile-orders-details-grid">
                    <div>
                        <span>Order ID</span>
                        <strong>#{details.orderId ?? orderId}</strong>
                    </div>

                    <div>
                        <span>Customer</span>
                        <strong>{getCustomerName(details)}</strong>
                    </div>

                    <div>
                        <span>Order Date</span>
                        <strong>{formatDate(details.orderDate)}</strong>
                    </div>

                    <div>
                        <span>Expected Delivery</span>
                        <strong>
                            {formatDate(details.expectedDeliveryDate)}
                        </strong>
                    </div>

                    <div>
                        <span>Transport Mode</span>
                        <strong>
                            {formatStatus(details.transportMode)}
                        </strong>
                    </div>

                    <div>
                        <span>Payment Status</span>
                        <strong>{formatStatus(paymentStatus)}</strong>
                    </div>

                    {details.createdAt && (
                        <div>
                            <span>Created At</span>
                            <strong>{formatDateTime(details.createdAt)}</strong>
                        </div>
                    )}

                    {details.updatedAt && (
                        <div>
                            <span>Last Updated</span>
                            <strong>{formatDateTime(details.updatedAt)}</strong>
                        </div>
                    )}
                </div>
            </section>

            <section className="mobile-orders-details-card">
                <div className="mobile-orders-details-card-heading">
                    <h3>Order Items</h3>
                    <span>{items.length} item(s)</span>
                </div>

                {items.length === 0 ? (
                    <div className="mobile-orders-details-empty">
                        No order items found.
                    </div>
                ) : (
                    <div className="mobile-orders-details-items">
                        {items.map((item, index) => (
                            <article
                                className="mobile-orders-details-item"
                                key={
                                    item.orderItemId ??
                                    item.id ??
                                    `${item.productId}-${index}`
                                }
                            >
                                <div className="mobile-orders-details-item-heading">
                                    <strong>
                                        {getItemName(item, products)}
                                    </strong>
                                    <span>#{index + 1}</span>
                                </div>

                                <div className="mobile-orders-details-item-values">
                                    <div>
                                        <span>Quantity</span>
                                        <strong>
                                            {item.orderedQuantity ?? 0}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Unit Price</span>
                                        <strong>
                                            {formatCurrency(
                                                item.unitSellingPrice
                                            )}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Amount</span>
                                        <strong>
                                            {formatCurrency(
                                                getItemAmount(item)
                                            )}
                                        </strong>
                                    </div>
                                </div>

                                {item.remarks && (
                                    <p className="mobile-orders-details-item-remarks">
                                        {item.remarks}
                                    </p>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </section>

            <section className="mobile-orders-details-card">
                <h3>Payment Summary</h3>

                <div className="mobile-orders-payment-summary">
                    <div>
                        <span>Order Total</span>
                        <strong>{formatCurrency(totalAmount)}</strong>
                    </div>

                    <div>
                        <span>Paid Amount</span>
                        <strong>{formatCurrency(paidAmount)}</strong>
                    </div>

                    <div className="balance">
                        <span>Balance Amount</span>
                        <strong>{formatCurrency(balance)}</strong>
                    </div>

                    <div>
                        <span>Payment Status</span>
                        <strong>{formatStatus(paymentStatus)}</strong>
                    </div>
                </div>
            </section>

            {details.remarks && (
                <section className="mobile-orders-details-card">
                    <h3>Order Remarks</h3>
                    <p className="mobile-orders-details-remarks">
                        {details.remarks}
                    </p>
                </section>
            )}

            <div className="mobile-orders-details-actions">
                <button
                    type="button"
                    className="mobile-orders-pdf-button"
                    onClick={handleDownloadPdf}
                    disabled={pdfLoading}
                >
                    {pdfLoading
                        ? "Generating PDF..."
                        : "Download Order PDF"}
                </button>

                <button
                    type="button"
                    className="mobile-orders-edit-button"
                    onClick={() => onEdit?.(details)}
                >
                    Edit Order
                </button>
            </div>
        </div>
    );
};

export default OrdersDetails;
