
import { useCallback, useState } from "react";

import DeliveryList from "./DeliveryList";
import DeliveryForm from "./DeliveryForm";
import DeliveryDetails from "./DeliveryDetails";

function DeliveryModule() {
    const [screen, setScreen] = useState("list");
    const [selectedDeliveryId, setSelectedDeliveryId] = useState(null);
    const [formMode, setFormMode] = useState("create");
    const [refreshKey, setRefreshKey] = useState(0);
    const [notification, setNotification] = useState("");

    const showNotification = useCallback((message) => {
        setNotification(message || "");
    }, []);

    const openAddForm = useCallback(() => {
        setSelectedDeliveryId(null);
        setFormMode("create");
        setScreen("form");
    }, []);

    const openViewDetails = useCallback((deliveryId) => {
        setSelectedDeliveryId(deliveryId);
        setScreen("details");
    }, []);

    const openEditForm = useCallback((deliveryId) => {
        setSelectedDeliveryId(deliveryId);
        setFormMode("edit");
        setScreen("form");
    }, []);

    const returnToList = useCallback(() => {
        setScreen("list");
        setSelectedDeliveryId(null);
    }, []);

    const handleFormSuccess = useCallback(() => {
        setRefreshKey((previous) => previous + 1);
        setSelectedDeliveryId(null);
        setScreen("list");
    }, []);

    return (
        <div className="mobile-deliveries-module">
            {screen === "list" && (
                <DeliveryList
                    key={refreshKey}
                    refreshKey={refreshKey}
                    onAdd={openAddForm}
                    onView={openViewDetails}
                    onEdit={openEditForm}
                    onNotify={showNotification}
                />
            )}

            {screen === "form" && (
                <DeliveryForm
                    mode={formMode}
                    deliveryId={selectedDeliveryId}
                    onBack={returnToList}
                    onSuccess={handleFormSuccess}
                    onNotify={showNotification}
                />
            )}

            {screen === "details" && (
                <DeliveryDetails
                    deliveryId={selectedDeliveryId}
                    onBack={returnToList}
                    onEdit={openEditForm}
                    onNotify={showNotification}
                />
            )}

            {notification && (
                <div
                    className="mobile-deliveries-toast"
                    role="status"
                    aria-live="polite"
                >
                    <span>{notification}</span>

                    <button
                        type="button"
                        onClick={() => setNotification("")}
                        aria-label="Dismiss notification"
                    >
                        ×
                    </button>
                </div>
            )}
        </div>
    );
}

export default DeliveryModule;
