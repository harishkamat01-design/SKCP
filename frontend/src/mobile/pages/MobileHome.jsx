
export const categories = [
  {
    id: "master-data",
    number: "01",
    title: "Master Data",
    titleKn: "ಮೂಲ ಮಾಹಿತಿ",
    description: "Customers, suppliers and resources",
    descriptionKn: "ಗ್ರಾಹಕರು, ಪೂರೈಕೆದಾರರು ಮತ್ತು ಸಂಪನ್ಮೂಲಗಳು",
    className: "master",
    modules: [
      ["Customers", "customer"],
      ["Suppliers", "supplier"],
      ["Products", "product"],
      ["Raw Materials", "raw-material"],
      ["Labour", "labour"],
      ["Assets", "asset"],
    ],
  },
  {
    id: "operations",
    number: "02",
    title: "Operations",
    titleKn: "ಕಾರ್ಯಾಚರಣೆಗಳು",
    description: "Daily business activities",
    descriptionKn: "ದೈನಂದಿನ ವ್ಯವಹಾರ ಚಟುವಟಿಕೆಗಳು",
    className: "operations",
    modules: [
      ["Attendance", "attendance"],
      ["Purchases", "purchase"],
      ["Production", "production"],
    ],
  },
  {
    id: "inventory",
    number: "03",
    title: "Inventory",
    titleKn: "ದಾಸ್ತಾನು",
    description: "Monitor available stock",
    descriptionKn: "ಲಭ್ಯವಿರುವ ಸಂಗ್ರಹವನ್ನು ಪರಿಶೀಲಿಸಿ",
    className: "inventory",
    modules: [
      ["Raw Material Stock", "raw-material-stock"],
      ["Curing Stock", "curing-stock"],
      ["Finished Goods Stock", "finished-goods-stock"],
    ],
  },
  {
    id: "sales",
    number: "04",
    title: "Sales",
    titleKn: "ಮಾರಾಟ",
    description: "Orders and deliveries",
    descriptionKn: "ಆರ್ಡರ್‌ಗಳು ಮತ್ತು ವಿತರಣೆಗಳು",
    className: "sales",
    modules: [
      ["Orders", "order"],
      ["Deliveries", "delivery"],
    ],
  },
  {
    id: "finance",
    number: "05",
    title: "Finance",
    titleKn: "ಹಣಕಾಸು",
    description: "Payments and allocations",
    descriptionKn: "ಪಾವತಿಗಳು ಮತ್ತು ಹಂಚಿಕೆಗಳು",
    className: "finance",
    modules: [
      ["Payments", "payment"],
      ["Payment Allocation", "payment-allocation"],
    ],
  },
  {
    id: "application",
    number: "06",
    title: "Application",
    titleKn: "ಅಪ್ಲಿಕೇಶನ್",
    description: "Reports and application settings",
    descriptionKn: "ವರದಿಗಳು ಮತ್ತು ಅಪ್ಲಿಕೇಶನ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    className: "application",
    modules: [
      ["Dashboard", "dashboard"],
      ["SKCP Reports", "reports"],
      ["Statements", "statements"],
      ["Settings", "settings"],
      ["About Us", "about-us"],
    ],
  },
];

// Legacy shared component.
// Desktop no longer displays the old Mobile Home content.
// Mobile uses MobilePortalHome.jsx.
function MobileHome() {
  return null;
}

export default MobileHome;
