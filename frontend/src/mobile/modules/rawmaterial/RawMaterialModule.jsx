import React, { useCallback, useState } from "react";
import RawMaterialList from "./RawMaterialList";
import RawMaterialForm from "./RawMaterialForm";
import RawMaterialDetails from "./RawMaterialDetails";

const RawMaterialModule = () => {
    const [screen, setScreen] = useState("list");
    const [selectedRawMaterial, setSelectedRawMaterial] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState(null);

    const showToast = useCallback((message, type = "success") => {
        setToast({ message, type });
    }, []);

    const closeToast = useCallback(() => {
        setToast(null);
    }, []);

    const openAdd = useCallback(() => {
        setSelectedRawMaterial(null);
        setScreen("form");
    }, []);

    const openEdit = useCallback((rawMaterial) => {
        setSelectedRawMaterial(rawMaterial);
        setScreen("form");
    }, []);

    const openDetails = useCallback((rawMaterial) => {
        setSelectedRawMaterial(rawMaterial);
        setScreen("details");
    }, []);

    const goToList = useCallback((refresh = false) => {
        setScreen("list");
        setSelectedRawMaterial(null);

        if (refresh) {
            setRefreshKey((previous) => previous + 1);
        }
    }, []);

    const handleSaveSuccess = useCallback((message) => {
        showToast(message);
        goToList(true);
    }, [goToList, showToast]);

    const handleDeleteSuccess = useCallback((message) => {
        showToast(message);
        setRefreshKey((previous) => previous + 1);
    }, [showToast]);

    return (
        <>
            {screen === "list" && (
                <RawMaterialList
                    key={refreshKey}
                    onAdd={openAdd}
                    onView={openDetails}
                    onEdit={openEdit}
                    onDeleteSuccess={handleDeleteSuccess}
                    toast={toast}
                    onCloseToast={closeToast}
                />
            )}

            {screen === "form" && (
                <RawMaterialForm
                    rawMaterial={selectedRawMaterial}
                    onBack={() => goToList()}
                    onSuccess={handleSaveSuccess}
                />
            )}

            {screen === "details" && (
                <RawMaterialDetails
                    rawMaterial={selectedRawMaterial}
                    onBack={() => goToList()}
                    onEdit={openEdit}
                />
            )}
        </>
    );
};

export default RawMaterialModule;