
import React, { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import "./Statements.css";
import { apiGet } from "../../../services/api";
import useTableSort from "../../../hooks/useTableSort";

const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
    });

const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return date;

    return `${String(parsedDate.getDate()).padStart(2, "0")}-${String(
        parsedDate.getMonth() + 1
    ).padStart(2, "0")}-${parsedDate.getFullYear()}`;
};

const formatPdfCurrency = (amount) =>
    `INR ${Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const getSortIndicator = (activeKey, currentKey, direction) => {
    if (activeKey !== currentKey) return "";
    return direction === "asc" ? " ↑" : " ↓";
};

const SortButton = ({ label, field, sortKey, direction, onSort }) => (
    <button
        type="button"
        className="mobile-statement-sort"
        onClick={() => onSort(field)}
    >
        {label}
        {getSortIndicator(sortKey, field, direction)}
    </button>
);

const SummaryCard = ({ label, value, variant }) => (
    <div className={`mobile-statement-summary-card ${variant || ""}`}>
        <span className="mobile-statement-summary-label">{label}</span>
        <strong>{formatCurrency(value)}</strong>
    </div>
);

const EmptyRow = ({ colSpan, children = "No records found." }) => (
    <tr>
        <td colSpan={colSpan} className="mobile-statement-empty">
            {children}
        </td>
    </tr>
);

const Statements = () => {
    const [customers, setCustomers] = useState([]);
    const [orders, setOrders] = useState([]);
    const [payments, setPayments] = useState([]);
    const [paymentAllocations, setPaymentAllocations] = useState([]);

    const [customerId, setCustomerId] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [isCustomerPickerOpen, setIsCustomerPickerOpen] = useState(false);
    const [customerSearch, setCustomerSearch] = useState("");

    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState("");
    const [statementData, setStatementData] = useState(null);

    // ------------------------------------------------------------
    // LOAD DATA
    // ------------------------------------------------------------

    useEffect(() => {
        loadStatementData();
    }, []);

    const loadStatementData = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                customersResponse,
                ordersResponse,
                paymentsResponse,
                allocationsResponse,
            ] = await Promise.all([
                apiGet("/api/customers"),
                apiGet("/api/orders"),
                apiGet("/api/payments"),
                apiGet("/api/payment-allocations"),
            ]);

            setCustomers(customersResponse?.data || []);
            setOrders(ordersResponse?.data || []);
            setPayments(paymentsResponse?.data || []);
            setPaymentAllocations(allocationsResponse?.data || []);
        } catch (err) {
            console.error("Error loading statement data:", err);
            setError("Failed to load statement data.");
        } finally {
            setLoading(false);
        }
    };

    // ------------------------------------------------------------
    // CUSTOMER BOTTOM SHEET
    // ------------------------------------------------------------

    const filteredCustomers = useMemo(() => {
        const search = customerSearch.trim().toLowerCase();

        if (!search) return customers;

        return customers.filter((customer) =>
            (customer.customerName || "")
                .toLowerCase()
                .includes(search)
        );
    }, [customers, customerSearch]);

    const selectedCustomerName =
        customers.find(
            (customer) =>
                String(customer.customerId) === String(customerId)
        )?.customerName || "";

    const openCustomerPicker = () => {
        setCustomerSearch("");
        setIsCustomerPickerOpen(true);
    };

    const closeCustomerPicker = () => {
        setIsCustomerPickerOpen(false);
        setCustomerSearch("");
    };

    const handleCustomerSelect = (selectedId) => {
        setCustomerId(String(selectedId));
        setStatementData(null);
        setError("");
        closeCustomerPicker();
    };

    // ------------------------------------------------------------
    // GENERATE STATEMENT
    // ------------------------------------------------------------

    const handleGenerateStatement = async () => {
        try {
            setError("");
            setStatementData(null);

            if (!customerId) {
                setError("Please select a customer.");
                return;
            }

            if (fromDate && toDate && fromDate > toDate) {
                setError("From Date cannot be later than To Date.");
                return;
            }

            const selectedCustomer = customers.find(
                (customer) =>
                    customer.customerId === Number(customerId)
            );

            if (!selectedCustomer) {
                setError("Customer not found.");
                return;
            }

            setGenerating(true);

            const customerOrders = orders.filter(
                (order) => order.customerId === Number(customerId)
            );

            const customerPayments = payments.filter(
                (payment) => payment.customerId === Number(customerId)
            );

            const customerOrderIds = customerOrders.map(
                (order) => order.orderId
            );

            const customerAllocations = paymentAllocations.filter(
                (allocation) =>
                    customerOrderIds.includes(allocation.orderId)
            );

            const detailedOrderResponses = await Promise.all(
                customerOrders.map((order) =>
                    apiGet(`/api/orders/${order.orderId}`)
                )
            );

            const detailedOrders = detailedOrderResponses
                .map((result) => result?.data)
                .filter(Boolean);

            const totalPayments = customerPayments.reduce(
                (sum, payment) =>
                    sum + Number(payment.totalAmountReceived || 0),
                0
            );

            const totalAllocated = customerAllocations.reduce(
                (sum, allocation) =>
                    sum + Number(allocation.allocatedAmount || 0),
                0
            );

            const unallocatedAmount = totalPayments - totalAllocated;

            const totalOrderAmount = detailedOrders.reduce(
                (sum, order) => sum + Number(order.totalAmount || 0),
                0
            );

            const totalPaidAmount = detailedOrders.reduce(
                (sum, order) => sum + Number(order.paidAmount || 0),
                0
            );

            const totalOutstanding = detailedOrders.reduce(
                (sum, order) => sum + Number(order.balance || 0),
                0
            );

            setStatementData({
                customer: selectedCustomer,
                orders: customerOrders,
                detailedOrders,
                payments: customerPayments,
                paymentAllocations: customerAllocations,
                totalPayments,
                totalAllocated,
                unallocatedAmount,
                totalOrderAmount,
                totalPaidAmount,
                totalOutstanding,
                fromDate,
                toDate,
            });
        } catch (err) {
            console.error("Error generating statement:", err);
            setError("Failed to generate customer statement.");
        } finally {
            setGenerating(false);
        }
    };

    // ------------------------------------------------------------
    // PAYMENT ROWS
    // ------------------------------------------------------------

    const paymentRows = useMemo(() => {
        if (!statementData?.payments) return [];

        return statementData.payments.map((payment) => {
            const paymentOrders = statementData.paymentAllocations
                .filter(
                    (allocation) =>
                        allocation.paymentId === payment.paymentId
                )
                .map((allocation) => allocation.orderId);

            const uniqueOrderIds = [...new Set(paymentOrders)];

            return {
                ...payment,
                statementOrderId:
                    uniqueOrderIds.length > 0
                        ? uniqueOrderIds.join(", ")
                        : "UNALLOCATED",
            };
        });
    }, [
        statementData?.payments,
        statementData?.paymentAllocations,
    ]);

    // ------------------------------------------------------------
    // TABLE SORTING
    // ------------------------------------------------------------

    const {
        sortKey: orderSortKey,
        sortDirection: orderSortDirection,
        sortedRecords: sortedOrders,
        handleSort: handleOrderSort,
    } = useTableSort(statementData?.detailedOrders || [], "orderId", "asc");

    const {
        sortKey: paymentSortKey,
        sortDirection: paymentSortDirection,
        sortedRecords: sortedPayments,
        handleSort: handlePaymentSort,
    } = useTableSort(paymentRows, "paymentId", "asc");

    const {
        sortKey: allocationSortKey,
        sortDirection: allocationSortDirection,
        sortedRecords: sortedAllocations,
        handleSort: handleAllocationSort,
    } = useTableSort(
        statementData?.paymentAllocations || [],
        "paymentAllocationId",
        "asc"
    );

    const {
        sortKey: outstandingSortKey,
        sortDirection: outstandingSortDirection,
        sortedRecords: sortedOutstanding,
        handleSort: handleOutstandingSort,
    } = useTableSort(
        statementData?.detailedOrders || [],
        "orderId",
        "asc"
    );

    // ------------------------------------------------------------
    // PDF EXPORT
    // ------------------------------------------------------------

    const handleDownloadStatementPdf = () => {
        if (!statementData) return;

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const left = 14;
        const right = pageWidth - 14;
        let y = 17;

        const addPageIfNeeded = (requiredHeight = 12) => {
            if (y + requiredHeight > pageHeight - 18) {
                doc.addPage();
                y = 18;
            }
        };

        const sectionHeading = (heading) => {
            addPageIfNeeded(18);
            y += 4;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(11);
            doc.text(heading, left, y);
            y += 7;
        };

        const tableHeader = (headers, positions) => {
            addPageIfNeeded(15);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            headers.forEach((header, index) => {
                doc.text(header, positions[index], y);
            });
            y += 3;
            doc.line(left, y, right, y);
            y += 6;
            doc.setFont("helvetica", "normal");
        };

        const tableRow = (values, positions) => {
            addPageIfNeeded(9);
            doc.setFontSize(7.5);
            values.forEach((value, index) => {
                doc.text(
                    String(value ?? "-").substring(0, 28),
                    positions[index],
                    y
                );
            });
            y += 7;
        };

        // Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.text("Shree Kundodari Cement Products", left, y);

        doc.setFontSize(9);
        doc.text("CUSTOMER STATEMENT", right, y, { align: "right" });

        y += 8;
        doc.setLineWidth(0.4);
        doc.line(left, y, right, y);
        y += 10;

        // Customer information
        sectionHeading("Customer Information");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.text(
            `Customer: ${statementData.customer?.customerName || "-"}`,
            left,
            y
        );
        y += 6;

        const periodText =
            statementData.fromDate || statementData.toDate
                ? `${formatDate(statementData.fromDate)} - ${formatDate(
                      statementData.toDate
                  )}`
                : "All Dates";

        doc.text(`Statement Period: ${periodText}`, left, y);
        y += 8;

        // Account summary
        sectionHeading("Account Summary");

        [
            `Total Order Amount: ${formatPdfCurrency(
                statementData.totalOrderAmount
            )}`,
            `Total Paid Amount: ${formatPdfCurrency(
                statementData.totalPaidAmount
            )}`,
            `Total Outstanding: ${formatPdfCurrency(
                statementData.totalOutstanding
            )}`,
        ].forEach((line) => {
            addPageIfNeeded(8);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(line, left, y);
            y += 6;
        });

        // Payment summary
        sectionHeading("Payment Summary");

        [
            `Total Payments Received: ${formatPdfCurrency(
                statementData.totalPayments
            )}`,
            `Total Allocated: ${formatPdfCurrency(
                statementData.totalAllocated
            )}`,
            `Unallocated Payment: ${formatPdfCurrency(
                statementData.unallocatedAmount
            )}`,
        ].forEach((line) => {
            addPageIfNeeded(8);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.text(line, left, y);
            y += 6;
        });

        // Orders
        sectionHeading("Orders");

        const orderPositions = [14, 36, 62, 91, 121, 151, 181];
        tableHeader(
            [
                "Order ID",
                "Order Date",
                "Delivery",
                "Total",
                "Paid",
                "Outstanding",
                "Payment",
            ],
            orderPositions
        );

        sortedOrders.forEach((order) => {
            tableRow(
                [
                    order.orderId,
                    formatDate(order.orderDate),
                    formatDate(order.expectedDeliveryDate),
                    formatPdfCurrency(order.totalAmount),
                    formatPdfCurrency(order.paidAmount),
                    formatPdfCurrency(order.balance),
                    order.paymentStatus || "-",
                ],
                orderPositions
            );
        });

        addPageIfNeeded(10);
        doc.setFont("helvetica", "bold");
        doc.text(
            `Total Order Amount: ${formatPdfCurrency(
                statementData.totalOrderAmount
            )}`,
            right,
            y,
            { align: "right" }
        );
        y += 9;

        // Payments
        sectionHeading("Payments");

        const paymentPositions = [14, 37, 69, 96, 126, 158];
        tableHeader(
            [
                "Payment ID",
                "Order ID",
                "Date",
                "Mode",
                "Amount",
                "Received By",
            ],
            paymentPositions
        );

        sortedPayments.forEach((payment) => {
            tableRow(
                [
                    payment.paymentId,
                    payment.statementOrderId,
                    formatDate(payment.paymentDate),
                    payment.paymentMode || "-",
                    formatPdfCurrency(payment.totalAmountReceived),
                    payment.receivedBy || "-",
                ],
                paymentPositions
            );
        });

        addPageIfNeeded(10);
        doc.setFont("helvetica", "bold");
        doc.text(
            `Total Payments: ${formatPdfCurrency(
                statementData.totalPayments
            )}`,
            right,
            y,
            { align: "right" }
        );
        y += 6;
        doc.text(
            `Unallocated Payments: ${formatPdfCurrency(
                statementData.unallocatedAmount
            )}`,
            right,
            y,
            { align: "right" }
        );
        y += 9;

        // Payment allocations
        sectionHeading("Payment Allocations");

        const allocationPositions = [14, 43, 72, 101, 135, 169];
        tableHeader(
            [
                "Allocation ID",
                "Payment ID",
                "Order ID",
                "Date",
                "Amount",
                "Status",
            ],
            allocationPositions
        );

        sortedAllocations.forEach((allocation) => {
            tableRow(
                [
                    allocation.paymentAllocationId,
                    allocation.paymentId,
                    allocation.orderId,
                    formatDate(allocation.allocationDate),
                    formatPdfCurrency(allocation.allocatedAmount),
                    allocation.allocationStatus || "-",
                ],
                allocationPositions
            );
        });

        addPageIfNeeded(10);
        doc.setFont("helvetica", "bold");
        doc.text(
            `Total Allocated: ${formatPdfCurrency(
                statementData.totalAllocated
            )}`,
            right,
            y,
            { align: "right" }
        );
        y += 9;

        // Outstanding balance
        sectionHeading("Outstanding Balance");

        const outstandingPositions = [14, 51, 91, 128, 169];
        tableHeader(
            [
                "Order ID",
                "Order Total",
                "Paid",
                "Outstanding",
                "Payment Status",
            ],
            outstandingPositions
        );

        sortedOutstanding.forEach((order) => {
            tableRow(
                [
                    order.orderId,
                    formatPdfCurrency(order.totalAmount),
                    formatPdfCurrency(order.paidAmount),
                    formatPdfCurrency(order.balance),
                    order.paymentStatus || "-",
                ],
                outstandingPositions
            );
        });

        addPageIfNeeded(10);
        doc.setFont("helvetica", "bold");
        doc.text(
            `Total Outstanding: ${formatPdfCurrency(
                statementData.totalOutstanding
            )}`,
            right,
            y,
            { align: "right" }
        );

        // Footer on all pages
        const totalPages = doc.getNumberOfPages();

        for (let page = 1; page <= totalPages; page++) {
            doc.setPage(page);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);

            doc.text(
                "SKCP - Kumta - 581343, Karnataka",
                pageWidth / 2,
                pageHeight - 9,
                { align: "center" }
            );

            doc.text(
                `Page ${page} of ${totalPages}`,
                right,
                pageHeight - 9,
                { align: "right" }
            );
        }

        const customerName =
            statementData.customer?.customerName || "Customer";

        const safeCustomerName = customerName
            .replace(/[^a-zA-Z0-9]/g, "-")
            .replace(/-+/g, "-");

        doc.save(
            `SKCP-Customer-Statement-${safeCustomerName}.pdf`
        );
    };

    // ------------------------------------------------------------
    // RENDER
    // ------------------------------------------------------------

    return (
        <div className="page mobile-statements-page">
            <section className="mobile-statements-header">
                <h2>Statements</h2>
                <p>
                    Customer account statements and transaction details.
                </p>
            </section>

            <section className="mobile-statements-filter">
                <h3>Customer Statement</h3>

                <div className="mobile-statements-filter-grid">
                    {/* CUSTOMER PICKER */}
                    <div className="mobile-statement-field customer-field">
                        <label htmlFor="statement-customer-picker">
                            Customer
                        </label>

                        <button
                            id="statement-customer-picker"
                            type="button"
                            className="mobile-customer-picker-trigger"
                            onClick={openCustomerPicker}
                            disabled={loading || generating}
                            aria-haspopup="dialog"
                            aria-expanded={isCustomerPickerOpen}
                        >
                            <span>
                                {selectedCustomerName || "Select Customer"}
                            </span>
                            <span aria-hidden="true">⌄</span>
                        </button>
                    </div>

                    <div className="mobile-statement-field">
                        <label htmlFor="statement-from-date">
                            From Date
                        </label>
                        <input
                            id="statement-from-date"
                            type="date"
                            value={fromDate}
                            onChange={(event) => {
                                setFromDate(event.target.value);
                                setStatementData(null);
                            }}
                            disabled={generating}
                        />
                    </div>

                    <div className="mobile-statement-field">
                        <label htmlFor="statement-to-date">
                            To Date
                        </label>
                        <input
                            id="statement-to-date"
                            type="date"
                            value={toDate}
                            onChange={(event) => {
                                setToDate(event.target.value);
                                setStatementData(null);
                            }}
                            disabled={generating}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className="mobile-statement-primary-btn"
                    onClick={handleGenerateStatement}
                    disabled={loading || generating}
                >
                    {loading
                        ? "Loading Data..."
                        : generating
                          ? "Generating..."
                          : "Generate Statement"}
                </button>

                {error && (
                    <div className="mobile-statement-error">
                        {error}
                    </div>
                )}

                {loading && (
                    <p className="mobile-statement-loading">
                        Loading customer and transaction data...
                    </p>
                )}
            </section>

            {statementData && !generating && (
                <div className="mobile-statement-results">
                    <section className="mobile-statement-result-header">
                        <div>
                            <h3>Statement Results</h3>
                            <p>Customer account statement</p>
                        </div>

                        <button
                            type="button"
                            className="mobile-statement-download-btn"
                            onClick={handleDownloadStatementPdf}
                        >
                            Download PDF
                        </button>

                        <div className="mobile-statement-customer-info">
                            <div>
                                <span>Customer</span>
                                <strong>
                                    {statementData.customer?.customerName}
                                </strong>
                            </div>
                            <div>
                                <span>Period</span>
                                <strong>
                                    {fromDate || toDate
                                        ? `${formatDate(fromDate)} - ${formatDate(
                                              toDate
                                          )}`
                                        : "All Dates"}
                                </strong>
                            </div>
                        </div>
                    </section>

                    <section className="mobile-statement-section">
                        <h3>Account Summary</h3>
                        <div className="mobile-statement-summary-grid">
                            <SummaryCard
                                label="Total Order Amount"
                                value={statementData.totalOrderAmount}
                                variant="summary-blue"
                            />
                            <SummaryCard
                                label="Total Paid Amount"
                                value={statementData.totalPaidAmount}
                                variant="summary-green"
                            />
                            <SummaryCard
                                label="Total Outstanding"
                                value={statementData.totalOutstanding}
                                variant="summary-red"
                            />
                        </div>
                    </section>

                    <section className="mobile-statement-section">
                        <h3>Payment Summary</h3>
                        <div className="mobile-statement-summary-grid">
                            <SummaryCard
                                label="Total Payments Received"
                                value={statementData.totalPayments}
                                variant="summary-teal"
                            />
                            <SummaryCard
                                label="Total Allocated"
                                value={statementData.totalAllocated}
                                variant="summary-purple"
                            />
                            <SummaryCard
                                label="Unallocated Payment"
                                value={statementData.unallocatedAmount}
                                variant="summary-amber"
                            />
                        </div>
                    </section>

                    {/* ORDERS */}
                    <section className="mobile-statement-section">
                        <h3>Orders</h3>
                        <p className="mobile-statement-record-count">
                            {sortedOrders.length} order
                            {sortedOrders.length === 1 ? "" : "s"}
                        </p>

                        <div className="mobile-statement-table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>
                                            <SortButton
                                                label="Order ID"
                                                field="orderId"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order Date"
                                                field="orderDate"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Expected Delivery"
                                                field="expectedDeliveryDate"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order Total"
                                                field="totalAmount"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Paid Amount"
                                                field="paidAmount"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Outstanding"
                                                field="balance"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Payment Status"
                                                field="paymentStatus"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order Status"
                                                field="orderStatus"
                                                sortKey={orderSortKey}
                                                direction={orderSortDirection}
                                                onSort={handleOrderSort}
                                            />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedOrders.length === 0 ? (
                                        <EmptyRow colSpan={8} />
                                    ) : (
                                        sortedOrders.map((order) => (
                                            <tr key={order.orderId}>
                                                <td>{order.orderId}</td>
                                                <td>{formatDate(order.orderDate)}</td>
                                                <td>
                                                    {formatDate(
                                                        order.expectedDeliveryDate
                                                    )}
                                                </td>
                                                <td>
                                                    {formatCurrency(order.totalAmount)}
                                                </td>
                                                <td>
                                                    {formatCurrency(order.paidAmount)}
                                                </td>
                                                <td>
                                                    {formatCurrency(order.balance)}
                                                </td>
                                                <td>{order.paymentStatus || "-"}</td>
                                                <td>{order.orderStatus || "-"}</td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="mobile-statement-total-row">
                                        <td colSpan={3}>TOTAL</td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalOrderAmount
                                            )}
                                        </td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalPaidAmount
                                            )}
                                        </td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalOutstanding
                                            )}
                                        </td>
                                        <td colSpan={2}></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* PAYMENTS */}
                    <section className="mobile-statement-section">
                        <h3>Payments</h3>
                        <p className="mobile-statement-record-count">
                            {sortedPayments.length} payment
                            {sortedPayments.length === 1 ? "" : "s"}
                        </p>

                        <div className="mobile-statement-table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>
                                            <SortButton
                                                label="Payment ID"
                                                field="paymentId"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order ID"
                                                field="statementOrderId"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Payment Date"
                                                field="paymentDate"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Payment Mode"
                                                field="paymentMode"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Amount"
                                                field="totalAmountReceived"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Received By"
                                                field="receivedBy"
                                                sortKey={paymentSortKey}
                                                direction={paymentSortDirection}
                                                onSort={handlePaymentSort}
                                            />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedPayments.length === 0 ? (
                                        <EmptyRow colSpan={6} />
                                    ) : (
                                        sortedPayments.map((payment) => (
                                            <tr key={payment.paymentId}>
                                                <td>{payment.paymentId}</td>
                                                <td>{payment.statementOrderId}</td>
                                                <td>
                                                    {formatDate(payment.paymentDate)}
                                                </td>
                                                <td>{payment.paymentMode || "-"}</td>
                                                <td>
                                                    {formatCurrency(
                                                        payment.totalAmountReceived
                                                    )}
                                                </td>
                                                <td>{payment.receivedBy || "-"}</td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="mobile-statement-total-row">
                                        <td colSpan={4}>TOTAL</td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalPayments
                                            )}
                                        </td>
                                        <td></td>
                                    </tr>
                                    <tr className="mobile-statement-total-row">
                                        <td colSpan={4}>UNALLOCATED PAYMENTS</td>
                                        <td>
                                            {formatCurrency(
                                                statementData.unallocatedAmount
                                            )}
                                        </td>
                                        <td></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* PAYMENT ALLOCATIONS */}
                    <section className="mobile-statement-section">
                        <h3>Payment Allocations</h3>
                        <p className="mobile-statement-record-count">
                            {sortedAllocations.length} allocation
                            {sortedAllocations.length === 1 ? "" : "s"}
                        </p>

                        <div className="mobile-statement-table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>
                                            <SortButton
                                                label="Allocation ID"
                                                field="paymentAllocationId"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Payment ID"
                                                field="paymentId"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order ID"
                                                field="orderId"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Allocation Date"
                                                field="allocationDate"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Allocated Amount"
                                                field="allocatedAmount"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Status"
                                                field="allocationStatus"
                                                sortKey={allocationSortKey}
                                                direction={allocationSortDirection}
                                                onSort={handleAllocationSort}
                                            />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedAllocations.length === 0 ? (
                                        <EmptyRow colSpan={6} />
                                    ) : (
                                        sortedAllocations.map((allocation) => (
                                            <tr
                                                key={
                                                    allocation.paymentAllocationId
                                                }
                                            >
                                                <td>
                                                    {allocation.paymentAllocationId}
                                                </td>
                                                <td>{allocation.paymentId}</td>
                                                <td>{allocation.orderId}</td>
                                                <td>
                                                    {formatDate(
                                                        allocation.allocationDate
                                                    )}
                                                </td>
                                                <td>
                                                    {formatCurrency(
                                                        allocation.allocatedAmount
                                                    )}
                                                </td>
                                                <td>
                                                    {allocation.allocationStatus || "-"}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="mobile-statement-total-row">
                                        <td colSpan={4}>TOTAL</td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalAllocated
                                            )}
                                        </td>
                                        <td></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* OUTSTANDING BALANCE */}
                    <section className="mobile-statement-section">
                        <h3>Outstanding Balance</h3>
                        <p className="mobile-statement-record-count">
                            {sortedOutstanding.length} order
                            {sortedOutstanding.length === 1 ? "" : "s"}
                        </p>

                        <div className="mobile-statement-table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>
                                            <SortButton
                                                label="Order ID"
                                                field="orderId"
                                                sortKey={outstandingSortKey}
                                                direction={outstandingSortDirection}
                                                onSort={handleOutstandingSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Order Total"
                                                field="totalAmount"
                                                sortKey={outstandingSortKey}
                                                direction={outstandingSortDirection}
                                                onSort={handleOutstandingSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Paid Amount"
                                                field="paidAmount"
                                                sortKey={outstandingSortKey}
                                                direction={outstandingSortDirection}
                                                onSort={handleOutstandingSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Outstanding"
                                                field="balance"
                                                sortKey={outstandingSortKey}
                                                direction={outstandingSortDirection}
                                                onSort={handleOutstandingSort}
                                            />
                                        </th>
                                        <th>
                                            <SortButton
                                                label="Payment Status"
                                                field="paymentStatus"
                                                sortKey={outstandingSortKey}
                                                direction={outstandingSortDirection}
                                                onSort={handleOutstandingSort}
                                            />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedOutstanding.length === 0 ? (
                                        <EmptyRow colSpan={5} />
                                    ) : (
                                        sortedOutstanding.map((order) => (
                                            <tr key={order.orderId}>
                                                <td>{order.orderId}</td>
                                                <td>
                                                    {formatCurrency(order.totalAmount)}
                                                </td>
                                                <td>
                                                    {formatCurrency(order.paidAmount)}
                                                </td>
                                                <td>
                                                    {formatCurrency(order.balance)}
                                                </td>
                                                <td>{order.paymentStatus || "-"}</td>
                                            </tr>
                                        ))
                                    )}
                                    <tr className="mobile-statement-total-row">
                                        <td>TOTAL</td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalOrderAmount
                                            )}
                                        </td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalPaidAmount
                                            )}
                                        </td>
                                        <td>
                                            {formatCurrency(
                                                statementData.totalOutstanding
                                            )}
                                        </td>
                                        <td></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            )}

            {/* -------------------------------------------------- */}
            {/* CUSTOMER SELECTION BOTTOM SHEET */}
            {/* -------------------------------------------------- */}

            {isCustomerPickerOpen && (
                <div
                    className="mobile-customer-picker-overlay"
                    onClick={closeCustomerPicker}
                >
                    <section
                        className="mobile-customer-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="customer-picker-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-customer-picker-handle" />

                        <div className="mobile-customer-picker-header">
                            <h3 id="customer-picker-title">
                                Select Customer
                            </h3>

                            <button
                                type="button"
                                onClick={closeCustomerPicker}
                                aria-label="Close customer selection"
                            >
                                ×
                            </button>
                        </div>

                        <input
                            type="search"
                            className="mobile-customer-picker-search"
                            placeholder="Search customer..."
                            value={customerSearch}
                            onChange={(event) =>
                                setCustomerSearch(event.target.value)
                            }
                            autoComplete="off"
                        />

                        <div className="mobile-customer-picker-list">
                            {filteredCustomers.length === 0 ? (
                                <p className="mobile-customer-picker-empty">
                                    No customers found.
                                </p>
                            ) : (
                                filteredCustomers.map((customer) => {
                                    const isSelected =
                                        String(customerId) ===
                                        String(customer.customerId);

                                    return (
                                        <button
                                            key={customer.customerId}
                                            type="button"
                                            className={`mobile-customer-picker-option ${
                                                isSelected ? "selected" : ""
                                            }`}
                                            onClick={() =>
                                                handleCustomerSelect(
                                                    customer.customerId
                                                )
                                            }
                                        >
                                            <span>
                                                {customer.customerName}
                                            </span>

                                            {isSelected && (
                                                <span aria-hidden="true">
                                                    ✓
                                                </span>
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};

export default Statements;
