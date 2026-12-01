
import { useState } from "react";
import PurchaseList from "./PurchaseList";
import PurchaseForm from "./PurchaseForm";
import PurchaseDetails from "./PurchaseDetails";
import "./Purchase.css";

export default function PurchaseModule() {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedPurchase, setSelectedPurchase] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const handleAdd = () => {
        setSelectedPurchase(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (purchase) => {
        setSelectedPurchase(purchase);
        setCurrentScreen("details");
    };

    const handleEdit = (purchase) => {
        setSelectedPurchase(purchase);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = () => {
        setRefreshKey((previous) => previous + 1);
        setSelectedPurchase(null);
        setCurrentScreen("list");
    };

    const handleBack = () => {
        setSelectedPurchase(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-purchase-module">
            {currentScreen === "list" && (
                <PurchaseList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                />
            )}

            {currentScreen === "form" && (
                <PurchaseForm
                    mode={formMode}
                    purchase={selectedPurchase}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <PurchaseDetails
                    purchase={selectedPurchase}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}
        </div>
    );
}
