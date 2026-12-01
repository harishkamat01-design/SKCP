import { useCallback, useState } from "react";
import SupplierList from "./SupplierList";
import SupplierForm from "./SupplierForm";
import SupplierDetails from "./SupplierDetails";

function SupplierModule() {
    const [screen, setScreen] = useState("list");
    const [formMode, setFormMode] = useState("add");
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [successMessage, setSuccessMessage] = useState("");

    const handleAdd = () => {
        setSelectedSupplier(null);
        setFormMode("add");
        setScreen("form");
    };

    const handleView = (supplier) => {
        setSelectedSupplier(supplier);
        setScreen("details");
    };

    const handleEdit = (supplier) => {
        setSelectedSupplier(supplier);
        setFormMode("edit");
        setScreen("form");
    };

    const handleFormSaved = (message) => {
        setSelectedSupplier(null);
        setSuccessMessage(message);
        setScreen("list");
    };

    const handleSupplierDeleted = (message) => {
        setSuccessMessage(message);
    };

    const handleDismissSuccess = useCallback(() => {
        setSuccessMessage("");
    }, []);

    const handleBackToList = () => {
        setSelectedSupplier(null);
        setScreen("list");
    };

    if (screen === "form") {
        return (
            <SupplierForm
                mode={formMode}
                supplier={selectedSupplier}
                onCancel={handleBackToList}
                onSaved={handleFormSaved}
            />
        );
    }

    if (screen === "details") {
        return (
            <SupplierDetails
                supplier={selectedSupplier}
                onBack={handleBackToList}
                onEdit={handleEdit}
            />
        );
    }

    return (
        <SupplierList
            onAdd={handleAdd}
            onView={handleView}
            onEdit={handleEdit}
            onDeleted={handleSupplierDeleted}
            successMessage={successMessage}
            onDismissSuccess={handleDismissSuccess}
        />
    );
}

export default SupplierModule;
