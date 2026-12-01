import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { apiGet } from "../../../services/api";
import "./Reports.css";

const PAGE_SIZE = 10;

const REPORT_OPTIONS = [
  ["sales", "Sales Report"],
  ["production", "Production Report"],
  ["payment", "Payment Report"],
  ["attendance", "Attendance Report"],
  ["inventory", "Inventory Report"],
  ["upcomingDeliveries", "Upcoming Deliveries"],
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const number = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const dateLabel = (value) => {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const pdfDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return [
    String(date.getDate()).padStart(2, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    date.getFullYear(),
  ].join("-");
};

const withinDateRange = (date, fromDate, toDate) => {
  if (!date) return false;
  const value = String(date).slice(0, 10);
  if (fromDate && value < fromDate) return false;
  if (toDate && value > toDate) return false;
  return true;
};

const getCustomerName = (customers, customerId) =>
  customers.find((item) => item.customerId === customerId)?.customerName ||
  `Customer #${customerId ?? "-"}`;

const getProduct = (products, productId) =>
  products.find((item) => item.productId === productId);

function ReportTable({ title, description, columns, rows, emptyMessage }) {
  const [sortKey, setSortKey] = useState("");
  const [sortDirection, setSortDirection] = useState("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;

    return [...rows].sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];

      let result;
      if (
        left !== "" &&
        right !== "" &&
        left !== null &&
        right !== null &&
        Number.isFinite(Number(left)) &&
        Number.isFinite(Number(right))
      ) {
        result = Number(left) - Number(right);
      } else {
        result = String(left ?? "").localeCompare(
          String(right ?? ""),
          "en",
          { numeric: true, sensitivity: "base" }
        );
      }

      return sortDirection === "asc" ? result : -result;
    });
  }, [rows, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sortedRows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  useEffect(() => {
    setPage(1);
  }, [rows, pageSize]);

  return (
    <section className="mobile-reports-card">
      <div className="mobile-reports-section-heading">
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
        <span className="mobile-reports-record-count">
          {number(rows.length)} records
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mobile-reports-empty">{emptyMessage || "No records available."}</div>
      ) : (
        <>
          <div className="mobile-reports-table-wrap">
            <table className="mobile-reports-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>
                      {column.sortable === false ? (
                        column.label
                      ) : (
                        <button
                          type="button"
                          className="mobile-reports-sort"
                          onClick={() => handleSort(column.key)}
                        >
                          {column.label}
                          {sortKey === column.key
                            ? sortDirection === "asc" ? " ↑" : " ↓"
                            : ""}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row, index) => (
                  <tr key={row.id ?? row.orderItemId ?? row.paymentId ??
                    row.attendanceId ?? row.finishedGoodsStockId ??
                    row.rawMaterialStockId ?? `${currentPage}-${index}`}>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {column.render
                          ? column.render(row)
                          : row[column.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-reports-pagination">
            <span>
              {number((currentPage - 1) * pageSize + 1)}–
              {number(Math.min(currentPage * pageSize, sortedRows.length))}
              {" "}of {number(sortedRows.length)}
            </span>

            <label>
              Rows
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>

            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              Previous
            </button>
            <span className="mobile-reports-page-number">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function SummaryCards({ items }) {
  return (
    <section className="mobile-reports-summary">
      <h3>Report Summary</h3>
      <div className="mobile-reports-kpi-grid">
        {items.map(([label, value]) => (
          <div className="mobile-reports-kpi" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function createPdf(title, period, rows, filename) {
  const doc = new jsPDF({ orientation: "landscape" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = 12;
  const right = pageWidth - 12;
  let y = 18;

  const addPageIfNeeded = (height = 12) => {
    if (y + height > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const writeLine = (value, options = {}) => {
    addPageIfNeeded(options.height || 8);
    doc.setFontSize(options.size || 8);
    doc.setFont("helvetica", options.bold ? "bold" : "normal");
    doc.text(String(value ?? "-").slice(0, options.maxLength || 100), left, y);
    y += options.height || 7;
  };

  doc.setFontSize(17);
  doc.setFont("helvetica", "bold");
  doc.text("Shree Kundodari Cement Products", left, y);
  doc.setFontSize(10);
  doc.text(title.toUpperCase(), right, y, { align: "right" });
  y += 9;
  doc.line(left, y, right, y);
  y += 9;

  writeLine(`Report Period: ${period}`, { size: 9, height: 9 });
  writeLine(`Total Records: ${rows.length}`, { size: 9, height: 10 });

  rows.forEach((row, index) => {
    const line = Object.entries(row)
      .map(([key, value]) => `${key}: ${value ?? "-"}`)
      .join(" | ");
    writeLine(`${index + 1}. ${line}`, { size: 7, height: 7, maxLength: 240 });
  });

  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("SKCP - Kumta - 581343, Karnataka", pageWidth / 2, pageHeight - 9, {
      align: "center",
    });
    doc.text(`Page ${page} of ${totalPages}`, right, pageHeight - 9, {
      align: "right",
    });
  }

  doc.save(filename);
}

function Reports() {
  const [reportType, setReportType] = useState("sales");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentAllocations, setPaymentAllocations] = useState([]);
  const [productions, setProductions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [finishedGoodsStock, setFinishedGoodsStock] = useState([]);
  const [rawMaterialStock, setRawMaterialStock] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadReportData = async () => {
      try {
        setLoading(true);
        setError("");

        const results = await Promise.all([
          apiGet("/api/orders"),
          apiGet("/api/order-items"),
          apiGet("/api/customers"),
          apiGet("/api/payments"),
          apiGet("/api/payment-allocations"),
          apiGet("/api/productions"),
          apiGet("/api/attendance"),
          apiGet("/api/finished-goods-stock"),
          apiGet("/api/raw-material-stock"),
          apiGet("/api/deliveries"),
          apiGet("/api/products"),
        ]);

        if (!mounted) return;

        const setters = [
          setOrders,
          setOrderItems,
          setCustomers,
          setPayments,
          setPaymentAllocations,
          setProductions,
          setAttendance,
          setFinishedGoodsStock,
          setRawMaterialStock,
          setDeliveries,
          setProducts,
        ];

        results.forEach((result, index) => {
          setters[index](result?.data || []);
        });
      } catch (err) {
        if (mounted) {
          console.error("Failed to load report data:", err);
          setError(err.message || "Failed to load report data.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadReportData();
    return () => {
      mounted = false;
    };
  }, []);

  const activeOrders = useMemo(
    () => orders.filter((order) => order.orderStatus !== "CANCELLED"),
    [orders]
  );

  const salesReport = useMemo(() => {
    const filteredOrders = activeOrders.filter((order) =>
      withinDateRange(order.orderDate, fromDate, toDate)
    );
    const orderMap = new Map(filteredOrders.map((order) => [order.orderId, order]));

    const rows = orderItems
      .filter((item) => orderMap.has(item.orderId))
      .map((item) => {
        const order = orderMap.get(item.orderId);
        const quantity = Number(item.orderedQuantity) || 0;
        const unitPrice = Number(item.unitSellingPrice) || 0;

        return {
          ...item,
          orderDate: order?.orderDate || "",
          customerId: order?.customerId ?? null,
          customerName: getCustomerName(customers, order?.customerId),
          quantity,
          unitPrice,
          salesValue: quantity * unitPrice,
        };
      });

    return {
      rows,
      salesValue: rows.reduce((sum, row) => sum + row.salesValue, 0),
      unitsSold: rows.reduce((sum, row) => sum + row.quantity, 0),
      orderCount: filteredOrders.length,
    };
  }, [activeOrders, orderItems, customers, fromDate, toDate]);

  const productionReport = useMemo(() => {
    const rows = productions
      .filter((item) =>
        item.status === "COMPLETED" &&
        withinDateRange(item.productionDate, fromDate, toDate)
      )
      .map((item) => ({
        ...item,
        quantityProduced: Number(item.quantityProduced) || 0,
        totalCementBags: Number(item.totalCementBags) || 0,
      }));

    const totalProduction = rows.reduce((sum, row) => sum + row.quantityProduced, 0);
    const totalCementBags = rows.reduce((sum, row) => sum + row.totalCementBags, 0);

    return {
      rows,
      totalProduction,
      totalCementBags,
      recordCount: rows.length,
      averageProduction: rows.length ? totalProduction / rows.length : 0,
    };
  }, [productions, fromDate, toDate]);

  const paymentReport = useMemo(() => {
    const activePayments = payments.filter((payment) =>
      payment.recordStatus === "ACTIVE" &&
      withinDateRange(payment.paymentDate, fromDate, toDate)
    );
    const activeIds = new Set(activePayments.map((payment) => payment.paymentId));
    const allocationMap = new Map();

    paymentAllocations
      .filter((allocation) =>
        allocation.recordStatus === "ACTIVE" && activeIds.has(allocation.paymentId)
      )
      .forEach((allocation) => {
        allocationMap.set(
          allocation.paymentId,
          (allocationMap.get(allocation.paymentId) || 0) +
            (Number(allocation.allocatedAmount) || 0)
        );
      });

    const rows = activePayments
      .map((payment) => {
        const amountReceived = Number(payment.totalAmountReceived) || 0;
        const allocatedAmount = allocationMap.get(payment.paymentId) || 0;

        return {
          ...payment,
          customerName: getCustomerName(customers, payment.customerId),
          amountReceived,
          allocatedAmount,
          unallocatedAmount: Math.max(0, amountReceived - allocatedAmount),
        };
      })
      .sort((a, b) => String(b.paymentDate).localeCompare(String(a.paymentDate)));

    return {
      rows,
      totalPaymentsReceived: rows.reduce((sum, row) => sum + row.amountReceived, 0),
      totalAllocatedAmount: rows.reduce((sum, row) => sum + row.allocatedAmount, 0),
      totalUnallocatedAmount: rows.reduce((sum, row) => sum + row.unallocatedAmount, 0),
      transactionCount: rows.length,
    };
  }, [payments, paymentAllocations, customers, fromDate, toDate]);

  const attendanceReport = useMemo(() => {
    const rows = attendance
      .filter((record) =>
        record.status === "ACTIVE" &&
        withinDateRange(record.attendanceDate, fromDate, toDate)
      )
      .map((record) => ({
        ...record,
        dailyRate: Number(record.dailyRate) || 0,
        dailyAmount: Number(record.dailyAmount) || 0,
      }))
      .sort((a, b) =>
        String(b.attendanceDate).localeCompare(String(a.attendanceDate))
      );

    const countStatus = (status) =>
      rows.filter((row) => row.attendanceStatus === status).length;

    return {
      rows,
      totalAttendanceRecords: rows.length,
      presentDays: countStatus("PRESENT"),
      halfDays: countStatus("HALF_DAY"),
      absentDays: countStatus("ABSENT"),
      leaveDays: countStatus("LEAVE"),
      totalAttendanceAmount: rows.reduce((sum, row) => sum + row.dailyAmount, 0),
    };
  }, [attendance, fromDate, toDate]);

  const inventoryReport = useMemo(() => {
    const finishedGoodsRows = finishedGoodsStock
      .filter((stock) => stock.status !== "INACTIVE")
      .map((stock) => ({
        ...stock,
        currentStock: Number(stock.currentStockLevel) || 0,
        minimumStock: Number(stock.minimumStockLevel) || 0,
      }))
      .sort((a, b) =>
        String(a.finishedGoodsStockId).localeCompare(String(b.finishedGoodsStockId))
      );

    const rawMaterialRows = rawMaterialStock
      .filter((stock) => stock.recordStatus === "ACTIVE")
      .map((stock) => ({
        ...stock,
        currentStock: Number(stock.currentStockLevel) || 0,
        minimumStock: Number(stock.minimumStockLevel) || 0,
      }))
      .sort((a, b) =>
        String(a.rawMaterialStockId).localeCompare(String(b.rawMaterialStockId))
      );

    const finishedGoodsLowStock = finishedGoodsRows.filter(
      (row) => row.status === "LOW_STOCK"
    ).length;
    const rawMaterialLowStock = rawMaterialRows.filter(
      (row) => row.stockStatus === "LOW_STOCK"
    ).length;

    return {
      finishedGoodsRows,
      rawMaterialRows,
      totalFinishedGoods: finishedGoodsRows.reduce(
        (sum, row) => sum + row.currentStock, 0
      ),
      finishedGoodsCount: finishedGoodsRows.length,
      rawMaterialCount: rawMaterialRows.length,
      finishedGoodsLowStock,
      rawMaterialLowStock,
      totalLowStockItems: finishedGoodsLowStock + rawMaterialLowStock,
    };
  }, [finishedGoodsStock, rawMaterialStock]);

  const upcomingDeliveriesReport = useMemo(() => {
    const activeOrdersMap = new Map(
      activeOrders.map((order) => [order.orderId, order])
    );

    const applicableDeliveries = deliveries.filter((delivery) =>
      delivery.deliveryStatus !== "DELIVERED" &&
      delivery.deliveryStatus !== "CANCELLED" &&
      activeOrdersMap.has(delivery.orderId) &&
      withinDateRange(delivery.deliveryDate, fromDate, toDate)
    );

    const deliveryMap = new Map();
    applicableDeliveries.forEach((delivery) => {
      const existing = deliveryMap.get(delivery.orderId) || [];
      existing.push(delivery);
      deliveryMap.set(delivery.orderId, existing);
    });

    const stockMap = new Map();
    finishedGoodsStock
      .filter((stock) => stock.status !== "INACTIVE")
      .forEach((stock) => {
        stockMap.set(stock.productId, Number(stock.currentStockLevel) || 0);
      });

    const rows = [];

    orderItems.forEach((item) => {
      const order = activeOrdersMap.get(item.orderId);
      if (!order) return;

      const itemDeliveries = deliveryMap.get(item.orderId) || [];
      if (!itemDeliveries.length) return;

      const product = getProduct(products, item.productId);
      const requiredQuantity = Number(item.orderedQuantity) || 0;
      const currentStock = stockMap.get(item.productId) || 0;

      const deliveryDates = [
        ...new Set(itemDeliveries.map((item) => item.deliveryDate).filter(Boolean)),
      ].sort();

      const deliveryStatuses = [
        ...new Set(itemDeliveries.map((item) => item.deliveryStatus).filter(Boolean)),
      ];

      rows.push({
        ...item,
        deliveryDate: deliveryDates.join(", "),
        deliveryDateSort: deliveryDates[0] || "",
        customerName: getCustomerName(customers, order.customerId),
        productName: product?.productName || `Product #${item.productId}`,
        productSize: product?.size || "-",
        requiredQuantity,
        availableStock: currentStock,
        productionRequired: Math.max(0, requiredQuantity - currentStock),
        deliveryStatus: deliveryStatuses.length === 1
          ? deliveryStatuses[0]
          : deliveryStatuses.join(" / "),
        tripCount: itemDeliveries.length,
        totalTrips: Math.max(
          ...itemDeliveries.map((delivery) => Number(delivery.totalTrips) || 1),
          1
        ),
      });
    });

    rows.sort((a, b) =>
      String(a.deliveryDateSort).localeCompare(String(b.deliveryDateSort)) ||
      Number(a.orderId) - Number(b.orderId) ||
      Number(a.productId) - Number(b.productId)
    );

    const productionSummaryMap = new Map();
    rows.forEach((row) => {
      const existing = productionSummaryMap.get(row.productId) || {
        productId: row.productId,
        productSize: row.productSize,
        requiredQuantity: 0,
        availableStock: row.availableStock,
      };
      existing.requiredQuantity += row.requiredQuantity;
      productionSummaryMap.set(row.productId, existing);
    });

    const productionSummary = [...productionSummaryMap.values()]
      .map((item) => ({
        ...item,
        productionRequired: Math.max(
          0,
          item.requiredQuantity - item.availableStock
        ),
      }))
      .sort((a, b) =>
        String(a.productSize).localeCompare(String(b.productSize), "en", {
          numeric: true,
        })
      );

    return {
      rows,
      productionSummary,
      productionSummaryTotals: {
        requiredQuantity: productionSummary.reduce(
          (sum, row) => sum + row.requiredQuantity, 0
        ),
        availableStock: productionSummary.reduce(
          (sum, row) => sum + row.availableStock, 0
        ),
        productionRequired: productionSummary.reduce(
          (sum, row) => sum + row.productionRequired, 0
        ),
      },
      totalRequiredQuantity: rows.reduce(
        (sum, row) => sum + row.requiredQuantity, 0
      ),
      totalProductionRequired: rows.reduce(
        (sum, row) => sum + row.productionRequired, 0
      ),
      totalDeliveryOrders: new Set(rows.map((row) => row.orderId)).size,
      deliveryRecordCount: applicableDeliveries.length,
    };
  }, [
    activeOrders,
    deliveries,
    finishedGoodsStock,
    orderItems,
    products,
    customers,
    fromDate,
    toDate,
  ]);

  const periodText = fromDate && toDate
    ? `${pdfDate(fromDate)} - ${pdfDate(toDate)}`
    : fromDate
      ? pdfDate(fromDate)
      : toDate
        ? pdfDate(toDate)
        : "All Dates";

  const downloadPdf = () => {
    const fromPart = fromDate ? pdfDate(fromDate) : "All";
    const toPart = toDate ? pdfDate(toDate) : "Dates";
    const suffix = `${fromPart}-to-${toPart}`;

    if (reportType === "sales") {
      createPdf(
        "Sales Report",
        periodText,
        salesReport.rows.map((row) => ({
          Date: pdfDate(row.orderDate),
          Order: row.orderId,
          Customer: row.customerName,
          Product: row.productId,
          Quantity: row.quantity,
          UnitPrice: currency(row.unitPrice),
          SalesValue: currency(row.salesValue),
        })),
        `SKCP-Sales-Report-${suffix}.pdf`
      );
    } else if (reportType === "payment") {
      createPdf(
        "Payment Report",
        periodText,
        paymentReport.rows.map((row) => ({
          Date: pdfDate(row.paymentDate),
          Payment: row.paymentId,
          Customer: row.customerName,
          Mode: row.paymentMode,
          Received: currency(row.amountReceived),
          Allocated: currency(row.allocatedAmount),
          Unallocated: currency(row.unallocatedAmount),
          Status: row.recordStatus,
        })),
        `SKCP-Payment-Report-${suffix}.pdf`
      );
    } else if (reportType === "attendance") {
      createPdf(
        "Attendance Report",
        periodText,
        attendanceReport.rows.map((row) => ({
          Date: pdfDate(row.attendanceDate),
          ID: row.attendanceId,
          Labour: row.labourName || `Labour #${row.labourId}`,
          Attendance: row.attendanceStatus,
          DailyRate: currency(row.dailyRate),
          Amount: currency(row.dailyAmount),
          LeaveReason: row.leaveReason,
          Remarks: row.remarks,
          Status: row.status,
        })),
        `SKCP-Attendance-Report-${suffix}.pdf`
      );
    } else if (reportType === "inventory") {
      const rows = [
        ...inventoryReport.finishedGoodsRows.map((row) => ({
          Type: "Finished Goods",
          ID: row.finishedGoodsStockId,
          Product: row.productId,
          CurrentStock: row.currentStock,
          Minimum: row.minimumStock,
          Status: row.status,
        })),
        ...inventoryReport.rawMaterialRows.map((row) => ({
          Type: "Raw Material",
          ID: row.rawMaterialStockId,
          Material: row.rawMaterialName || row.rawMaterialId,
          Unit: row.rawMaterialUnit,
          CurrentStock: row.currentStock,
          Minimum: row.minimumStock,
          Status: row.stockStatus,
        })),
      ];
      createPdf("Inventory Report", periodText, rows, `SKCP-Inventory-Report-${suffix}.pdf`);
    } else if (reportType === "upcomingDeliveries") {
      createPdf(
        "Upcoming Deliveries",
        periodText,
        upcomingDeliveriesReport.rows.map((row) => ({
          DeliveryDate: row.deliveryDate,
          Order: row.orderId,
          Customer: row.customerName,
          Product: row.productName,
          Size: row.productSize,
          Required: row.requiredQuantity,
          Available: row.availableStock,
          ProductionRequired: row.productionRequired,
          Status: row.deliveryStatus,
        })),
        `SKCP-Upcoming-Deliveries-${suffix}.pdf`
      );
    }
  };

  const salesColumns = [
    { key: "orderDate", label: "Order Date", render: (row) => dateLabel(row.orderDate) },
    { key: "orderId", label: "Order ID", render: (row) => `#${row.orderId}` },
    { key: "customerName", label: "Customer" },
    { key: "productId", label: "Product ID" },
    { key: "quantity", label: "Quantity", render: (row) => number(row.quantity) },
    { key: "unitPrice", label: "Unit Price", render: (row) => currency(row.unitPrice) },
    { key: "salesValue", label: "Sales Value", render: (row) => currency(row.salesValue) },
  ];

  const productionColumns = [
    { key: "productionDate", label: "Date", render: (row) => dateLabel(row.productionDate) },
    { key: "productionId", label: "Production ID" },
    { key: "productId", label: "Product ID" },
    { key: "quantityProduced", label: "Quantity", render: (row) => number(row.quantityProduced) },
    { key: "totalCementBags", label: "Cement Bags", render: (row) => number(row.totalCementBags) },
    { key: "status", label: "Status" },
  ];

  const paymentColumns = [
    { key: "paymentDate", label: "Date", render: (row) => dateLabel(row.paymentDate) },
    { key: "paymentId", label: "Payment ID" },
    { key: "customerName", label: "Customer" },
    { key: "paymentMode", label: "Mode" },
    { key: "amountReceived", label: "Received", render: (row) => currency(row.amountReceived) },
    { key: "allocatedAmount", label: "Allocated", render: (row) => currency(row.allocatedAmount) },
    { key: "unallocatedAmount", label: "Unallocated", render: (row) => currency(row.unallocatedAmount) },
    { key: "recordStatus", label: "Status" },
  ];

  const attendanceColumns = [
    { key: "attendanceDate", label: "Date", render: (row) => dateLabel(row.attendanceDate) },
    { key: "attendanceId", label: "Attendance ID" },
    { key: "labourName", label: "Labour", render: (row) => row.labourName || `Labour #${row.labourId}` },
    { key: "attendanceStatus", label: "Attendance" },
    { key: "dailyRate", label: "Daily Rate", render: (row) => currency(row.dailyRate) },
    { key: "dailyAmount", label: "Amount", render: (row) => currency(row.dailyAmount) },
    { key: "leaveReason", label: "Leave Reason" },
    { key: "remarks", label: "Remarks" },
    { key: "status", label: "Record Status" },
  ];

  const finishedGoodsColumns = [
    { key: "finishedGoodsStockId", label: "Stock ID" },
    { key: "productId", label: "Product ID" },
    { key: "currentStock", label: "Current Stock", render: (row) => number(row.currentStock) },
    { key: "minimumStock", label: "Minimum Stock", render: (row) => number(row.minimumStock) },
    { key: "status", label: "Status" },
    { key: "lastUpdatedDate", label: "Last Updated", render: (row) => dateLabel(row.lastUpdatedDate) },
    { key: "notes", label: "Notes" },
  ];

  const rawMaterialColumns = [
    { key: "rawMaterialStockId", label: "Stock ID" },
    { key: "rawMaterialName", label: "Raw Material", render: (row) => row.rawMaterialName || `Raw Material #${row.rawMaterialId}` },
    { key: "rawMaterialUnit", label: "Unit" },
    { key: "currentStock", label: "Current Stock", render: (row) => number(row.currentStock) },
    { key: "minimumStock", label: "Minimum Stock", render: (row) => number(row.minimumStock) },
    { key: "stockStatus", label: "Status" },
  ];

  const deliveryColumns = [
    { key: "deliveryDateSort", label: "Delivery Date", render: (row) => row.deliveryDate.split(", ").map(dateLabel).join(", ") },
    { key: "orderId", label: "Order ID" },
    { key: "customerName", label: "Customer" },
    { key: "productName", label: "Product" },
    { key: "productSize", label: "Size" },
    { key: "requiredQuantity", label: "Required", render: (row) => number(row.requiredQuantity) },
    { key: "availableStock", label: "Available", render: (row) => number(row.availableStock) },
    { key: "productionRequired", label: "Production Required", render: (row) => number(row.productionRequired) },
    { key: "deliveryStatus", label: "Delivery Status" },
  ];

  const showPdf = ["sales", "payment", "attendance", "inventory", "upcomingDeliveries"].includes(reportType);

  return (
    <main className="mobile-reports-page">
      <section className="mobile-reports-header">
        <div>
          <span className="mobile-reports-eyebrow">SKCP BUSINESS REPORTS</span>
          <h2>Reports</h2>
          <p>Review business activity using the selected date range.</p>
        </div>
      </section>

      <section className="mobile-reports-filters">
        <label>
          Report Type
          <select value={reportType} onChange={(event) => setReportType(event.target.value)}>
            {REPORT_OPTIONS.map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </label>

        <div className="mobile-reports-date-grid">
          <label>
            From Date
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </label>
          <label>
            To Date
            <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </label>
        </div>

        <div className="mobile-reports-filter-actions">
          <button type="button" className="mobile-reports-clear" onClick={() => {
            setFromDate("");
            setToDate("");
          }}>
            Clear Dates
          </button>
          {showPdf && (
            <button type="button" className="mobile-reports-download" onClick={downloadPdf}>
              Download PDF
            </button>
          )}
        </div>
        <p className="mobile-reports-period">Report Period: {periodText}</p>
      </section>

      {loading && <div className="mobile-reports-message">Loading report data...</div>}
      {error && <div className="mobile-reports-error">{error}</div>}

      {!loading && !error && (
        <>
          {reportType === "sales" && (
            <>
              <SummaryCards items={[
                ["Total Sales", currency(salesReport.salesValue)],
                ["Units Sold", number(salesReport.unitsSold)],
                ["Orders", number(salesReport.orderCount)],
                ["Sales Records", number(salesReport.rows.length)],
              ]} />
              <ReportTable title="Sales Details" columns={salesColumns} rows={salesReport.rows} />
            </>
          )}

          {reportType === "production" && (
            <>
              <SummaryCards items={[
                ["Total Production", number(productionReport.totalProduction)],
                ["Cement Bags", number(productionReport.totalCementBags)],
                ["Production Records", number(productionReport.recordCount)],
                ["Average Production", number(productionReport.averageProduction.toFixed(2))],
              ]} />
              <ReportTable title="Production Details" columns={productionColumns} rows={productionReport.rows} />
            </>
          )}

          {reportType === "payment" && (
            <>
              <SummaryCards items={[
                ["Payments Received", currency(paymentReport.totalPaymentsReceived)],
                ["Allocated Amount", currency(paymentReport.totalAllocatedAmount)],
                ["Unallocated Amount", currency(paymentReport.totalUnallocatedAmount)],
                ["Transactions", number(paymentReport.transactionCount)],
              ]} />
              <ReportTable title="Payment Details" columns={paymentColumns} rows={paymentReport.rows} />
            </>
          )}

          {reportType === "attendance" && (
            <>
              <SummaryCards items={[
                ["Total Records", number(attendanceReport.totalAttendanceRecords)],
                ["Present Days", number(attendanceReport.presentDays)],
                ["Half Days", number(attendanceReport.halfDays)],
                ["Absent Days", number(attendanceReport.absentDays)],
                ["Leave Days", number(attendanceReport.leaveDays)],
                ["Attendance Amount", currency(attendanceReport.totalAttendanceAmount)],
              ]} />
              <ReportTable title="Attendance Details" columns={attendanceColumns} rows={attendanceReport.rows} />
            </>
          )}

          {reportType === "upcomingDeliveries" && (
            <>
              <SummaryCards items={[
                ["Delivery Orders", number(upcomingDeliveriesReport.totalDeliveryOrders)],
                ["Delivery Records", number(upcomingDeliveriesReport.deliveryRecordCount)],
                ["Required Quantity", number(upcomingDeliveriesReport.totalRequiredQuantity)],
                ["Production Required", number(upcomingDeliveriesReport.totalProductionRequired)],
              ]} />

              <ReportTable
                title="Production Summary by Size"
                description="Production requirement based on upcoming deliveries and available stock."
                columns={[
                  { key: "productSize", label: "Size" },
                  { key: "requiredQuantity", label: "Required", render: (row) => number(row.requiredQuantity) },
                  { key: "availableStock", label: "Available Stock", render: (row) => number(row.availableStock) },
                  { key: "productionRequired", label: "Production Required", render: (row) => number(row.productionRequired) },
                ]}
                rows={upcomingDeliveriesReport.productionSummary}
              />

              <ReportTable
                title="Upcoming Delivery Details"
                columns={deliveryColumns}
                rows={upcomingDeliveriesReport.rows}
              />
            </>
          )}

          {reportType === "inventory" && (
            <>
              <SummaryCards items={[
                ["Finished Goods Records", number(inventoryReport.finishedGoodsCount)],
                ["Raw Material Records", number(inventoryReport.rawMaterialCount)],
                ["Finished Goods Stock", number(inventoryReport.totalFinishedGoods)],
                ["Low Stock Items", number(inventoryReport.totalLowStockItems)],
              ]} />
              <ReportTable
                title="Finished Goods Inventory"
                description="Current finished goods stock by product."
                columns={finishedGoodsColumns}
                rows={inventoryReport.finishedGoodsRows}
              />
              <ReportTable
                title="Raw Material Inventory"
                description="Current raw material stock by material and unit."
                columns={rawMaterialColumns}
                rows={inventoryReport.rawMaterialRows}
              />
            </>
          )}
        </>
      )}
    </main>
  );
}

export default Reports;