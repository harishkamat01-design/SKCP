
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut, apiDelete } from "../../../services/api";

const TRANSPORT_OPTIONS = [
    { value: "OWN", label: "Own Transport" },
    { value: "CUSTOMER", label: "Customer Transport" },
    { value: "THIRD_PARTY", label: "Third Party Transport" },
];

const ORDER_STATUSES = [
    "PENDING",
    "CONFIRMED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
];

const unwrapArray = (response) => {
    if (Array.isArray(response?.data?.data)) return response.data.data;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response)) return response;
    return [];
};

const unwrapObject = (response) =>
    response?.data?.data ??
    response?.data ??
    response ??
    {};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong. Please try again.";

const getToday = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const getInitialForm = () => ({
    customerId: "",
    orderDate: getToday(),
    expectedDeliveryDate: "",
    transportMode: "",
    orderStatus: "PENDING",
    remarks: "",
});

const getInitialItem = () => ({
    orderItemId: null,
    productId: "",
    productName: "",
    orderedQuantity: "",
    unitSellingPrice: "",
    remarks: "",
});

const getCustomerName = (customer) =>
    customer.customerName ||
    customer.name ||
    `Customer #${customer.customerId}`;

const getProductName = (product) =>
    product.productName ||
    product.name ||
    `Product #${product.productId}`;

const getProductSize = (product) =>
    product?.productSize ||
    product?.size ||
    "";
const getProductDisplayName = (product) => {
    const name = getProductName(product);
    const size = getProductSize(product);

    return size ? `${name} - ${size}` : name;
};

const getProductPrice = (product) =>
    product.unitSellingPrice ??
    product.sellingPrice ??
    product.defaultSellingPrice ??
    product.price ??
    "";

const getItemId = (item) =>
    item.orderItemId ?? item.id ?? null;

const getOrderItems = (order) => {
    if (Array.isArray(order?.items)) return order.items;
    if (Array.isArray(order?.orderItems)) return order.orderItems;
    return [];
};

const OrdersForm = ({
    mode = "add",
    order = null,
    onBack,
    onSuccess,
}) => {
    const isEdit = mode === "edit";

    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]);

    const [loadingData, setLoadingData] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [form, setForm] = useState(getInitialForm);
    const [items, setItems] = useState([]);
    const [removedItemIds, setRemovedItemIds] = useState([]);

    const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
    const [productPickerOpen, setProductPickerOpen] = useState(false);
    const [transportPickerOpen, setTransportPickerOpen] = useState(false);
    const [statusPickerOpen, setStatusPickerOpen] = useState(false);

    const [customerSearch, setCustomerSearch] = useState("");
    const [productSearch, setProductSearch] = useState("");

    const [itemForm, setItemForm] = useState(getInitialItem);
    const [editingItemIndex, setEditingItemIndex] = useState(null);

    const activeCustomers = useMemo(
        () =>
            customers.filter(
                (customer) => customer.status === "ACTIVE"
            ),
        [customers]
    );

    const activeProducts = useMemo(
        () =>
            products.filter(
                (product) => product.status === "ACTIVE"
            ),
        [products]
    );

    const selectedCustomer = useMemo(
        () =>
            activeCustomers.find(
                (customer) =>
                    String(customer.customerId) ===
                    String(form.customerId)
            ),
        [activeCustomers, form.customerId]
    );

    const selectedProduct = useMemo(
        () =>
            activeProducts.find(
                (product) =>
                    String(product.productId) ===
                    String(itemForm.productId)
            ),
        [activeProducts, itemForm.productId]
    );

    const selectedTransport = useMemo(
        () =>
            TRANSPORT_OPTIONS.find(
                (option) => option.value === form.transportMode
            ),
        [form.transportMode]
    );

    const filteredCustomers = useMemo(() => {
        const keyword = customerSearch.trim().toLowerCase();

        return activeCustomers.filter((customer) =>
            [
                customer.customerId,
                customer.customerName,
                customer.name,
                customer.phone,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(keyword)
            )
        );
    }, [activeCustomers, customerSearch]);

    const filteredProducts = useMemo(() => {
        const keyword = productSearch.trim().toLowerCase();

        return activeProducts.filter((product) =>
            [
                product.productId,
                product.productName,
                product.name,
                product.productSize,
                product.size,
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(keyword)
            )
        );
    }, [activeProducts, productSearch]);

    const estimatedTotal = useMemo(
        () =>
            items.reduce(
                (total, item) =>
                    total +
                    Number(item.orderedQuantity || 0) *
                        Number(item.unitSellingPrice || 0),
                0
            ),
        [items]
    );

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));
    };

    const closePickers = () => {
        setCustomerPickerOpen(false);
        setProductPickerOpen(false);
        setTransportPickerOpen(false);
        setStatusPickerOpen(false);
    };

    useEffect(() => {
        let active = true;

        const loadFormData = async () => {
            try {
                setLoadingData(true);
                setError("");

                const [customerResponse, productResponse] =
                    await Promise.all([
                        apiGet("/api/customers"),
                        apiGet("/api/products"),
                    ]);

                if (!active) return;

                setCustomers(unwrapArray(customerResponse));
                setProducts(unwrapArray(productResponse));

                if (!isEdit || !order?.orderId) {
                    setForm(getInitialForm());
                    setItems([]);
                    setRemovedItemIds([]);
                    return;
                }

                const [orderResponse, itemResponse] =
                    await Promise.all([
                        apiGet(`/api/orders/${order.orderId}`),
                        apiGet("/api/order-items"),
                    ]);

                if (!active) return;

                const orderData = unwrapObject(orderResponse);
                const allItems = unwrapArray(itemResponse);

                const detailItems = getOrderItems(orderData);

                const existingItems =
                    detailItems.length > 0
                        ? detailItems
                        : allItems.filter(
                              (item) =>
                                  String(item.orderId) ===
                                  String(order.orderId)
                          );

                setForm({
                    customerId: orderData.customerId ?? order.customerId ?? "",
                    orderDate: String(
                        orderData.orderDate || order.orderDate || ""
                    ).slice(0, 10),
                    expectedDeliveryDate: String(
                        orderData.expectedDeliveryDate ||
                            order.expectedDeliveryDate ||
                            ""
                    ).slice(0, 10),
                    transportMode:
                        orderData.transportMode ||
                        order.transportMode ||
                        "",
                    orderStatus:
                        orderData.orderStatus ||
                        order.orderStatus ||
                        "PENDING",
                    remarks: orderData.remarks || order.remarks || "",
                });

                setItems(
                    existingItems.map((item) => ({
                        orderItemId: getItemId(item),
                        productId: item.productId ?? "",
                        productName:
                            item.productName ||
                            item.name ||
                            "",
                        orderedQuantity:
                            item.orderedQuantity ?? "",
                        unitSellingPrice:
                            item.unitSellingPrice ?? "",
                        remarks: item.remarks || "",
                    }))
                );

                setRemovedItemIds([]);
            } catch (err) {
                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLoadingData(false);
                }
            }
        };

        loadFormData();

        return () => {
            active = false;
        };
    }, [isEdit, order]);

    const handleCustomerSelect = (customer) => {
        updateField("customerId", customer.customerId);
        setCustomerPickerOpen(false);
        setCustomerSearch("");
    };

    const handleProductSelect = (product) => {
        setItemForm((previous) => ({
            ...previous,
            productId: product.productId,
            productName: getProductName(product),
            unitSellingPrice:
                previous.unitSellingPrice === ""
                    ? getProductPrice(product)
                    : previous.unitSellingPrice,
        }));

        setProductPickerOpen(false);
        setProductSearch("");
    };

    const handleTransportSelect = (value) => {
        updateField("transportMode", value);
        setTransportPickerOpen(false);
    };

    const handleStatusSelect = (value) => {
        updateField("orderStatus", value);
        setStatusPickerOpen(false);
    };

    const handleAddItem = () => {
        setError("");

        if (!itemForm.productId) {
            setError("Please select a product.");
            return;
        }

        if (
            itemForm.orderedQuantity === "" ||
            !Number.isFinite(Number(itemForm.orderedQuantity)) ||
            Number(itemForm.orderedQuantity) <= 0
        ) {
            setError("Please enter a valid quantity greater than zero.");
            return;
        }

        if (
            itemForm.unitSellingPrice === "" ||
            !Number.isFinite(Number(itemForm.unitSellingPrice)) ||
            Number(itemForm.unitSellingPrice) < 0
        ) {
            setError("Please enter a valid selling price.");
            return;
        }

        const selected = activeProducts.find(
            (product) =>
                String(product.productId) ===
                String(itemForm.productId)
        );

        const newItem = {
            ...itemForm,
            productName:
                selected ? getProductName(selected) : itemForm.productName,
            orderedQuantity: Number(itemForm.orderedQuantity),
            unitSellingPrice: Number(itemForm.unitSellingPrice),
        };

        if (editingItemIndex !== null) {
            setItems((previous) =>
                previous.map((item, index) =>
                    index === editingItemIndex ? newItem : item
                )
            );
        } else {
            setItems((previous) => [...previous, newItem]);
        }

        setItemForm(getInitialItem());
        setEditingItemIndex(null);
    };

    const handleEditItem = (index) => {
        const item = items[index];

        setItemForm({
            orderItemId: item.orderItemId,
            productId: item.productId,
            productName: item.productName,
            orderedQuantity: String(item.orderedQuantity ?? ""),
            unitSellingPrice: String(item.unitSellingPrice ?? ""),
            remarks: item.remarks || "",
        });

        setEditingItemIndex(index);
        setError("");
    };

    const handleRemoveItem = (index) => {
        const item = items[index];

        if (item.orderItemId) {
            setRemovedItemIds((previous) => [
                ...previous,
                item.orderItemId,
            ]);
        }

        setItems((previous) =>
            previous.filter((_, itemIndex) => itemIndex !== index)
        );

        if (editingItemIndex === index) {
            setItemForm(getInitialItem());
            setEditingItemIndex(null);
        } else if (
            editingItemIndex !== null &&
            editingItemIndex > index
        ) {
            setEditingItemIndex((previous) => previous - 1);
        }
    };

    const validateForm = () => {
        if (!form.customerId) {
            return "Please select a customer.";
        }

        if (!form.orderDate) {
            return "Please select the order date.";
        }

        if (!form.expectedDeliveryDate) {
            return "Please select the expected delivery date.";
        }

        if (form.expectedDeliveryDate < form.orderDate) {
            return "Expected delivery date cannot be earlier than order date.";
        }

        if (!isEdit && !form.transportMode) {
            return "Please select the transport mode.";
        }

        if (
            isEdit &&
            !ORDER_STATUSES.includes(form.orderStatus)
        ) {
            return "Please select a valid order status.";
        }

        if (items.length === 0) {
            return "Please add at least one order item.";
        }

        for (const item of items) {
            if (!item.productId) {
                return "Every order item must have a product.";
            }

            if (
                !Number.isFinite(Number(item.orderedQuantity)) ||
                Number(item.orderedQuantity) <= 0
            ) {
                return "Every order item must have a quantity greater than zero.";
            }

            if (
                !Number.isFinite(Number(item.unitSellingPrice)) ||
                Number(item.unitSellingPrice) < 0
            ) {
                return "Every order item must have a valid selling price.";
            }
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        const orderPayload = {
            customerId: Number(form.customerId),
            orderDate: form.orderDate,
            expectedDeliveryDate: form.expectedDeliveryDate,
            remarks: form.remarks.trim() || null,
        };

        if (isEdit) {
            orderPayload.orderStatus = form.orderStatus;
        } else {
            orderPayload.transportMode = form.transportMode;
        }

        try {
            setSaving(true);

            let orderId;

            if (isEdit) {
                orderId = order.orderId;

                await apiPut(
                    `/api/orders/${orderId}`,
                    orderPayload
                );
            } else {
                const response = await apiPost(
                    "/api/orders",
                    orderPayload
                );

                const createdOrder = unwrapObject(response);

                orderId =
                    createdOrder.orderId ??
                    createdOrder.id ??
                    createdOrder.data?.orderId;

                if (!orderId) {
                    throw new Error(
                        "Order was created, but its ID was not returned. Please refresh the Orders list before trying again."
                    );
                }
            }

            for (const item of items) {
                const itemPayload = {
                    orderId: Number(orderId),
                    productId: Number(item.productId),
                    orderedQuantity: Number(item.orderedQuantity),
                    unitSellingPrice: Number(item.unitSellingPrice),
                    remarks: item.remarks?.trim() || null,
                };

                if (isEdit && item.orderItemId) {
                    await apiPut(
                        `/api/order-items/${item.orderItemId}`,
                        itemPayload
                    );
                } else {
                    await apiPost(
                        "/api/order-items",
                        itemPayload
                    );
                }
            }

            for (const itemId of removedItemIds) {
                await apiDelete(`/api/order-items/${itemId}`);
            }

            onSuccess?.(
                isEdit
                    ? "Order updated successfully."
                    : "Order created successfully."
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    if (loadingData) {
        return (
            <div className="mobile-orders-form-page">
                <div className="mobile-orders-message">
                    Loading order information...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-orders-form-page">
            <div className="mobile-orders-form-header">
                <div>
                    <h2>{isEdit ? "Edit Order" : "Add Order"}</h2>
                    <p>
                        {isEdit
                            ? `Update Order #${order?.orderId}`
                            : "Enter customer order information"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-orders-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div
                    className="mobile-orders-form-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <form
                className="mobile-orders-form"
                onSubmit={handleSubmit}
            >
                {isEdit && (
                    <div className="mobile-orders-field">
                        <label>Order ID</label>
                        <input
                            type="text"
                            value={order?.orderId ?? ""}
                            disabled
                        />
                    </div>
                )}

                <section className="mobile-orders-form-section">
                    <h3>Order Information</h3>

                    <div className="mobile-orders-field">
                        <label>Customer *</label>

                        <button
                            type="button"
                            className="mobile-orders-picker-trigger"
                            onClick={() => {
                                closePickers();
                                setCustomerPickerOpen(true);
                            }}
                            disabled={saving}
                            aria-haspopup="dialog"
                            aria-expanded={customerPickerOpen}
                        >
                            <span>
                                {selectedCustomer
                                    ? getCustomerName(selectedCustomer)
                                    : "Select customer"}
                            </span>
                            <span aria-hidden="true">▾</span>
                        </button>
                    </div>

                    <div className="mobile-orders-field">
                        <label htmlFor="mobileOrderDate">
                            Order Date *
                        </label>
                        <input
                            id="mobileOrderDate"
                            type="date"
                            value={form.orderDate}
                            onChange={(event) =>
                                updateField("orderDate", event.target.value)
                            }
                            required
                        />
                    </div>

                    <div className="mobile-orders-field">
                        <label htmlFor="mobileExpectedDeliveryDate">
                            Expected Delivery Date *
                        </label>
                        <input
                            id="mobileExpectedDeliveryDate"
                            type="date"
                            min={form.orderDate || undefined}
                            value={form.expectedDeliveryDate}
                            onChange={(event) =>
                                updateField(
                                    "expectedDeliveryDate",
                                    event.target.value
                                )
                            }
                            required
                        />
                    </div>

                    {!isEdit && (
                        <div className="mobile-orders-field">
                            <label>Transport Mode *</label>

                            <button
                                type="button"
                                className="mobile-orders-picker-trigger"
                                onClick={() => {
                                    closePickers();
                                    setTransportPickerOpen(true);
                                }}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={transportPickerOpen}
                            >
                                <span>
                                    {selectedTransport
                                        ? selectedTransport.label
                                        : "Select transport mode"}
                                </span>
                                <span aria-hidden="true">▾</span>
                            </button>
                        </div>
                    )}

                    {isEdit && (
                        <div className="mobile-orders-field">
                            <label>Order Status *</label>

                            <button
                                type="button"
                                className="mobile-orders-picker-trigger"
                                onClick={() => {
                                    closePickers();
                                    setStatusPickerOpen(true);
                                }}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={statusPickerOpen}
                            >
                                <span>
                                    {form.orderStatus.replaceAll("_", " ")}
                                </span>
                                <span aria-hidden="true">▾</span>
                            </button>
                        </div>
                    )}

                    <div className="mobile-orders-field">
                        <label htmlFor="mobileOrderRemarks">
                            Remarks
                        </label>
                        <textarea
                            id="mobileOrderRemarks"
                            rows={3}
                            placeholder="Enter remarks (optional)"
                            value={form.remarks}
                            onChange={(event) =>
                                updateField("remarks", event.target.value)
                            }
                        />
                    </div>
                </section>

                <section className="mobile-orders-form-section">
                    <h3>Order Items</h3>

                    <div className="mobile-orders-item-entry">
                        <div className="mobile-orders-field">
                            <label>Product *</label>

                            <button
                                type="button"
                                className="mobile-orders-picker-trigger"
                                onClick={() => {
                                    closePickers();
                                    setProductPickerOpen(true);
                                }}
                                disabled={saving}
                                aria-haspopup="dialog"
                                aria-expanded={productPickerOpen}
                            >
                                <span>
                                    {selectedProduct
                                        ? getProductSize(selectedProduct) ||
                                          getProductName(selectedProduct)
                                        : itemForm.productName ||
                                          "Select product"}
                                </span>
                                <span aria-hidden="true">▾</span>
                            </button>
                        </div>

                        <div className="mobile-orders-field">
                            <label htmlFor="mobileItemQuantity">
                                Quantity *
                            </label>
                            <input
                                id="mobileItemQuantity"
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="Enter quantity"
                                value={itemForm.orderedQuantity}
                                onChange={(event) =>
                                    setItemForm((previous) => ({
                                        ...previous,
                                        orderedQuantity: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="mobile-orders-field">
                            <label htmlFor="mobileItemPrice">
                                Unit Selling Price (₹) *
                            </label>
                            <input
                                id="mobileItemPrice"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Enter selling price"
                                value={itemForm.unitSellingPrice}
                                onChange={(event) =>
                                    setItemForm((previous) => ({
                                        ...previous,
                                        unitSellingPrice: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="mobile-orders-field">
                            <label htmlFor="mobileItemRemarks">
                                Item Remarks
                            </label>
                            <textarea
                                id="mobileItemRemarks"
                                rows={2}
                                placeholder="Optional item remarks"
                                value={itemForm.remarks}
                                onChange={(event) =>
                                    setItemForm((previous) => ({
                                        ...previous,
                                        remarks: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="mobile-orders-item-entry-actions">
                            <button
                                type="button"
                                className="mobile-orders-add-item-button"
                                onClick={handleAddItem}
                                disabled={saving}
                            >
                                {editingItemIndex !== null
                                    ? "Update Item"
                                    : "+ Add Item"}
                            </button>

                            {editingItemIndex !== null && (
                                <button
                                    type="button"
                                    className="mobile-orders-cancel-button"
                                    onClick={() => {
                                        setItemForm(getInitialItem());
                                        setEditingItemIndex(null);
                                    }}
                                    disabled={saving}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>
                    </div>

                    {items.length === 0 ? (
                        <div className="mobile-orders-empty-items">
                            No items added yet.
                        </div>
                    ) : (
                        <div className="mobile-orders-items-list">
                            {items.map((item, index) => (
                                <article
                                    className="mobile-orders-item-card"
                                    key={
                                        item.orderItemId ??
                                        `${item.productId}-${index}`
                                    }
                                >
                                    <div>
                                        <strong>
                                            {(() => {
                                                const product = activeProducts.find(
                                                    (product) =>
                                                        String(product.productId) ===
                                                        String(item.productId)
                                                );

                                                return product
                                                    ? getProductDisplayName(product)
                                                    : item.productName ||
                                                    `Product #${item.productId}`;
                                            })()}
                                        </strong>

                                        <span>
                                            Quantity: {item.orderedQuantity}
                                        </span>

                                        <span>
                                            Rate:{" "}
                                            {Number(
                                                item.unitSellingPrice || 0
                                            ).toLocaleString("en-IN", {
                                                style: "currency",
                                                currency: "INR",
                                            })}
                                        </span>

                                        <strong>
                                            Amount:{" "}
                                            {(
                                                Number(item.orderedQuantity) *
                                                Number(item.unitSellingPrice)
                                            ).toLocaleString("en-IN", {
                                                style: "currency",
                                                currency: "INR",
                                            })}
                                        </strong>

                                        {item.remarks && (
                                            <small>{item.remarks}</small>
                                        )}
                                    </div>

                                    <div className="mobile-orders-item-actions">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleEditItem(index)
                                            }
                                            disabled={saving}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="danger"
                                            onClick={() =>
                                                handleRemoveItem(index)
                                            }
                                            disabled={saving}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <div className="mobile-orders-estimated-total">
                        <span>Estimated Order Total</span>
                        <strong>
                            {estimatedTotal.toLocaleString("en-IN", {
                                style: "currency",
                                currency: "INR",
                                maximumFractionDigits: 2,
                            })}
                        </strong>
                    </div>

                    <small className="mobile-orders-total-note">
                        Final order totals are calculated and validated by
                        the backend.
                    </small>
                </section>

                <div className="mobile-orders-form-actions">
                    <button
                        type="button"
                        className="mobile-orders-cancel-button"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="mobile-orders-save-button"
                        disabled={saving || loadingData}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Order"
                                : "Save Order"}
                    </button>
                </div>
            </form>

            {/* Customer picker */}
            {customerPickerOpen && (
                <div
                    className="mobile-orders-picker-backdrop"
                    onClick={() => setCustomerPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-orders-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select customer"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-orders-picker-heading">
                            <h3>Select Customer</h3>

                            <button
                                type="button"
                                onClick={() => setCustomerPickerOpen(false)}
                                aria-label="Close customer selector"
                            >
                                ×
                            </button>
                        </div>

                        <input
                            type="search"
                            className="mobile-orders-picker-search"
                            placeholder="Search customer..."
                            value={customerSearch}
                            onChange={(event) =>
                                setCustomerSearch(event.target.value)
                            }
                        />

                        <div className="mobile-orders-picker-options">
                            {filteredCustomers.length === 0 ? (
                                <p>No active customers found.</p>
                            ) : (
                                filteredCustomers.map((customer) => (
                                    <button
                                        type="button"
                                        key={customer.customerId}
                                        className={
                                            String(form.customerId) ===
                                            String(customer.customerId)
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() =>
                                            handleCustomerSelect(customer)
                                        }
                                    >
                                        <span>
                                            {getCustomerName(customer)}
                                        </span>
                                        <small>
                                            {customer.phone || ""}
                                        </small>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Product picker */}
            {productPickerOpen && (
                <div
                    className="mobile-orders-picker-backdrop"
                    onClick={() => setProductPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-orders-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select product"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-orders-picker-heading">
                            <h3>Select Product</h3>

                            <button
                                type="button"
                                onClick={() => setProductPickerOpen(false)}
                                aria-label="Close product selector"
                            >
                                ×
                            </button>
                        </div>

                        <input
                            type="search"
                            className="mobile-orders-picker-search"
                            placeholder="Search product..."
                            value={productSearch}
                            onChange={(event) =>
                                setProductSearch(event.target.value)
                            }
                        />

                        <div className="mobile-orders-picker-options">
                            {filteredProducts.length === 0 ? (
                                <p>No active products found.</p>
                            ) : (
                                filteredProducts.map((product) => (
                                    <button
                                        type="button"
                                        key={product.productId}
                                        className={
                                            String(itemForm.productId) ===
                                            String(product.productId)
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() =>
                                            handleProductSelect(product)
                                        }
                                    >
                                        <span>
                                            {getProductName(product)}
                                        </span>
                                        <small>
                                            {getProductSize(product)}
                                        </small>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Transport Mode picker */}
            {transportPickerOpen && (
                <div
                    className="mobile-orders-picker-backdrop"
                    onClick={() => setTransportPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-orders-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select transport mode"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-orders-picker-heading">
                            <h3>Select Transport Mode</h3>

                            <button
                                type="button"
                                onClick={() => setTransportPickerOpen(false)}
                                aria-label="Close transport mode selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-orders-picker-options">
                            {TRANSPORT_OPTIONS.map((option) => (
                                <button
                                    type="button"
                                    key={option.value}
                                    className={
                                        form.transportMode === option.value
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleTransportSelect(option.value)
                                    }
                                >
                                    <span>{option.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Order Status picker */}
            {statusPickerOpen && (
                <div
                    className="mobile-orders-picker-backdrop"
                    onClick={() => setStatusPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-orders-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select order status"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-orders-picker-heading">
                            <h3>Select Order Status</h3>

                            <button
                                type="button"
                                onClick={() => setStatusPickerOpen(false)}
                                aria-label="Close order status selector"
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-orders-picker-options">
                            {ORDER_STATUSES.map((status) => (
                                <button
                                    type="button"
                                    key={status}
                                    className={
                                        form.orderStatus === status
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleStatusSelect(status)
                                    }
                                >
                                    <span>
                                        {status.replaceAll("_", " ")}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrdersForm;
