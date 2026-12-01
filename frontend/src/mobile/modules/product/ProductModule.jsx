import React, { useCallback, useState } from "react";
import ProductList from "./ProductList";
import ProductForm from "./ProductForm";
import ProductDetails from "./ProductDetails";

const ProductModule = () => {
    const [screen, setScreen] = useState("list");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [toast, setToast] = useState(null);

    const showToast = useCallback((message, type = "success") => {
        setToast({ message, type });
    }, []);

    const closeToast = useCallback(() => {
        setToast(null);
    }, []);

    const openAdd = useCallback(() => {
        setSelectedProduct(null);
        setScreen("form");
    }, []);

    const openEdit = useCallback((product) => {
        setSelectedProduct(product);
        setScreen("form");
    }, []);

    const openDetails = useCallback((product) => {
        setSelectedProduct(product);
        setScreen("details");
    }, []);

    const goToList = useCallback((refresh = false) => {
        setScreen("list");
        setSelectedProduct(null);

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
                <ProductList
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
                <ProductForm
                    product={selectedProduct}
                    onBack={() => goToList()}
                    onSuccess={handleSaveSuccess}
                />
            )}

            {screen === "details" && (
                <ProductDetails
                    product={selectedProduct}
                    onBack={() => goToList()}
                    onEdit={openEdit}
                />
            )}
        </>
    );
};

export default ProductModule;