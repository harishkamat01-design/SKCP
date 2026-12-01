
import { useEffect, useState } from "react";
import Login from "../components/auth/Login";
import MobileLayout from "./components/layout/MobileLayout";
import MobilePortalHome, { categories } from "./pages/MobilePortalHome";

import CustomerModule from "./modules/customer/CustomerModule";
import SupplierModule from "./modules/supplier/SupplierModule";
import ProductModule from "./modules/product/ProductModule";
import RawMaterialModule from "./modules/rawmaterial/RawMaterialModule";
import LabourModule from "./modules/labour/LabourModule";
import AssetModule from "./modules/asset/AssetModule";
import AttendanceModule from "./modules/attendance/AttendanceModule";
import PurchaseModule from "./modules/purchase/PurchaseModule";
import ProductionModule from "./modules/production/ProductionModule";
import RawMaterialStockModule from "./modules/rawmaterialstock/RawMaterialStockModule";
import CuringStockModule from "./modules/curingstock/CuringStockModule";
import FinishedGoodsStockModule from "./modules/finishedgoodsstock/FinishedGoodsStockModule";
import OrdersModule from "./modules/orders/OrdersModule";
import DeliveryModule from "./modules/delivery/DeliveryModule";
import PaymentModule from "./modules/payment/PaymentModule";
import PaymentAllocationModule from "./modules/paymentallocation/PaymentAllocationModule";

import Dashboard from "./modules/dashboard/Dashboard";
import Settings from "./modules/settings/Settings";
import AboutUs from "./modules/aboutus/AboutUs";
import Reports from "./modules/reports/Reports";
import Statements from "./modules/statements/Statements";

import "./styles/MobileApp.css";

const SECTION_TITLES = {
  dashboard: "Dashboard",
  settings: "Settings",
  reports: "SKCP Reports",
  statements: "Statements",
  "about-us": "About Us",
};

function getUserProfile() {
  const username = (sessionStorage.getItem("skcp_user") || "").trim();
  const role = (sessionStorage.getItem("skcp_role") || "")
    .trim()
    .toUpperCase();

  const normalizedUsername = username.toLowerCase();

  const profiles = {
    PRODUCTION_MANAGER: {
      name: "Rekha Kamat",
      designation: "Production Manager",
      image: "/assets/Rekha Kamat.png",
      roleLabel: "Production Manager",
    },
    B2B: {
      name: "Ravi Kamat",
      designation: "Sales Executive, B2B Sales & Orders",
      image: "/assets/Ravi Kamat.png",
      roleLabel: "B2B",
    },
    STORE_MANAGER: {
      name: "Sunidhi Kamat",
      designation: "Store Manager",
      image: "/assets/Sunidhi Kamat.png",
      roleLabel: "Store Manager",
    },
    LOGISTICS: {
      name: "Harish Kamat",
      designation: "Logistics",
      image: "/assets/Harish Kamat.png",
      roleLabel: "Logistics",
    },
  };

  if (role === "ADMIN") {
    if (normalizedUsername.includes("padma")) {
      return {
        name: "Padma Pandurang Kamat",
        designation: "Proprietor, Founder & Director",
        image: "/assets/Padma Pandurang Kamat.png",
        roleLabel: "Admin",
      };
    }

    return {
      name: "Pandurang Timmappa Kamat",
      designation: "Proprietor, Founder & Director",
      image: "/assets/Pandurang Timmappa Kamat.png",
      roleLabel: "Admin",
    };
  }

  return (
    profiles[role] || {
      name: username || "SKCP User",
      designation: "SKCP Team",
      image: "/assets/skcp-logo.png",
      roleLabel: role || "User",
    }
  );
}

function MobileApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => Boolean(sessionStorage.getItem("skcp_token"))
  );

  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("skcp_theme") === "dark"
  );

  const [currentLang, setCurrentLang] = useState("en");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const theme = isDark ? "dark" : "light";

    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("skcp_theme", theme);
  }, [isDark]);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("skcp_token");
    sessionStorage.removeItem("skcp_user");
    sessionStorage.removeItem("skcp_role");
    sessionStorage.removeItem("skcp_user_id");

    setSelectedCategory(null);
    setSelectedSection(null);
    setIsDrawerOpen(false);
    setIsAuthenticated(false);
  };

  const handleSelectCategory = (categoryId) => {
    setSelectedCategory(categoryId);
    setSelectedSection(null);
    setIsDrawerOpen(false);
  };

  const handleNavigate = (section) => {
    const matchingCategory = categories.find((category) =>
      category.modules.some(([, moduleId]) => moduleId === section)
    );

    setSelectedCategory(matchingCategory?.id ?? null);
    setSelectedSection(section);
    setIsDrawerOpen(false);
  };

  const handleBack = () => {
    if (selectedSection) {
      setSelectedSection(null);
      return;
    }

    setSelectedCategory(null);
    setIsDrawerOpen(false);
  };

  const handleGoHome = () => {
    setSelectedCategory(null);
    setSelectedSection(null);
    setIsDrawerOpen(false);
  };

  const activeCategory = categories.find(
    (category) => category.id === selectedCategory
  );

  const activeModule = activeCategory?.modules.find(
    ([, moduleId]) => moduleId === selectedSection
  );

  const isHome = !selectedCategory && !selectedSection;

  const pageTitle = selectedSection
    ? activeModule?.[0] ??
      SECTION_TITLES[selectedSection] ??
      "Mobile Module"
    : activeCategory?.title ?? "SKCP Mobile";

  const pageSubtitle = selectedSection
    ? activeCategory?.title ?? "Application"
    : activeCategory
      ? "Select a module"
      : "Business Management";

  const showPageNavigation = Boolean(
    selectedCategory || selectedSection
  );

  const userProfile = getUserProfile();

  return (
    <div className={`mobile-app${isDark ? " dark app" : ""}`}>
      {!isAuthenticated ? (
        <Login
          onLogin={handleLogin}
          isDark={isDark}
          setIsDark={setIsDark}
        />
      ) : (
        <MobileLayout
          title={pageTitle}
          subtitle={pageSubtitle}
          isHome={isHome}
          userProfile={userProfile}
          currentLang={currentLang}
          setCurrentLang={setCurrentLang}
          onLogout={handleLogout}
          isDark={isDark}
          setIsDark={setIsDark}
          action={
            showPageNavigation ? (
              <div className="mobile-header-actions">
                <button
                  type="button"
                  className="mobile-app-back"
                  onClick={handleBack}
                >
                  Back
                </button>

                <button
                  type="button"
                  className="mobile-menu-button"
                  onClick={() => setIsDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={isDrawerOpen}
                >
                  <span aria-hidden="true">☰</span>
                  Menu
                </button>
              </div>
            ) : null
          }
          showNavigation={false}
        >
          {isHome && (
            <MobilePortalHome
              onSelectCategory={handleSelectCategory}
              userProfile={userProfile}
              isDark={isDark}
              setIsDark={setIsDark}
              onLogout={handleLogout}
              currentLang={currentLang}
            />
          )}

          {selectedCategory && !selectedSection && activeCategory && (
            <section className="mobile-category-page">
              <div className="mobile-category-page-heading">
                <h2>{activeCategory.title}</h2>
                <p>{activeCategory.description}</p>
                <p>Select a module to continue.</p>
              </div>

              <div className="mobile-category-module-list">
                {activeCategory.modules.map(([label, section]) => (
                  <button
                    key={section}
                    type="button"
                    className={`mobile-category-module-button ${activeCategory.className}`}
                    onClick={() => handleNavigate(section)}
                  >
                    <span>{label}</span>
                    <span aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* About Us Module */}
          {selectedSection === "about-us" && <AboutUs />}

          {/* Dashboard Module */}
          {selectedSection === "dashboard" && (
            <Dashboard onNavigate={handleNavigate} />
          )}

          {/* Settings Module */}
          {selectedSection === "settings" && (
            <Settings
              isDark={isDark}
              setIsDark={setIsDark}
            />
          )}

          {/* Reports Module */}
          {selectedSection === "reports" && <Reports />}

          {/* Statements Module */}
          {selectedSection === "statements" && <Statements />}

          {/* Customer Module */}
          {selectedSection === "customer" && <CustomerModule />}

          {/* Supplier Module */}
          {selectedSection === "supplier" && <SupplierModule />}

          {/* Product Module */}
          {selectedSection === "product" && <ProductModule />}

          {/* Raw Material Module */}
          {selectedSection === "raw-material" && <RawMaterialModule />}

          {/* Labour Module */}
          {selectedSection === "labour" && <LabourModule />}

          {/* Asset Module */}
          {selectedSection === "asset" && <AssetModule />}

          {/* Attendance Module */}
          {selectedSection === "attendance" && <AttendanceModule />}

          {/* Purchase Module */}
          {selectedSection === "purchase" && <PurchaseModule />}

          {/* Production Module */}
          {selectedSection === "production" && <ProductionModule />}

          {/* Raw Material Stock Module */}
          {selectedSection === "raw-material-stock" && (
            <RawMaterialStockModule />
          )}

          {/* Curing Stock Module */}
          {selectedSection === "curing-stock" && <CuringStockModule />}

          {/* Finished Goods Stock Module */}
          {selectedSection === "finished-goods-stock" && (
            <FinishedGoodsStockModule />
          )}

          {/* Orders Module */}
          {selectedSection === "order" && <OrdersModule />}

          {/* Delivery Module */}
          {selectedSection === "delivery" && <DeliveryModule />}

          {/* Payment Module */}
          {selectedSection === "payment" && <PaymentModule />}

          {/* Payment Allocation Module */}
          {selectedSection === "payment-allocation" && (
            <PaymentAllocationModule />
          )}

          {/* Placeholder for modules not implemented yet */}
          {selectedSection &&
            selectedSection !== "about-us" &&
            selectedSection !== "dashboard" &&
            selectedSection !== "settings" &&
            selectedSection !== "customer" &&
            selectedSection !== "supplier" &&
            selectedSection !== "product" &&
            selectedSection !== "raw-material" &&
            selectedSection !== "labour" &&
            selectedSection !== "asset" &&
            selectedSection !== "attendance" &&
            selectedSection !== "purchase" &&
            selectedSection !== "production" &&
            selectedSection !== "raw-material-stock" &&
            selectedSection !== "curing-stock" &&
            selectedSection !== "finished-goods-stock" &&
            selectedSection !== "order" &&
            selectedSection !== "delivery" &&
            selectedSection !== "payment" &&
            selectedSection !== "reports" &&
            selectedSection !== "statements" &&
            selectedSection !== "payment-allocation" && (
              <section className="mobile-module-placeholder">
                <div
                  className="mobile-module-placeholder-icon"
                  aria-hidden="true"
                >
                  {">"}
                </div>

                <h2>
                  {activeModule?.[0] ??
                    SECTION_TITLES[selectedSection] ??
                    "Mobile Module"}
                </h2>

                <p>
                  This mobile screen will be implemented in its respective
                  module.
                </p>

                <button
                  type="button"
                  className="mobile-app-home-button"
                  onClick={handleBack}
                >
                  Back to {activeCategory?.title ?? "Home"}
                </button>
              </section>
            )}

          {isDrawerOpen && (
            <div className="mobile-drawer-layer">
              <button
                type="button"
                className="mobile-drawer-backdrop"
                aria-label="Close navigation menu"
                onClick={() => setIsDrawerOpen(false)}
              />

              <aside
                className="mobile-drawer"
                aria-label="Main navigation"
              >
                <div className="mobile-drawer-header">
                  <div>
                    <strong>SKCP Navigation</strong>
                    <span>Business Management</span>
                  </div>

                  <button
                    type="button"
                    className="mobile-drawer-close"
                    onClick={() => setIsDrawerOpen(false)}
                    aria-label="Close menu"
                  >
                    ×
                  </button>
                </div>

                <nav className="mobile-drawer-navigation">
                  <button
                    type="button"
                    className={`mobile-drawer-item ${
                      !selectedCategory ? "active" : ""
                    }`}
                    onClick={handleGoHome}
                  >
                    <span>Home</span>
                    <span aria-hidden="true">›</span>
                  </button>

                  <div className="mobile-drawer-label">
                    Business Categories
                  </div>

                  {categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      className={`mobile-drawer-item ${category.className} ${
                        selectedCategory === category.id ? "active" : ""
                      }`}
                      onClick={() => handleSelectCategory(category.id)}
                    >
                      <span>{category.title}</span>
                      <span aria-hidden="true">›</span>
                    </button>
                  ))}
                </nav>

                <button
                  type="button"
                  className="mobile-drawer-logout"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </aside>
            </div>
          )}
        </MobileLayout>
      )}
    </div>
  );
}

export default MobileApp;
