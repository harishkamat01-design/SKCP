
import { useCallback, useState } from "react";
import CustomerList from "./CustomerList";
import CustomerForm from "./CustomerForm";
import CustomerDetails from "./CustomerDetails";

function CustomerModule() {
    const [screen, setScreen] = useState("list");
    const [formMode, setFormMode] = useState("add");
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const handleAdd = () => {
        setSelectedCustomer(null);
        setFormMode("add");
        setScreen("form");
    };

    const handleView = (customer) => {
        setSelectedCustomer(customer);
        setScreen("details");
    };

    const handleEdit = (customer) => {
        setSelectedCustomer(customer);
        setFormMode("edit");
        setScreen("form");
    };

    const handleFormSaved = (message) => {
        setSelectedCustomer(null);
        setSuccessMessage(message);
        setScreen("list");
    };

    const handleCustomerDeleted = (message) => {
        setSuccessMessage(message);
    };

    const handleDismissSuccess = useCallback(() => {
        setSuccessMessage("");
    }, []);

    const handleBackToList = () => {
        setSelectedCustomer(null);
        setScreen("list");
    };

    if (screen === "form") {
        return (
            <CustomerForm
                mode={formMode}
                customer={selectedCustomer}
                onCancel={handleBackToList}
                onSaved={handleFormSaved}
            />
        );
    }

    if (screen === "details") {
        return (
            <CustomerDetails
                customer={selectedCustomer}
                onBack={handleBackToList}
                onEdit={handleEdit}
            />
        );
    }

    return (
        <CustomerList
            onAdd={handleAdd}
            onView={handleView}
            onEdit={handleEdit}
            onDeleted={handleCustomerDeleted}
            successMessage={successMessage}
            onDismissSuccess={handleDismissSuccess}
        />
    );
}

export default CustomerModule;
