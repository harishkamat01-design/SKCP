
import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import { apiGet } from "../../../services/api";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatPdfCurrency = (value) =>
    `INR ${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getPurchaseItems = (purchase) =>
    purchase?.purchaseItems || purchase?.items || [];

const getItemMaterialName = (item) =>
    item?.materialName ||
    item?.rawMaterialName ||
    item?.rawMaterial?.materialName ||
    item?.rawMaterial?.rawMaterialName ||
    "—";

const calculateItemTotal = (item) =>
    Number(item?.quantity || 0) * Number(item?.unitPrice || 0);

const getItemLineAmount = (item) =>
    item?.lineAmount ?? calculateItemTotal(item);

const calculatePurchaseTotal = (items) =>
    items.reduce(
        (total, item) => total + Number(getItemLineAmount(item) || 0),
        0
    );

const getSupplierName = (purchase) =>
    purchase?.supplierName ||
    purchase?.supplier?.supplierName ||
    "—";

const formatPaymentStatus = (status) => {
    const value = String(status || "").toUpperCase();

    if (value === "PAID") return "SKCP-PAID";
    if (value === "PENDING") return "SKCP-PENDING";

    return status || "—";
};

const safePdfFileName = (value) =>
    String(value || "Purchase")
        .replace(/[<>:"/\\|?*]/g, "_")
        .replace(/\s+/g, "_");

function DetailRow({ label, value }) {
    return (
        <div className="mobile-purchase-detail-row">
            <span>{label}</span>
            <strong>{value || "—"}</strong>
        </div>
    );
}

async function loadPdfLogo() {
    return new Promise((resolve) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = "/assets/skcp-logo.png";
    });
}

function drawPdfTable(doc, headers, rows, widths, startY) {
    const left = 14;
    const rowHeight = 8;
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = startY;

    const drawHeader = () => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setFillColor(235, 240, 245);

        let x = left;

        headers.forEach((header, index) => {
            doc.rect(x, y, widths[index], rowHeight, "FD");
            doc.text(
                String(header),
                x + 1.5,
                y + 5.2,
                { maxWidth: widths[index] - 3 }
            );
            x += widths[index];
        });

        y += rowHeight;
    };

    drawHeader();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);

    rows.forEach((row) => {
        if (y + rowHeight > pageHeight - 18) {
            doc.addPage();
            y = 15;
            drawHeader();

            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
        }

        let x = left;

        row.forEach((value, index) => {
            doc.rect(x, y, widths[index], rowHeight);

            doc.text(
                String(value ?? "—"),
                x + 1.5,
                y + 5.2,
                { maxWidth: widths[index] - 3 }
            );

            x += widths[index];
        });

        y += rowHeight;
    });

    return y;
}

async function downloadPurchasePdf(purchase) {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const items = getPurchaseItems(purchase);
    const totalAmount =
        purchase.totalAmount ?? calculatePurchaseTotal(items);

    try {
        const logo = await loadPdfLogo();

        if (logo) {
            doc.addImage(logo, "PNG", 14, 10, 20, 20);
        }
    } catch {
        // Continue PDF generation even if the logo is unavailable.
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("SHREE KUNDODARI CEMENT PRODUCTS", 46, 17);

    doc.setFontSize(11);
    doc.text("PURCHASE INVOICE", 46, 24);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    let y = 43;

    const information = [
        ["Purchase ID", purchase.purchaseId ?? "—"],
        ["Purchase Date", formatDate(purchase.purchaseDate)],
        ["Invoice Number", purchase.invoiceNumber || "—"],
        ["Supplier", getSupplierName(purchase)],
        ["Payment Status", formatPaymentStatus(purchase.paymentStatus)],
        ["Purchase Total", formatPdfCurrency(totalAmount)],
    ];

    information.forEach(([label, value]) => {
        doc.setFont("helvetica", "bold");
        doc.text(`${label}:`, 14, y);

        doc.setFont("helvetica", "normal");
        doc.text(String(value), 55, y);

        y += 7;
    });

    y += 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("PURCHASE ITEMS", 14, y);

    y += 5;

    const rows = items.map((item) => [
        item.purchaseItemId ?? "—",
        getItemMaterialName(item),
        item.quantity ?? "—",
        item.unit || "—",
        formatPdfCurrency(item.unitPrice),
        formatPdfCurrency(getItemLineAmount(item)),
    ]);

    if (rows.length === 0) {
        rows.push(["—", "No purchase items", "—", "—", "—", "—"]);
    }

    y = drawPdfTable(
        doc,
        ["ID", "RAW MATERIAL", "QTY", "UNIT", "UNIT PRICE", "TOTAL"],
        rows,
        [12, 52, 18, 25, 34, 35],
        y
    );

    y += 10;

    if (y > doc.internal.pageSize.getHeight() - 25) {
        doc.addPage();
        y = 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("TOTAL AMOUNT", 125, y);
    doc.text(formatPdfCurrency(totalAmount), 166, y);

    if (purchase.remarks) {
        y += 12;

        if (y > doc.internal.pageSize.getHeight() - 20) {
            doc.addPage();
            y = 20;
        }

        doc.setFontSize(9);
        doc.text("Remarks:", 14, y);

        doc.setFont("helvetica", "normal");

        const remarkLines = doc.splitTextToSize(
            String(purchase.remarks),
            175
        );

        doc.text(remarkLines, 14, y + 6);
    }

    const fileInvoice =
        purchase.invoiceNumber ||
        `Purchase_${purchase.purchaseId ?? "Record"}`;

    doc.save(
        `SKCP_Purchase_Invoice_${safePdfFileName(fileInvoice)}.pdf`
    );
}

export default function PurchaseDetails({
    purchase,
    onBack,
    onEdit,
}) {
    const [record, setRecord] = useState(purchase || null);
    const [loading, setLoading] = useState(
        Boolean(purchase?.purchaseId)
    );
    const [error, setError] = useState("");
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        let mounted = true;

        const loadPurchase = async () => {
            if (!purchase?.purchaseId) {
                setLoading(false);
                setError("Purchase information is not available.");
                return;
            }

            try {
                const response = await apiGet(
                    `/api/purchases/${purchase.purchaseId}`
                );

                const data =
                    response?.data?.data ??
                    response?.data ??
                    response;

                if (mounted && data) {
                    setRecord(data);
                } else if (mounted) {
                    setError("Purchase record not found.");
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message ||
                        "Unable to load purchase details."
                    );
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadPurchase();

        return () => {
            mounted = false;
        };
    }, [purchase?.purchaseId]);

    const handleDownloadPdf = async () => {
        if (!record || downloading) return;

        try {
            setDownloading(true);
            await downloadPurchasePdf(record);
        } catch (err) {
            setError(
                err?.message ||
                "Unable to download purchase invoice."
            );
        } finally {
            setDownloading(false);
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

    if (!record) {
        return (
            <div className="mobile-purchase-page">
                <div className="mobile-purchase-page-header">
                    <h2>Purchase Details</h2>

                    <button
                        type="button"
                        className="mobile-purchase-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-purchase-error">
                    {error || "Purchase record not found."}
                </div>
            </div>
        );
    }

    const items = getPurchaseItems(record);

    const totalAmount =
        record.totalAmount ?? calculatePurchaseTotal(items);

    const isActive =
        String(record.status || "").toUpperCase() === "ACTIVE";

    const isPaid =
        String(record.paymentStatus || "").toUpperCase() === "PAID";

    return (
        <div className="mobile-purchase-page mobile-purchase-details-page">
            <div className="mobile-purchase-page-header">
                <div>
                    <h2>Purchase Details</h2>
                    <p>Complete purchase information</p>
                </div>

                <button
                    type="button"
                    className="mobile-purchase-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-purchase-error">
                    {error}
                </div>
            )}

            <section className="mobile-purchase-detail-card">
                <div className="mobile-purchase-detail-heading">
                    <div className="mobile-purchase-detail-avatar">
                        P
                    </div>

                    <div className="mobile-purchase-detail-identity">
                        <h3>
                            Purchase #{record.purchaseId ?? "—"}
                        </h3>

                        <span>
                            {record.invoiceNumber || "No invoice number"}
                        </span>
                    </div>

                    <span
                        className={`mobile-purchase-status ${
                            isActive ? "active" : "inactive"
                        }`}
                    >
                        {record.status || "—"}
                    </span>
                </div>

                <div className="mobile-purchase-detail-section">
                    <h4>Basic Information</h4>

                    <DetailRow
                        label="Purchase ID"
                        value={record.purchaseId}
                    />

                    <DetailRow
                        label="Purchase Date"
                        value={formatDate(record.purchaseDate)}
                    />

                    <DetailRow
                        label="Invoice Number"
                        value={record.invoiceNumber}
                    />

                    <DetailRow
                        label="Supplier"
                        value={getSupplierName(record)}
                    />

                    <DetailRow
                        label="Payment Status"
                        value={formatPaymentStatus(record.paymentStatus)}
                    />

                    <DetailRow
                        label="Status"
                        value={record.status}
                    />

                    <DetailRow
                        label="Total Amount"
                        value={formatCurrency(totalAmount)}
                    />
                </div>

                <div className="mobile-purchase-detail-section">
                    <h4>Purchase Items</h4>

                    {items.length > 0 ? (
                        <div className="mobile-purchase-items-list">
                            {items.map((item, index) => (
                                <div
                                    className="mobile-purchase-item-card"
                                    key={
                                        item.purchaseItemId ??
                                        `${item.rawMaterialId ?? index}-${index}`
                                    }
                                >
                                    <div className="mobile-purchase-item-heading">
                                        <strong>
                                            {getItemMaterialName(item)}
                                        </strong>

                                        <span>
                                            {formatCurrency(
                                                getItemLineAmount(item)
                                            )}
                                        </span>
                                    </div>

                                    <DetailRow
                                        label="Item ID"
                                        value={item.purchaseItemId}
                                    />

                                    <DetailRow
                                        label="Quantity"
                                        value={item.quantity}
                                    />

                                    <DetailRow
                                        label="Unit"
                                        value={item.unit}
                                    />

                                    <DetailRow
                                        label="Unit Price"
                                        value={formatCurrency(item.unitPrice)}
                                    />

                                    <DetailRow
                                        label="Line Amount"
                                        value={formatCurrency(
                                            getItemLineAmount(item)
                                        )}
                                    />

                                    {item.remarks && (
                                        <DetailRow
                                            label="Remarks"
                                            value={item.remarks}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="mobile-purchase-empty-state">
                            No purchase items found.
                        </div>
                    )}
                </div>

                <div className="mobile-purchase-detail-section">
                    <h4>System Information</h4>

                    <DetailRow
                        label="Created At"
                        value={formatDateTime(record.createdAt)}
                    />
                </div>

                {record.remarks && (
                    <div className="mobile-purchase-detail-section">
                        <h4>Purchase Remarks</h4>

                        <p className="mobile-purchase-remarks">
                            {record.remarks}
                        </p>
                    </div>
                )}

                <div className="mobile-purchase-detail-actions">
                    <button
                        type="button"
                        className="secondary"
                        onClick={handleDownloadPdf}
                        disabled={downloading}
                    >
                        {downloading
                            ? "Preparing PDF..."
                            : "Download Invoice PDF"}
                    </button>

                    <button
                        type="button"
                        className="primary"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit Purchase
                    </button>
                </div>
            </section>
        </div>
    );
}
