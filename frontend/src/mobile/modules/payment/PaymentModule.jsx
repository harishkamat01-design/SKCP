
import { useState } from "react";
import PaymentList from "./PaymentList";
import PaymentForm from "./PaymentForm";
import PaymentDetails from "./PaymentDetails";
import "./Payment.css";

const PaymentModule = () => {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedPayment, setSelectedPayment] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState("");

    const showMessage = (message) => {
        setToast(message);
    };

    const handleAdd = () => {
        setSelectedPayment(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (payment) => {
        setSelectedPayment(payment);
        setCurrentScreen("details");
    };

    const handleEdit = (payment) => {
        setSelectedPayment(payment);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = (message) => {
        setRefreshKey((previous) => previous + 1);
        setSelectedPayment(null);
        setCurrentScreen("list");

        if (message) {
            showMessage(message);
        }
    };

    const handleBack = () => {
        setSelectedPayment(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-payment-module">
            {currentScreen === "list" && (
                <PaymentList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {currentScreen === "form" && (
                <PaymentForm
                    mode={formMode}
                    payment={selectedPayment}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <PaymentDetails
                    payment={selectedPayment}
                    onBack={handleBack}
                    onEdit={handleEdit}
                    onNotify={showMessage}
                />
            )}

            {toast && (
                <div className="mobile-payment-toast" role="status">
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

export default PaymentModule;
