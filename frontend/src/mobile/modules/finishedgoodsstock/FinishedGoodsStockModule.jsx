
import { useState } from "react";
import FinishedGoodsStockList from "./FinishedGoodsStockList";
import FinishedGoodsStockForm from "./FinishedGoodsStockForm";
import FinishedGoodsStockDetails from "./FinishedGoodsStockDetails";
import "./FinishedGoodsStock.css";

const FinishedGoodsStockModule = () => {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedStock, setSelectedStock] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState("");

    const showMessage = (message) => {
        setToast(message);
    };

    const handleAdd = () => {
        setSelectedStock(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (stock) => {
        setSelectedStock(stock);
        setCurrentScreen("details");
    };

    const handleEdit = (stock) => {
        setSelectedStock(stock);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = (message) => {
        setRefreshKey((previous) => previous + 1);
        setSelectedStock(null);
        setCurrentScreen("list");
        showMessage(
            message || "Finished Goods Stock saved successfully."
        );
    };

    const handleBack = () => {
        setCurrentScreen("list");
        setSelectedStock(null);
    };

    return (
        <div className="mobile-fgs-module">
            {currentScreen === "list" && (
                <FinishedGoodsStockList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {currentScreen === "form" && (
                <FinishedGoodsStockForm
                    mode={formMode}
                    stock={selectedStock}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <FinishedGoodsStockDetails
                    stock={selectedStock}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}

            {toast && (
                <div className="mobile-fgs-toast" role="status">
                    <span>{toast}</span>

                    <button
                        type="button"
                        onClick={() => setToast("")}
                        aria-label="Dismiss notification"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
};

export default FinishedGoodsStockModule;
