
import "./Dashboard.css";

function Dashboard({ onNavigate }) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const navigate = (section) => {
    if (typeof onNavigate === "function") {
      onNavigate(section);
    }
  };

  const sections = [
    {
      id: "sales",
      title: "Sales & Customer Orders",
      heading: "Build relationships. Deliver on promises.",
      description:
        "Manage customers, orders, payments and deliveries.",
      className: "mdcc-section-sales",
      actions: [
        {
          title: "Add Customer",
          description: "Register a new customer",
          icon: "👤",
          section: "customer",
        },
        {
          title: "Create Order",
          description: "Record a customer order",
          icon: "🧾",
          section: "order",
          primary: true,
        },
        {
          title: "Record Payment",
          description: "Enter a customer payment",
          icon: "₹",
          section: "payment",
        },
        {
          title: "Allocate Payment",
          description: "Link payment to an order",
          icon: "↗",
          section: "payment-allocation",
        },
        {
          title: "Create Delivery",
          description: "Manage customer deliveries",
          icon: "🚚",
          section: "delivery",
        },
        {
          title: "View Orders",
          description: "Review customer orders",
          icon: "📋",
          section: "order",
        },
      ],
    },
    {
      id: "stock",
      title: "Purchase & Stock",
      heading: "Keep materials ready. Maintain control.",
      description:
        "Manage suppliers, purchases and inventory.",
      className: "mdcc-section-stock",
      actions: [
        {
          title: "Add Supplier",
          description: "Register a supplier",
          icon: "🤝",
          section: "supplier",
        },
        {
          title: "Create Purchase",
          description: "Record a material purchase",
          icon: "🛒",
          section: "purchase",
        },
        {
          title: "Add Raw Material Stock",
          description: "Record incoming stock",
          icon: "🧱",
          section: "raw-material-stock",
          primary: true,
        },
        {
          title: "View Raw Material Stock",
          description: "Review available materials",
          icon: "📦",
          section: "raw-material-stock",
        },
        {
          title: "Manage Curing Stock",
          description: "Track blocks during curing",
          icon: "⏳",
          section: "curing-stock",
        },
        {
          title: "Finished Goods Stock",
          description: "Review ready products",
          icon: "🏗️",
          section: "finished-goods-stock",
        },
      ],
    },
    {
      id: "quick",
      title: "Quick Access",
      heading: "Everything you need. One click away.",
      description:
        "Open other frequently used business modules.",
      className: "mdcc-section-quick",
      actions: [
        {
          title: "Add Labour",
          description: "Register a labourer",
          icon: "👷",
          section: "labour",
        },
        {
          title: "Reports",
          description: "Review business reports",
          icon: "📊",
          section: "reports",
        },
        {
          title: "Customer Statements",
          description: "Review customer statements",
          icon: "📄",
          section: "statements",
        },
        {
          title: "Items Needing Attention",
          description: "Review raw material stock",
          icon: "🔎",
          section: "raw-material-stock",
        },
      ],
    },
  ];

  const renderAction = (action, key) => (
    <button
      key={key}
      type="button"
      className={`mdcc-action ${
        action.primary ? "mdcc-action-primary" : ""
      }`}
      onClick={() => navigate(action.section)}
      aria-label={`${action.title}: ${action.description}`}
    >
      <span className="mdcc-action-icon" aria-hidden="true">
        {action.icon}
      </span>

      <span className="mdcc-action-content">
        <strong>{action.title}</strong>
        <span>{action.description}</span>
      </span>

      <span className="mdcc-action-arrow" aria-hidden="true">
        →
      </span>
    </button>
  );

  return (
    <div className="page skcp-mobile-dashboard">
      {/* DASHBOARD HEADER */}
      <header className="mdcc-header">
        <div className="mdcc-header-copy">
          <p className="mdcc-eyebrow">
            SHREE KUNDODARI CEMENT PRODUCTS
          </p>

          <h1>Business Centre</h1>

          <p className="mdcc-subtitle">
            Your daily business activities, all in one place.
          </p>
        </div>

        <div className="mdcc-date">
          <span className="mdcc-date-label">Today</span>
          <strong>{today}</strong>
          <span className="mdcc-date-note">
            Hare Srinivasa Hare Venkatesha 🙏
          </span>
        </div>
      </header>

      {/* 01 - DAILY WORK */}
      <section className="mdcc-section mdcc-section-daily">
        <div className="mdcc-section-heading">
          <span className="mdcc-section-kicker">
            01 · DAILY WORK
          </span>

          <h2>Start the day. Finish the work.</h2>

          <p>
            Quick access to your two essential daily activities.
          </p>
        </div>

        <div className="mdcc-action-grid mdcc-daily-grid">
          {renderAction(
            {
              title: "Take Attendance",
              description:
                "Start the day by recording labour attendance.",
              icon: "👷",
              section: "attendance",
              primary: true,
            },
            "daily-attendance"
          )}

          {renderAction(
            {
              title: "Add Production",
              description:
                "Record the blocks produced for the day.",
              icon: "🧱",
              section: "production",
              primary: true,
            },
            "daily-production"
          )}
        </div>
      </section>

      {/* 02 - 04 BUSINESS SECTIONS */}
      {sections.map((section, index) => (
        <section
          key={section.id}
          className={`mdcc-section ${section.className}`}
        >
          <div className="mdcc-section-heading">
            <span className="mdcc-section-kicker">
              {String(index + 2).padStart(2, "0")} ·{" "}
              {section.title.toUpperCase()}
            </span>

            <h2>{section.heading}</h2>

            <p>{section.description}</p>
          </div>

          <div className="mdcc-action-grid">
            {section.actions.map((action) =>
              renderAction(
                action,
                `${section.id}-${action.title}`
              )
            )}
          </div>
        </section>
      ))}

      {/* FOOTER */}
      <footer className="mdcc-footer">
        <span>Quality first</span>
        <span>SKCP · Business Centre</span>
        <span>Every block matters</span>
      </footer>
    </div>
  );
}

export default Dashboard;
