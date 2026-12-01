
import { useEffect, useState } from "react";

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "—";

    const dateString = String(value).slice(0, 10);
    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

function DetailRow({ label, value }) {
    return (
        <div className="mobile-attendance-detail-row">
            <span>{label}</span>
            <strong>{value || "—"}</strong>
        </div>
    );
}

const getLabourName = (record) =>
    record?.labourName ||
    record?.labour?.labourName ||
    "—";

const getDailyRate = (record) =>
    Number(
        record?.dailyRate ??
        record?.labourDailyRate ??
        record?.labour?.dailyRate ??
        0
    );

const getDailyAmount = (record) => {
    const status = String(
        record?.attendanceStatus || ""
    ).toUpperCase();

    const dayType = String(
        record?.dayType || "FULL_DAY"
    ).toUpperCase();

    const dailyRate = getDailyRate(record);

    if (dayType === "HALF_DAY") {
        return dailyRate * 0.5;
    }

    if (status === "PRESENT" && dayType === "FULL_DAY") {
        return dailyRate;
    }

    return 0;
};

export default function AttendanceDetails({
    attendance,
    onBack,
    onEdit,
}) {
    const [record, setRecord] = useState(attendance || null);

    useEffect(() => {
        setRecord(attendance || null);
    }, [attendance]);

    if (!record) {
        return (
            <div className="mobile-attendance-page">
                <div className="mobile-attendance-page-header">
                    <div>
                        <h2>Attendance Details</h2>
                        <p>Attendance information</p>
                    </div>

                    <button
                        type="button"
                        className="mobile-attendance-back-button"
                        onClick={onBack}
                    >
                        ← Back
                    </button>
                </div>

                <div className="mobile-attendance-error">
                    Attendance record is not available.
                </div>
            </div>
        );
    }

    const dailyRate = getDailyRate(record);
    const dailyAmount = getDailyAmount(record);

    const attendanceStatus = String(
        record.attendanceStatus || ""
    ).toUpperCase();

    const recordStatus = String(
        record.status || ""
    ).toUpperCase();

    const isActive = recordStatus === "ACTIVE";

    const statusClass =
        attendanceStatus === "PRESENT"
            ? "is-present"
            : attendanceStatus === "ABSENT"
                ? "is-absent"
                : attendanceStatus === "HOLIDAY"
                    ? "is-holiday"
                    : "is-unknown";

    return (
        <div className="mobile-attendance-page mobile-attendance-details-page">
            <div className="mobile-attendance-page-header">
                <div>
                    <h2>Attendance Details</h2>
                    <p>Complete attendance information</p>
                </div>

                <button
                    type="button"
                    className="mobile-attendance-back-button"
                    onClick={onBack}
                >
                    ← Back
                </button>
            </div>

            <section className="mobile-attendance-detail-card">
                <div className="mobile-attendance-detail-heading">
                    <div className="mobile-attendance-detail-avatar">
                        📋
                    </div>

                    <div className="mobile-attendance-detail-identity">
                        <h3>{getLabourName(record)}</h3>
                        <span>
                            Attendance ID: {record.attendanceId ?? "—"}
                        </span>
                    </div>

                    <span
                        className={`mobile-attendance-status ${statusClass}`}
                    >
                        {attendanceStatus || "UNKNOWN"}
                    </span>
                </div>

                <div className="mobile-attendance-detail-section">
                    <h4>Attendance Information</h4>

                    <DetailRow
                        label="Attendance ID"
                        value={record.attendanceId}
                    />

                    <DetailRow
                        label="Attendance Date"
                        value={formatDate(record.attendanceDate)}
                    />

                    <DetailRow
                        label="Attendance Status"
                        value={attendanceStatus}
                    />

                    <DetailRow
                        label="Day Type"
                        value={
                            record.dayType === "HALF_DAY"
                                ? "Half Day"
                                : record.dayType === "FULL_DAY"
                                    ? "Full Day"
                                    : record.dayType
                        }
                    />

                    <DetailRow
                        label="Record Status"
                        value={record.status}
                    />
                </div>

                <div className="mobile-attendance-detail-section">
                    <h4>Labour Information</h4>

                    <DetailRow
                        label="Labour ID"
                        value={
                            record.labourId ??
                            record.labour?.labourId
                        }
                    />

                    <DetailRow
                        label="Labour Name"
                        value={getLabourName(record)}
                    />

                    <DetailRow
                        label="Phone"
                        value={
                            record.phone ??
                            record.labour?.phone
                        }
                    />
                </div>

                <div className="mobile-attendance-detail-section">
                    <h4>Rate Information</h4>

                    <DetailRow
                        label="Daily Rate"
                        value={formatCurrency(dailyRate)}
                    />

                    <DetailRow
                        label="Attendance Amount"
                        value={formatCurrency(dailyAmount)}
                    />
                </div>

                {attendanceStatus === "ABSENT" && (
                    <div className="mobile-attendance-detail-section">
                        <h4>Absence Information</h4>

                        <DetailRow
                            label="Leave Reason"
                            value={record.leaveReason}
                        />
                    </div>
                )}

                <div className="mobile-attendance-detail-section">
                    <h4>Additional Information</h4>

                    <DetailRow
                        label="Remarks"
                        value={record.remarks}
                    />

                    <DetailRow
                        label="Created At"
                        value={formatDateTime(record.createdAt)}
                    />

                    <DetailRow
                        label="Updated At"
                        value={formatDateTime(record.updatedAt)}
                    />
                </div>

                <div className="mobile-attendance-detail-actions">
                    <button
                        type="button"
                        className="primary"
                        onClick={() => onEdit?.(record)}
                    >
                        Edit Attendance
                    </button>
                </div>
            </section>
        </div>
    );
}
