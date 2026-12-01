
import { useState } from "react";
import CuringStockList from "./CuringStockList";
import CuringStockForm from "./CuringStockForm";
import CuringStockDetails from "./CuringStockDetails";
import "./CuringStock.css";

const CuringStockModule = () => {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedCuringStock, setSelectedCuringStock] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState("");

    const showMessage = (message) => {
        setToast(message);
    };

    const handleAdd = () => {
        setSelectedCuringStock(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (curingStock) => {
        setSelectedCuringStock(curingStock);
        setCurrentScreen("details");
    };

    const handleEdit = (curingStock) => {
        setSelectedCuringStock(curingStock);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = (message) => {
        setRefreshKey((previous) => previous + 1);
        setSelectedCuringStock(null);
        setCurrentScreen("list");

        if (message) {
            showMessage(message);
        }
    };

    const handleBack = () => {
        setSelectedCuringStock(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-curing-stock-module">
            {currentScreen === "list" && (
                <CuringStockList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {currentScreen === "form" && (
                <CuringStockForm
                    mode={formMode}
                    curingStock={selectedCuringStock}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <CuringStockDetails
                    curingStock={selectedCuringStock}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}

            {toast && (
                <div className="mobile-curing-stock-toast" role="status">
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

export default CuringStockModule;
