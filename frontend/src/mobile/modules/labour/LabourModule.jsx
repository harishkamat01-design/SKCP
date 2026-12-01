
import { useState } from "react";
import LabourList from "./LabourList";
import LabourForm from "./LabourForm";
import LabourDetails from "./LabourDetails";
import "./Labour.css";

export default function LabourModule() {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedLabour, setSelectedLabour] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const handleAdd = () => {
        setSelectedLabour(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (labour) => {
        setSelectedLabour(labour);
        setCurrentScreen("details");
    };

    const handleEdit = (labour) => {
        setSelectedLabour(labour);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = () => {
        setRefreshKey((previous) => previous + 1);
        setSelectedLabour(null);
        setCurrentScreen("list");
    };

    const handleBack = () => {
        setSelectedLabour(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-labour-module">
            {currentScreen === "list" && (
                <LabourList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                />
            )}

            {currentScreen === "form" && (
                <LabourForm
                    mode={formMode}
                    labour={selectedLabour}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <LabourDetails
                    labour={selectedLabour}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}
        </div>
    );
}
