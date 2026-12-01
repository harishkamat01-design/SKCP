
import { useState } from "react";
import ProductionList from "./ProductionList";
import ProductionForm from "./ProductionForm";
import ProductionDetails from "./ProductionDetails";
import "./Production.css";

const ProductionModule = () => {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedProduction, setSelectedProduction] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState("");

    const showMessage = (message) => {
        setToast(message);
    };

    const handleAdd = () => {
        setSelectedProduction(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (production) => {
        setSelectedProduction(production);
        setCurrentScreen("details");
    };

    const handleEdit = (production) => {
        setSelectedProduction(production);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = (message) => {
        setRefreshKey((previous) => previous + 1);
        setSelectedProduction(null);
        setCurrentScreen("list");

        if (message) {
            showMessage(message);
        }
    };

    const handleBack = () => {
        setSelectedProduction(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-production-module">
            {currentScreen === "list" && (
                <ProductionList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {currentScreen === "form" && (
                <ProductionForm
                    mode={formMode}
                    production={selectedProduction}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <ProductionDetails
                    production={selectedProduction}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}

            {toast && (
                <div className="mobile-production-toast" role="status">
                    <span>{toast}</span>

                    <button
                        type="button"
                        onClick={() => setToast("")}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
};

export default ProductionModule;
