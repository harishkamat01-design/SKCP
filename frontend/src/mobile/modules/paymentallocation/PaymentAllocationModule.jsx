
import { useCallback, useEffect, useState } from "react";
import { apiGet, apiDelete } from "../../../services/api";

import PaymentAllocationList from "./PaymentAllocationList";
import PaymentAllocationDetails from "./PaymentAllocationDetails";
import PaymentAllocationForm from "./PaymentAllocationForm";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

import "./PaymentAllocation.css";

function PaymentAllocationModule() {
    const [allocations, setAllocations] = useState([]);
    const [selectedAllocation, setSelectedAllocation] = useState(null);

    const [currentScreen, setCurrentScreen] = useState("list");
    const [formMode, setFormMode] = useState("add");
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [detailsLoading, setDetailsLoading] = useState(false);

    const [error, setError] = useState("");
    const [detailsError, setDetailsError] = useState("");

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deletingAllocationId, setDeletingAllocationId] = useState(null);

    const [toast, setToast] = useState("");

    const fetchAllocations = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await apiGet("/api/payment-allocations");

            const allocationList = Array.isArray(result)
                ? result
                : Array.isArray(result?.data)
                    ? result.data
                    : Array.isArray(result?.data?.data)
                        ? result.data.data
                        : [];

            setAllocations(allocationList);
        } catch (err) {
            console.error("Error fetching payment allocations:", err);

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                "Unable to load payment allocations. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAllocations();
    }, [fetchAllocations, refreshKey]);

    const handleAdd = () => {
        setSelectedAllocation(null);
        setFormMode("add");
        setCurrentScreen("form");
    };

    const handleView = async (allocation) => {
        try {
            setDetailsLoading(true);
            setDetailsError("");
            setSelectedAllocation(null);
            setCurrentScreen("details");

            const result = await apiGet(
                `/api/payment-allocations/${allocation.paymentAllocationId}`
            );

            const details = result?.data?.data ?? result?.data ?? result;

            setSelectedAllocation(details);
        } catch (err) {
            console.error("Error fetching allocation details:", err);

            setDetailsError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                "Unable to load allocation details."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const handleEdit = async (allocation) => {
        try {
            setDetailsLoading(true);
            setDetailsError("");

            const result = await apiGet(
                `/api/payment-allocations/${allocation.paymentAllocationId}`
            );

            const details = result?.data?.data ?? result?.data ?? result;

            setSelectedAllocation(details);
            setFormMode("edit");
            setCurrentScreen("form");
        } catch (err) {
            console.error("Error fetching allocation for editing:", err);

            setDetailsError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                "Unable to load allocation for editing."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const handleFormSuccess = () => {
        setSelectedAllocation(null);
        setCurrentScreen("list");
        setRefreshKey((previous) => previous + 1);
    };

    const handleBack = () => {
        setSelectedAllocation(null);
        setDetailsError("");
        setCurrentScreen("list");
    };

    const handleDelete = async () => {
        if (!deleteTarget || deletingAllocationId !== null) return;

        const allocationId = deleteTarget.paymentAllocationId;

        setDeletingAllocationId(allocationId);

        try {
            await apiDelete(
                `/api/payment-allocations/${allocationId}`
            );

            setAllocations((previous) =>
                previous.filter(
                    (allocation) =>
                        String(allocation.paymentAllocationId) !==
                        String(allocationId)
                )
            );

            setDeleteTarget(null);
            setToast("Payment allocation deleted successfully.");
        } catch (err) {
            console.error("Error deleting payment allocation:", err);

            setToast(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err.message ||
                "Unable to delete payment allocation."
            );
        } finally {
            setDeletingAllocationId(null);
        }
    };

    return (
        <div className="mobile-payment-allocation">
            {currentScreen === "list" && (
                <>
                    <div className="mobile-payment-allocation-header">
                        <div>
                            <h2>Payment Allocations</h2>
                            <p>
                                Manage payments allocated against customer
                                orders.
                            </p>
                        </div>

                        <div className="mobile-allocation-header-actions">
                            <button
                                type="button"
                                className="mobile-allocation-refresh"
                                onClick={fetchAllocations}
                                disabled={loading}
                            >
                                Refresh
                            </button>

                            <button
                                type="button"
                                className="mobile-allocation-add"
                                onClick={handleAdd}
                            >
                                + Add
                            </button>
                        </div>
                    </div>

                    {loading && (
                        <div className="mobile-allocation-message">
                            Loading payment allocations...
                        </div>
                    )}

                    {!loading && error && (
                        <div className="mobile-allocation-error">
                            {error}
                            <button type="button" onClick={fetchAllocations}>
                                Retry
                            </button>
                        </div>
                    )}

                    {!loading && !error && (
                        <>
                            <div className="mobile-allocation-summary">
                                <span>Total Active Allocations</span>
                                <strong>{allocations.length}</strong>
                            </div>

                            <PaymentAllocationList
                                allocations={allocations}
                                onView={handleView}
                                onEdit={handleEdit}
                                onDelete={setDeleteTarget}
                            />
                        </>
                    )}
                </>
            )}

            {currentScreen === "form" && (
                <PaymentAllocationForm
                    mode={formMode}
                    allocation={selectedAllocation}
                    onBack={handleBack}
                    onSuccess={handleFormSuccess}
                />
            )}

            {currentScreen === "details" && (
                <>
                    {detailsLoading && (
                        <div className="mobile-allocation-message">
                            Loading allocation details...
                        </div>
                    )}

                    {detailsError && (
                        <div className="mobile-allocation-error">
                            {detailsError}
                            <button type="button" onClick={handleBack}>
                                Back
                            </button>
                        </div>
                    )}

                    {selectedAllocation && (
                        <PaymentAllocationDetails
                            allocation={selectedAllocation}
                            onClose={handleBack}
                        />
                    )}
                </>
            )}

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete Payment Allocation"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete allocation #${deleteTarget.paymentAllocationId}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deletingAllocationId !== null}
                danger
            />

            {toast && (
                <div className="mobile-allocation-toast">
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
}

export default PaymentAllocationModule;
