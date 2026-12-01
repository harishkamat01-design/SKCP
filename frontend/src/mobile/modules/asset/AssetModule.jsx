
import { useState } from "react";

import AssetList from "./AssetList";
import AssetForm from "./AssetForm";
import AssetDetails from "./AssetDetails";

import "./Asset.css";

export default function AssetModule() {
    const [currentScreen, setCurrentScreen] = useState("list");
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const handleAdd = () => {
        setSelectedAsset(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = (asset) => {
        setSelectedAsset(asset);
        setCurrentScreen("details");
    };

    const handleEdit = (asset) => {
        setSelectedAsset(asset);
        setFormMode("edit");
        setCurrentScreen("form");
    };

    const handleFormSuccess = () => {
        setRefreshKey((previous) => previous + 1);
        setSelectedAsset(null);
        setCurrentScreen("list");
    };

    const handleBack = () => {
        setSelectedAsset(null);
        setCurrentScreen("list");
    };

    return (
        <div className="mobile-asset-module">
            {currentScreen === "list" && (
                <AssetList
                    key={refreshKey}
                    onAdd={handleAdd}
                    onView={handleView}
                    onEdit={handleEdit}
                />
            )}

            {currentScreen === "form" && (
                <AssetForm
                    mode={formMode}
                    asset={selectedAsset}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <AssetDetails
                    asset={selectedAsset}
                    onBack={handleBack}
                    onEdit={handleEdit}
                />
            )}
        </div>
    );
}

