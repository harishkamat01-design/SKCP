
import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { apiGet } from "../../../services/api";

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const formatDate = (value) => {
    if (!value) return "—";

    const dateString = String(value);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
        ? new Date(
            Number(dateString.slice(0, 4)),
            Number(dateString.slice(5, 7)) - 1,
            Number(dateString.slice(8, 10))
        )
        : new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
};

const formatNumber = (value) =>
    value === null || value === undefined || value === ""
        ? "—"
        : Number(value).toLocaleString("en-IN", {
            maximumFractionDigits: 2,
        });

const loadLogo = () =>
    new Promise((resolve) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = "/assets/skcp-logo.png";
    });

const ProductionDetails = ({ production, onBack, onEdit }) => {
    const [details, setDetails] = useState(production || null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);

    useEffect(() => {
        let active = true;

        const fetchDetails = async () => {
            if (!production?.productionId) {
                setDetails(null);
                setError("Production record not found.");
                setLoading(false);
                return;
            }

            setDetails(production);
            setLoading(true);
            setError("");

            try {
                const response = await apiGet(
                    `/api/productions/${production.productionId}`
                );

                const record =
                    response?.data?.data ??
                    response?.data ??
                    response;

                if (active && record) {
                    setDetails(record);
                } else if (active) {
                    setDetails(null);
                    setError("Production record not found.");
                }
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

        fetchDetails();

        return () => {
            active = false;
        };
    }, [production?.productionId]);

    const downloadPDF = async () => {
        if (!details || pdfLoading) return;

        try {
            setPdfLoading(true);

            const doc = new jsPDF({
                orientation: "portrait",
                unit: "mm",
                format: "a4",
            });

            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 14;
            const logo = await loadLogo();

            if (logo) {
                doc.addImage(logo, "PNG", margin, 10, 22, 22);
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);
            doc.text(
                "SHREE KUNDODARI CEMENT PRODUCTS",
                pageWidth / 2,
                17,
                { align: "center" }
            );

            doc.setFontSize(13);
            doc.text(
                "SKCP Production Details",
                pageWidth / 2,
                27,
                { align: "center" }
            );

            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(
                "Production Information",
                pageWidth / 2,
                34,
                { align: "center" }
            );

            doc.setLineWidth(0.4);
            doc.line(margin, 40, pageWidth - margin, 40);

            const rows = [
                ["Production ID", details.productionId],
                ["Production Date", formatDate(details.productionDate)],
                ["Product", details.productName],
                ["Product Size", details.productSize],
                ["Quantity Produced", formatNumber(details.quantityProduced)],
                ["Morning Cement Bags", formatNumber(details.morningCementBags)],
                ["Afternoon Cement Bags", formatNumber(details.afternoonCementBags)],
                ["Total Cement Bags", formatNumber(details.totalCementBags)],
                ["Asset", details.assetName],
                ["Asset ID", details.assetId],
                ["Record Status", details.status],
                ["Created At", formatDateTime(details.createdAt)],
            ];

            let y = 51;

            rows.forEach(([label, value]) => {
                const textValue = String(value ?? "—");
                const availableWidth = pageWidth - margin * 2 - 55;

                doc.setFont("helvetica", "normal");
                doc.setFontSize(9);

                const wrapped = doc.splitTextToSize(
                    textValue,
                    availableWidth
                );

                const rowHeight = Math.max(8, wrapped.length * 5);

                if (y + rowHeight > pageHeight - 18) {
                    doc.addPage();
                    y = 18;
                }

                doc.setFont("helvetica", "bold");
                doc.text(`${label}:`, margin, y);

                doc.setFont("helvetica", "normal");
                doc.text(wrapped, margin + 55, y);

                y += rowHeight;
            });

            if (details.remarks) {
                const remarks = doc.splitTextToSize(
                    String(details.remarks),
                    pageWidth - margin * 2
                );

                const remarksHeight = 12 + remarks.length * 5;

                if (y + remarksHeight > pageHeight - 15) {
                    doc.addPage();
                    y = 18;
                } else {
                    y += 5;
                }

                doc.setFont("helvetica", "bold");
                doc.setFontSize(9);
                doc.text("Remarks:", margin, y);

                y += 6;

                doc.setFont("helvetica", "normal");
                doc.text(remarks, margin, y);
            }

            const datePart = String(
                details.productionDate || "Production"
            ).replace(/-/g, "");

            doc.save(
                `SKCP_Production_${datePart}_${details.productionId}.pdf`
            );
        } catch (err) {
            setError(
                `Unable to generate PDF: ${getErrorMessage(err)}`
            );
        } finally {
            setPdfLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-production-details-page">
                <div className="mobile-production-details-header">
                    <div>
                        <h2>Production Details</h2>
                        <p>Loading production information...</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-production-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <p>Loading production details...</p>
            </div>
        );
    }

    if (!details) {
        return (
            <div className="mobile-production-details-page">
                <div className="mobile-production-details-header">
                    <div>
                        <h2>Production Details</h2>
                    </div>

                    <button
                        type="button"
                        className="mobile-production-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-production-details-error">
                    {error || "Production record not found."}
                </div>
            </div>
        );
    }

    const information = [
        ["Production ID", details.productionId],
        ["Production Date", formatDate(details.productionDate)],
        ["Product", details.productName],
        ["Product Size", details.productSize],
        ["Quantity Produced", formatNumber(details.quantityProduced)],
        ["Morning Cement Bags", formatNumber(details.morningCementBags)],
        ["Afternoon Cement Bags", formatNumber(details.afternoonCementBags)],
        ["Total Cement Bags", formatNumber(details.totalCementBags)],
        ["Asset", details.assetName],
        ["Asset ID", details.assetId],
        ["Record Status", details.status],
        ["Created At", formatDateTime(details.createdAt)],
    ];

    return (
        <div className="mobile-production-details-page">
            <div className="mobile-production-details-header">
                <div>
                    <h2>Production Details</h2>
                    <p>Production #{details.productionId}</p>
                </div>

                <button
                    type="button"
                    className="mobile-production-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-production-details-error">
                    {error}
                </div>
            )}

            <section className="mobile-production-details-section">
                <h3>Production Information</h3>

                <div className="mobile-production-details-grid">
                    {information.map(([label, value]) => (
                        <div
                            className="mobile-production-detail-item"
                            key={label}
                        >
                            <span>{label}</span>
                            <strong>{value ?? "—"}</strong>
                        </div>
                    ))}
                </div>
            </section>

            {details.remarks && (
                <section className="mobile-production-details-section">
                    <h3>Remarks</h3>

                    <p className="mobile-production-remarks">
                        {details.remarks}
                    </p>
                </section>
            )}

            <div className="mobile-production-details-actions">
                <button
                    type="button"
                    className="mobile-production-pdf-button"
                    onClick={downloadPDF}
                    disabled={pdfLoading}
                >
                    {pdfLoading
                        ? "Generating PDF..."
                        : "Download Production PDF"}
                </button>

                <button
                    type="button"
                    className="mobile-production-edit-button"
                    onClick={() => onEdit?.(details)}
                >
                    Edit Production
                </button>
            </div>
        </div>
    );
};

export default ProductionDetails;
