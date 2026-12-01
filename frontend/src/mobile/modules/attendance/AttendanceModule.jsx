
import { useState } from "react";
import AttendanceList from "./AttendanceList";
import AttendanceForm from "./AttendanceForm";
import AttendanceDetails from "./AttendanceDetails";
import "./Attendance.css";

export default function AttendanceModule() {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedAttendance, setSelectedAttendance] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const handleAdd = () => {
        setSelectedAttendance(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (attendance) => {
        setSelectedAttendance(attendance);
        setCurrentScreen("details");
    };

    const handleEdit = (attendance) => {
        setSelectedAttendance(attendance);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = () => {
        setRefreshKey((previous) => previous + 1);
        setSelectedAttendance(null);
        setCurrentScreen("list");
    };

    const handleBack = () => {
        setSelectedAttendance(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-attendance-module">
            {currentScreen === "list" && (
                <AttendanceList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                />
            )}

            {currentScreen === "form" && (
                <AttendanceForm
                    mode={formMode}
                    attendance={selectedAttendance}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <AttendanceDetails
                    attendance={selectedAttendance}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}
        </div>
    );
}
