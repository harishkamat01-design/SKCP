
import { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, apiPut } from "../../../services/api";

const ATTENDANCE_STATUSES = [
    { value: "PRESENT", label: "Present" },
    { value: "ABSENT", label: "Absent" },
    { value: "HOLIDAY", label: "Holiday" },
];

const DAY_TYPES = [
    { value: "FULL_DAY", label: "Full Day" },
    { value: "HALF_DAY", label: "Half Day" },
];

const getLocalDateString = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const INITIAL_FORM = {
    labourId: "",
    attendanceDate: getLocalDateString(),
    attendanceStatus: "PRESENT",
    dayType: "FULL_DAY",
    leaveReason: "",
    remarks: "",
};

const getLabourName = (labour) =>
    labour?.labourName || "Unnamed Labour";

export default function AttendanceForm({
    mode = "add",
    attendance = null,
    onBack,
    onSuccess,
}) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState(INITIAL_FORM);
    const [labours, setLabours] = useState([]);
    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const [labourPickerOpen, setLabourPickerOpen] = useState(false);
    const [attendanceStatusPickerOpen, setAttendanceStatusPickerOpen] =
        useState(false);
    const [dayTypePickerOpen, setDayTypePickerOpen] = useState(false);

    useEffect(() => {
        let mounted = true;

        const loadData = async () => {
            try {
                const response = await apiGet("/api/labours");

                const records = Array.isArray(response?.data)
                    ? response.data
                    : Array.isArray(response?.data?.data)
                        ? response.data.data
                        : Array.isArray(response)
                            ? response
                            : [];

                if (mounted) {
                    setLabours(records);
                }

                if (isEdit && attendance && mounted) {
                    setForm({
                        labourId: String(
                            attendance.labourId ??
                            attendance.labour?.labourId ??
                            ""
                        ),
                        attendanceDate: attendance.attendanceDate
                            ? String(attendance.attendanceDate).slice(0, 10)
                            : "",
                        attendanceStatus:
                            attendance.attendanceStatus || "PRESENT",
                        dayType: attendance.dayType || "FULL_DAY",
                        leaveReason: attendance.leaveReason || "",
                        remarks: attendance.remarks || "",
                    });
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err?.message ||
                        "Unable to load attendance information."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            mounted = false;
        };
    }, [isEdit, attendance]);

    const selectedLabour = useMemo(
        () =>
            labours.find(
                (item) =>
                    String(item.labourId) === String(form.labourId)
            ) || null,
        [labours, form.labourId]
    );

    const selectedAttendanceStatus = ATTENDANCE_STATUSES.find(
        (item) => item.value === form.attendanceStatus
    );

    const selectedDayType = DAY_TYPES.find(
        (item) => item.value === form.dayType
    );

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "attendanceStatus" && value !== "ABSENT"
                ? { leaveReason: "" }
                : {}),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: "",
            ...(name === "attendanceStatus"
                ? { leaveReason: "" }
                : {}),
        }));

        setError("");
    };

    const handleLabourSelect = (labour) => {
        setForm((previous) => ({
            ...previous,
            labourId: String(labour.labourId),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            labourId: "",
        }));

        setLabourPickerOpen(false);
        setError("");
    };

    const handleAttendanceStatusSelect = (status) => {
        setForm((previous) => ({
            ...previous,
            attendanceStatus: status,
            ...(status !== "ABSENT" ? { leaveReason: "" } : {}),
        }));

        setFieldErrors((previous) => ({
            ...previous,
            attendanceStatus: "",
            leaveReason: "",
        }));

        setAttendanceStatusPickerOpen(false);
        setError("");
    };

    const handleDayTypeSelect = (dayType) => {
        setForm((previous) => ({
            ...previous,
            dayType,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            dayType: "",
        }));

        setDayTypePickerOpen(false);
        setError("");
    };

    const validateForm = () => {
        const errors = {};

        if (!isEdit && !form.labourId) {
            errors.labourId = "Please select a labour.";
        }

        if (!form.attendanceDate) {
            errors.attendanceDate = "Attendance date is required.";
        }

        if (
            !ATTENDANCE_STATUSES.some(
                (item) => item.value === form.attendanceStatus
            )
        ) {
            errors.attendanceStatus =
                "Please select a valid attendance status.";
        }

        if (
            !DAY_TYPES.some(
                (item) => item.value === form.dayType
            )
        ) {
            errors.dayType = "Please select a valid day type.";
        }

        if (
            form.attendanceStatus === "ABSENT" &&
            !form.leaveReason.trim()
        ) {
            errors.leaveReason =
                "Leave reason is required for absent attendance.";
        }

        setFieldErrors(errors);

        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (saving || !validateForm()) return;

        const labourId = isEdit
            ? attendance?.labourId ?? attendance?.labour?.labourId
            : form.labourId;

        if (!labourId) {
            setError("Unable to identify the selected labour.");
            return;
        }

        const payload = {
            labourId: Number(labourId),
            attendanceDate: form.attendanceDate,
            attendanceStatus: form.attendanceStatus,
            dayType: form.dayType,
            leaveReason:
                form.attendanceStatus === "ABSENT"
                    ? form.leaveReason.trim()
                    : null,
            remarks: form.remarks.trim() || null,
        };

        setSaving(true);
        setError("");

        try {
            if (isEdit) {
                await apiPut(
                    `/api/attendance/${attendance.attendanceId}`,
                    payload
                );
            } else {
                await apiPost("/api/attendance", payload);
            }

            onSuccess?.();
        } catch (err) {
            setError(
                err?.message ||
                (isEdit
                    ? "Unable to update attendance."
                    : "Unable to create attendance.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="mobile-attendance-page">
                <div className="mobile-attendance-state">
                    Loading attendance information...
                </div>
            </div>
        );
    }

    return (
        <div className="mobile-attendance-page mobile-attendance-form-page">
            <div className="mobile-attendance-page-header">
                <div>
                    <h2>
                        {isEdit ? "Edit Attendance" : "Add Attendance"}
                    </h2>
                    <p>
                        {isEdit
                            ? "Update attendance information"
                            : "Enter the daily labour attendance"}
                    </p>
                </div>

                <button
                    type="button"
                    className="mobile-attendance-back-button"
                    onClick={onBack}
                    disabled={saving}
                >
                    ← Back
                </button>
            </div>

            {error && (
                <div className="mobile-attendance-error">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError("")}
                        aria-label="Close error"
                    >
                        ×
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
                <section className="mobile-attendance-form-section">
                    <h3>Labour Information</h3>
                    <p>Select the labour for this attendance record.</p>

                    <div className="mobile-attendance-form-grid">
                        <div className="mobile-attendance-field">
                            <label>
                                Labour
                                <span className="mobile-attendance-required">*</span>
                            </label>

                            {isEdit ? (
                                <div className="mobile-attendance-readonly-field">
                                    <strong>
                                        {getLabourName(
                                            selectedLabour ||
                                            attendance?.labour ||
                                            {
                                                labourName: attendance?.labourName,
                                            }
                                        )}
                                    </strong>
                                    <span>
                                        ID: {form.labourId || "—"}
                                    </span>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    className={`mobile-attendance-picker-trigger ${
                                        fieldErrors.labourId ? "has-error" : ""
                                    }`}
                                    onClick={() => setLabourPickerOpen(true)}
                                >
                                    <span>
                                        {selectedLabour
                                            ? `${getLabourName(selectedLabour)} (ID: ${selectedLabour.labourId})`
                                            : "Select labour"}
                                    </span>
                                    <span>⌄</span>
                                </button>
                            )}

                            {fieldErrors.labourId && (
                                <span className="mobile-attendance-field-error">
                                    {fieldErrors.labourId}
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                <section className="mobile-attendance-form-section">
                    <h3>Attendance Information</h3>
                    <p>Enter the date and attendance status.</p>

                    <div className="mobile-attendance-form-grid">
                        <div className="mobile-attendance-field">
                            <label htmlFor="attendanceDate">
                                Attendance Date
                                <span className="mobile-attendance-required">*</span>
                            </label>

                            <input
                                id="attendanceDate"
                                name="attendanceDate"
                                type="date"
                                value={form.attendanceDate}
                                onChange={handleChange}
                                className={
                                    fieldErrors.attendanceDate
                                        ? "has-error"
                                        : ""
                                }
                            />

                            {fieldErrors.attendanceDate && (
                                <span className="mobile-attendance-field-error">
                                    {fieldErrors.attendanceDate}
                                </span>
                            )}
                        </div>

                        <div className="mobile-attendance-field">
                            <label>
                                Attendance Status
                                <span className="mobile-attendance-required">*</span>
                            </label>

                            <button
                                type="button"
                                className={`mobile-attendance-picker-trigger ${
                                    fieldErrors.attendanceStatus ? "has-error" : ""
                                }`}
                                onClick={() =>
                                    setAttendanceStatusPickerOpen(true)
                                }
                            >
                                <span>
                                    {selectedAttendanceStatus?.label ||
                                        "Select attendance status"}
                                </span>
                                <span>⌄</span>
                            </button>

                            {fieldErrors.attendanceStatus && (
                                <span className="mobile-attendance-field-error">
                                    {fieldErrors.attendanceStatus}
                                </span>
                            )}
                        </div>

                        <div className="mobile-attendance-field">
                            <label>
                                Day Type
                                <span className="mobile-attendance-required">*</span>
                            </label>

                            <button
                                type="button"
                                className={`mobile-attendance-picker-trigger ${
                                    fieldErrors.dayType ? "has-error" : ""
                                }`}
                                onClick={() => setDayTypePickerOpen(true)}
                            >
                                <span>
                                    {selectedDayType?.label || "Select day type"}
                                </span>
                                <span>⌄</span>
                            </button>

                            {fieldErrors.dayType && (
                                <span className="mobile-attendance-field-error">
                                    {fieldErrors.dayType}
                                </span>
                            )}
                        </div>

                        {form.attendanceStatus === "ABSENT" && (
                            <div className="mobile-attendance-field">
                                <label htmlFor="leaveReason">
                                    Leave Reason
                                    <span className="mobile-attendance-required">*</span>
                                </label>

                                <textarea
                                    id="leaveReason"
                                    name="leaveReason"
                                    value={form.leaveReason}
                                    onChange={handleChange}
                                    placeholder="Enter reason for absence"
                                    rows={3}
                                    className={
                                        fieldErrors.leaveReason
                                            ? "has-error"
                                            : ""
                                    }
                                />

                                {fieldErrors.leaveReason && (
                                    <span className="mobile-attendance-field-error">
                                        {fieldErrors.leaveReason}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="mobile-attendance-field">
                            <label htmlFor="remarks">
                                Remarks
                            </label>

                            <textarea
                                id="remarks"
                                name="remarks"
                                value={form.remarks}
                                onChange={handleChange}
                                placeholder="Enter remarks (optional)"
                                rows={3}
                            />
                        </div>
                    </div>
                </section>

                <div className="mobile-attendance-form-actions">
                    <button
                        type="button"
                        className="secondary"
                        onClick={onBack}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="primary"
                        disabled={saving}
                    >
                        {saving
                            ? "Saving..."
                            : isEdit
                                ? "Update Attendance"
                                : "Save Attendance"}
                    </button>
                </div>
            </form>

            {/* Labour Picker */}
            {labourPickerOpen && (
                <div
                    className="mobile-attendance-picker-backdrop"
                    onClick={() => setLabourPickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-attendance-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select labour"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-attendance-picker-heading">
                            <strong>Select Labour</strong>
                            <button
                                type="button"
                                onClick={() => setLabourPickerOpen(false)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-attendance-picker-options">
                            {labours
                                .filter(
                                    (labour) =>
                                        String(labour.status || "").toUpperCase() ===
                                        "ACTIVE"
                                )
                                .map((labour) => (
                                    <button
                                        type="button"
                                        key={labour.labourId}
                                        className={
                                            String(form.labourId) ===
                                            String(labour.labourId)
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() =>
                                            handleLabourSelect(labour)
                                        }
                                    >
                                        <span>
                                            <strong>
                                                {getLabourName(labour)}
                                            </strong>
                                            <small>
                                                ID: {labour.labourId}
                                            </small>
                                        </span>

                                        {String(form.labourId) ===
                                            String(labour.labourId) && (
                                            <span>✓</span>
                                        )}
                                    </button>
                                ))}

                            {labours.filter(
                                (labour) =>
                                    String(labour.status || "").toUpperCase() ===
                                    "ACTIVE"
                            ).length === 0 && (
                                <p className="mobile-attendance-picker-empty">
                                    No active labour records found.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Attendance Status Picker */}
            {attendanceStatusPickerOpen && (
                <div
                    className="mobile-attendance-picker-backdrop"
                    onClick={() =>
                        setAttendanceStatusPickerOpen(false)
                    }
                    role="presentation"
                >
                    <div
                        className="mobile-attendance-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select attendance status"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-attendance-picker-heading">
                            <strong>Select Attendance Status</strong>
                            <button
                                type="button"
                                onClick={() =>
                                    setAttendanceStatusPickerOpen(false)
                                }
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-attendance-picker-options">
                            {ATTENDANCE_STATUSES.map((status) => (
                                <button
                                    type="button"
                                    key={status.value}
                                    className={
                                        form.attendanceStatus === status.value
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleAttendanceStatusSelect(status.value)
                                    }
                                >
                                    {status.label}

                                    {form.attendanceStatus === status.value && (
                                        <span>✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Day Type Picker */}
            {dayTypePickerOpen && (
                <div
                    className="mobile-attendance-picker-backdrop"
                    onClick={() => setDayTypePickerOpen(false)}
                    role="presentation"
                >
                    <div
                        className="mobile-attendance-picker-sheet"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Select day type"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mobile-attendance-picker-heading">
                            <strong>Select Day Type</strong>
                            <button
                                type="button"
                                onClick={() => setDayTypePickerOpen(false)}
                            >
                                ×
                            </button>
                        </div>

                        <div className="mobile-attendance-picker-options">
                            {DAY_TYPES.map((dayType) => (
                                <button
                                    type="button"
                                    key={dayType.value}
                                    className={
                                        form.dayType === dayType.value
                                            ? "selected"
                                            : ""
                                    }
                                    onClick={() =>
                                        handleDayTypeSelect(dayType.value)
                                    }
                                >
                                    {dayType.label}

                                    {form.dayType === dayType.value && (
                                        <span>✓</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
