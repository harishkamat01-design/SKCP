import { useState } from "react";
import RawMaterialStockList from "./RawMaterialStockList";
import RawMaterialStockForm from "./RawMaterialStockForm";
import RawMaterialStockDetails from "./RawMaterialStockDetails";
import "./RawMaterialStock.css";

export default function RawMaterialStockModule() {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedStock, setSelectedStock] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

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

    const handleFormSuccess = () => {
        setRefreshKey((previous) => previous + 1);
        setSelectedStock(null);
        setCurrentScreen("list");
    };

    const handleBack = () => {
        setSelectedStock(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-raw-material-stock-module">
            {currentScreen === "list" && (
                <RawMaterialStockList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                />
            )}

            {currentScreen === "form" && (
                <RawMaterialStockForm
                    mode={formMode}
                    stock={selectedStock}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <RawMaterialStockDetails
                    stock={selectedStock}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}
        </div>
    );
}
