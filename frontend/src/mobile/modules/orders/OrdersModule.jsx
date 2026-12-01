
import { useState } from "react";
import OrdersList from "./OrdersList";
import OrdersForm from "./OrdersForm";
import OrdersDetails from "./OrdersDetails";
import "./Orders.css";

const OrdersModule = () => {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState("");

    const showMessage = (message) => {
        setToast(message);
    };

    const handleAdd = () => {
        setSelectedOrder(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (order) => {
        setSelectedOrder(order);
        setCurrentScreen("details");
    };

    const handleEdit = (order) => {
        setSelectedOrder(order);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = (message) => {
        setRefreshKey((previous) => previous + 1);
        setSelectedOrder(null);
        setCurrentScreen("list");

        if (message) {
            showMessage(message);
        }
    };

    const handleBack = () => {
        setSelectedOrder(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-orders-module">
            {currentScreen === "list" && (
                <OrdersList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {currentScreen === "form" && (
                <OrdersForm
                    mode={formMode}
                    order={selectedOrder}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <OrdersDetails
                    order={selectedOrder}
                    onBack={handleBack}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {toast && (
                <div className="mobile-orders-toast" role="status">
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

export default OrdersModule;
