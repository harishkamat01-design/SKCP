
import { useCallback, useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import { apiGet, apiDelete } from "../../../services/api";
import MobilePagination from "../../components/common/MobilePagination";
import MobileConfirmDialog from "../../components/common/MobileConfirmDialog";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const SORT_OPTIONS = [
    { value: "attendanceId", label: "Attendance ID" },
    { value: "attendanceDate", label: "Date" },
    { value: "labourName", label: "Labour Name" },
    { value: "attendanceStatus", label: "Attendance" },
    { value: "dayType", label: "Day Type" },
    { value: "dailyRate", label: "Daily Rate" },
];

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getLabourName = (attendance) =>
    attendance?.labourName ||
    attendance?.labour?.labourName ||
    "—";

const getDailyRate = (attendance) =>
    Number(
        attendance?.dailyRate ??
        attendance?.labourDailyRate ??
        attendance?.labour?.dailyRate ??
        0
    );

const getDailyAmount = (attendance) => {
    const status = String(
        attendance?.attendanceStatus || ""
    ).toUpperCase();

    const dayType = String(
        attendance?.dayType || "FULL_DAY"
    ).toUpperCase();

    const dailyRate = getDailyRate(attendance);

    if (dayType === "HALF_DAY") {
        return dailyRate * 0.5;
    }

    if (status === "PRESENT" && dayType === "FULL_DAY") {
        return dailyRate;
    }

    return 0;
};

const getStatusClass = (status) => {
    switch (String(status || "").toUpperCase()) {
        case "PRESENT":
            return "is-present";
        case "ABSENT":
            return "is-absent";
        case "HOLIDAY":
            return "is-holiday";
        default:
            return "is-unknown";
    }
};

const getLabourId = (attendance) =>
    attendance?.labourId ??
    attendance?.labour?.labourId ??
    "";

const getDateString = (value) =>
    String(value || "").slice(0, 10);

const getMondayDateString = (value = new Date()) => {
    let date;

    if (typeof value === "string") {
        const [year, month, day] = value.split("-").map(Number);
        date = new Date(year, month - 1, day);
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        date = new Date();
    }

    date.setHours(0, 0, 0, 0);

    const dayOfWeek = date.getDay();
    const difference = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

    date.setDate(date.getDate() + difference);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const addDaysToDateString = (value, days) => {
    if (!value) return "";

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    date.setDate(date.getDate() + days);

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
    ].join("-");
};

const formatPdfDate = (value) => {
    if (!value) return "—";

    const date = new Date(`${getDateString(value)}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return getDateString(value);
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatPdfCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDayType = (value) => {
    const dayType = String(value || "").toUpperCase();

    if (dayType === "HALF_DAY") return "Half Day";
    if (dayType === "FULL_DAY") return "Full Day";

    return value || "—";
};

const getPdfStatus = (value) =>
    String(value || "—").toUpperCase();

const addPdfHeader = (doc, title) => {
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("Shree Kundodari Cement Products", 12, 18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title, pageWidth - 12, 18, {
        align: "right",
    });

    doc.setLineWidth(0.4);
    doc.line(12, 23, pageWidth - 12, 23);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    return 30;
};

const addPdfFooter = (doc) => {
    const pageCount = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    for (let page = 1; page <= pageCount; page += 1) {
        doc.setPage(page);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);

        doc.text(
            "SKCP - Kumta - 581343, Karnataka",
            pageWidth / 2,
            pageHeight - 10,
            { align: "center" }
        );

        doc.text(
            `Page ${page} of ${pageCount}`,
            pageWidth - 12,
            pageHeight - 10,
            { align: "right" }
        );
    }
};

const addPdfTableHeader = (doc, y) => {
    const columns = [
        { label: "ID", x: 12 },
        { label: "Date", x: 25 },
        { label: "Labour", x: 43 },
        { label: "Attendance", x: 78 },
        { label: "Day Type", x: 106 },
        { label: "Daily Rate", x: 133 },
        { label: "Amount", x: 161 },
        { label: "Status", x: 184 },
    ];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);

    columns.forEach((column) => {
        doc.text(column.label, column.x, y);
    });

    doc.setLineWidth(0.25);
    doc.line(12, y + 2, 198, y + 2);

    doc.setFont("helvetica", "normal");

    return y + 8;
};

// FIX: Table now starts at the position supplied by the PDF handler.
const addPdfAttendanceRows = (
    doc,
    records,
    startY = 30,
    fallbackLabourName = ""
) => {
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = addPdfTableHeader(doc, startY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);

    records.forEach((attendance) => {
        if (y > pageHeight - 20) {
            doc.addPage();
            y = 20;
            y = addPdfTableHeader(doc, y);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
        }

        const labourName =
            getLabourName(attendance) !== "—"
                ? getLabourName(attendance)
                : fallbackLabourName || "—";

        const row = [
            {
                value: String(attendance.attendanceId ?? "—"),
                x: 12,
            },
            {
                value: formatPdfDate(attendance.attendanceDate),
                x: 25,
            },
            {
                value: String(labourName),
                x: 43,
            },
            {
                value: getPdfStatus(attendance.attendanceStatus),
                x: 78,
            },
            {
                value: formatDayType(attendance.dayType),
                x: 106,
            },
            {
                value: formatPdfCurrency(getDailyRate(attendance)),
                x: 133,
            },
            {
                value: formatPdfCurrency(getDailyAmount(attendance)),
                x: 161,
            },
            {
                value: getPdfStatus(attendance.status),
                x: 184,
            },
        ];

        row.forEach((column) => {
            doc.text(column.value, column.x, y, {
                maxWidth: column.x === 43 ? 33 : 25,
            });
        });

        y += 7;
    });

    return y;
};

export default function AttendanceList({ onAdd, onView, onEdit }) {
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [searchKeyword, setSearchKeyword] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const [sortKey, setSortKey] = useState("attendanceId");
    const [sortDirection, setSortDirection] = useState("desc");

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState("");

    // Weekly attendance state
    const [showWeeklyAttendance, setShowWeeklyAttendance] =
        useState(false);
    const [labours, setLabours] = useState([]);
    const [laboursLoading, setLaboursLoading] = useState(false);
    const [labourPickerOpen, setLabourPickerOpen] = useState(false);
    const [selectedLabourId, setSelectedLabourId] = useState("");
    const [weekStartDate, setWeekStartDate] = useState(
        getMondayDateString()
    );
    const [weeklySummaryVisible, setWeeklySummaryVisible] =
        useState(false);
    const [weeklyError, setWeeklyError] = useState("");

    const fetchAttendance = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiGet("/api/attendance");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            setAttendanceRecords(records);
        } catch (err) {
            setError(
                err?.message || "Unable to load attendance records."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const filteredAttendance = useMemo(() => {
        const keyword = searchKeyword.trim().toLowerCase();

        const filtered = attendanceRecords.filter((attendance) => {
            const labourName = getLabourName(attendance);

            const matchesSearch =
                !keyword ||
                [
                    attendance.attendanceId,
                    attendance.labourId,
                    labourName,
                    attendance.attendanceDate,
                    attendance.attendanceStatus,
                    attendance.dayType,
                    attendance.status,
                ].some((value) =>
                    String(value ?? "").toLowerCase().includes(keyword)
                );

            const attendanceDate = getDateString(
                attendance.attendanceDate
            );

            const matchesFrom =
                !dateFrom || attendanceDate >= dateFrom;

            const matchesTo =
                !dateTo || attendanceDate <= dateTo;

            return matchesSearch && matchesFrom && matchesTo;
        });

        return [...filtered].sort((a, b) => {
            const first =
                sortKey === "labourName"
                    ? getLabourName(a)
                    : sortKey === "dailyRate"
                        ? getDailyRate(a)
                        : a?.[sortKey];

            const second =
                sortKey === "labourName"
                    ? getLabourName(b)
                    : sortKey === "dailyRate"
                        ? getDailyRate(b)
                        : b?.[sortKey];

            let comparison;

            if (
                sortKey === "attendanceId" ||
                sortKey === "dailyRate"
            ) {
                comparison =
                    Number(first || 0) - Number(second || 0);
            } else {
                comparison = String(first ?? "").localeCompare(
                    String(second ?? ""),
                    undefined,
                    {
                        numeric: true,
                        sensitivity: "base",
                    }
                );
            }

            return sortDirection === "asc"
                ? comparison
                : -comparison;
        });
    }, [
        attendanceRecords,
        searchKeyword,
        dateFrom,
        dateTo,
        sortKey,
        sortDirection,
    ]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredAttendance.length / pageSize)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedAttendance = filteredAttendance.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
    );

    const totalDailyAmount = useMemo(
        () =>
            filteredAttendance.reduce(
                (total, attendance) =>
                    total + getDailyAmount(attendance),
                0
            ),
        [filteredAttendance]
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [
        searchKeyword,
        dateFrom,
        dateTo,
        sortKey,
        sortDirection,
        pageSize,
    ]);

    const handlePageSizeChange = (newPageSize) => {
        setPageSize(Number(newPageSize));
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearchKeyword("");
        setDateFrom("");
        setDateTo("");
        setCurrentPage(1);
    };

    const hasFilters =
        searchKeyword.trim() || dateFrom || dateTo;

    const handleDelete = async () => {
        if (!deleteTarget || deleting) return;

        setDeleting(true);

        try {
            await apiDelete(
                `/api/attendance/${deleteTarget.attendanceId}`
            );

            setAttendanceRecords((previous) =>
                previous.filter(
                    (item) =>
                        item.attendanceId !== deleteTarget.attendanceId
                )
            );

            setDeleteTarget(null);
            setToast("Attendance record deleted successfully.");
        } catch (err) {
            setToast(
                err?.message || "Unable to delete attendance record."
            );
        } finally {
            setDeleting(false);
        }
    };

    const handleSortDirection = () => {
        setSortDirection((previous) =>
            previous === "asc" ? "desc" : "asc"
        );
    };

    // Load active labours for the weekly summary picker.
    const handleOpenWeeklyAttendance = async () => {
        setShowWeeklyAttendance((previous) => !previous);
        setWeeklyError("");
        setWeeklySummaryVisible(false);

        if (showWeeklyAttendance || labours.length > 0) {
            return;
        }

        setLaboursLoading(true);

        try {
            const response = await apiGet("/api/labours");

            const records = Array.isArray(response?.data)
                ? response.data
                : Array.isArray(response?.data?.data)
                    ? response.data.data
                    : Array.isArray(response)
                        ? response
                        : [];

            const activeLabours = records.filter(
                (labour) =>
                    String(labour.status || "").toUpperCase() ===
                    "ACTIVE"
            );

            setLabours(activeLabours);
        } catch (err) {
            setWeeklyError(
                err?.message || "Unable to load labour records."
            );
        } finally {
            setLaboursLoading(false);
        }
    };

    const selectedLabour = useMemo(
        () =>
            labours.find(
                (labour) =>
                    String(labour.labourId ?? labour.id) ===
                    String(selectedLabourId)
            ) || null,
        [labours, selectedLabourId]
    );

    const weeklyEndDate = useMemo(
        () => addDaysToDateString(weekStartDate, 6),
        [weekStartDate]
    );

    const weeklyAttendanceRecords = useMemo(() => {
        if (!selectedLabourId || !weekStartDate) {
            return [];
        }

        return attendanceRecords
            .filter((attendance) => {
                const labourId = getLabourId(attendance);
                const attendanceDate = getDateString(
                    attendance.attendanceDate
                );

                return (
                    String(labourId) === String(selectedLabourId) &&
                    attendanceDate >= weekStartDate &&
                    attendanceDate <= weeklyEndDate
                );
            })
            .sort((a, b) => {
                const dateComparison = getDateString(
                    b.attendanceDate
                ).localeCompare(
                    getDateString(a.attendanceDate)
                );

                if (dateComparison !== 0) {
                    return dateComparison;
                }

                return (
                    Number(b.attendanceId || 0) -
                    Number(a.attendanceId || 0)
                );
            });
    }, [
        attendanceRecords,
        selectedLabourId,
        weekStartDate,
        weeklyEndDate,
    ]);

    const weeklyCounts = useMemo(() => {
        return weeklyAttendanceRecords.reduce(
            (counts, attendance) => {
                const status = String(
                    attendance.attendanceStatus || ""
                ).toUpperCase();

                if (status === "PRESENT") counts.present += 1;
                if (status === "ABSENT") counts.absent += 1;
                if (status === "HOLIDAY") counts.holiday += 1;

                return counts;
            },
            {
                present: 0,
                absent: 0,
                holiday: 0,
            }
        );
    }, [weeklyAttendanceRecords]);

    const weeklyTotalAmount = useMemo(
        () =>
            weeklyAttendanceRecords.reduce(
                (total, attendance) =>
                    total + getDailyAmount(attendance),
                0
            ),
        [weeklyAttendanceRecords]
    );

    const handleWeekDateChange = (value) => {
        if (!value) {
            setWeekStartDate("");
            setWeeklySummaryVisible(false);
            return;
        }

        setWeekStartDate(getMondayDateString(value));
        setWeeklySummaryVisible(false);
        setWeeklyError("");
    };

    const handleViewWeeklyAttendance = () => {
        if (!selectedLabourId) {
            setWeeklyError("Please select a labour.");
            setWeeklySummaryVisible(false);
            return;
        }

        if (!weekStartDate) {
            setWeeklyError("Please select a week.");
            setWeeklySummaryVisible(false);
            return;
        }

        setWeeklyError("");
        setWeeklySummaryVisible(true);
    };

    const handleClearWeeklyFilters = () => {
        setSelectedLabourId("");
        setWeekStartDate(getMondayDateString());
        setWeeklySummaryVisible(false);
        setWeeklyError("");
    };

    // Daily Attendance PDF - uses current search/date-filtered records.
    const handleDownloadDailyPdf = () => {
        if (!filteredAttendance.length) {
            setToast("No attendance records available to export.");
            return;
        }

        const doc = new jsPDF("p", "mm", "a4");
        let y = addPdfHeader(doc, "DAILY ATTENDANCE LIST");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Attendance Information", 12, y);
        y += 7;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        const attendancePeriod =
            dateFrom || dateTo
                ? `${dateFrom ? formatPdfDate(dateFrom) : "Beginning"} - ${
                    dateTo ? formatPdfDate(dateTo) : "Latest"
                }`
                : "All Dates";

        const information = [
            `Attendance Period: ${attendancePeriod}`,
            `Search: ${searchKeyword.trim() || "All Attendance"}`,
            `Total Records: ${filteredAttendance.length}`,
        ];

        information.forEach((line) => {
            doc.text(line, 12, y);
            y += 5;
        });

        y += 3;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Attendance Records", 12, y);

        // FIX: Start table below the Attendance Records heading.
        y += 5;
        y = addPdfAttendanceRows(
            doc,
            filteredAttendance,
            y
        );

        if (y > doc.internal.pageSize.getHeight() - 35) {
            doc.addPage();
            y = 20;
        }

        y += 4;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);

        doc.text(
            `Total Attendance Records: ${filteredAttendance.length}`,
            105,
            y
        );

        y += 6;

        doc.text(
            `Total Daily Amount: ${formatPdfCurrency(totalDailyAmount)}`,
            105,
            y
        );

        addPdfFooter(doc);

        doc.save(
            `SKCP-Daily-Attendance-${dateFrom || "All"}-to-${
                dateTo || "Dates"
            }.pdf`
        );
    };

    // Weekly Attendance PDF - uses the selected labour and full week.
    const handleDownloadWeeklyPdf = () => {
        if (
            !selectedLabourId ||
            !weekStartDate ||
            weeklyAttendanceRecords.length === 0
        ) {
            return;
        }

        const labourName =
            getLabourName(weeklyAttendanceRecords[0]) !== "—"
                ? getLabourName(weeklyAttendanceRecords[0])
                : selectedLabour?.labourName || "Labour";

        const doc = new jsPDF("p", "mm", "a4");
        let y = addPdfHeader(
            doc,
            "WEEKLY ATTENDANCE SUMMARY"
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Weekly Attendance Information", 12, y);
        y += 7;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);

        const information = [
            `Labour ID: ${selectedLabourId}`,
            `Labour: ${labourName}`,
            `Week Start: ${formatPdfDate(weekStartDate)}`,
            `Week End: ${formatPdfDate(weeklyEndDate)}`,
            `Total Records: ${weeklyAttendanceRecords.length}`,
        ];

        information.forEach((line) => {
            doc.text(line, 12, y);
            y += 5;
        });

        y += 3;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);

        doc.text(
            `Present Days: ${weeklyCounts.present}`,
            12,
            y
        );

        doc.text(
            `Absent Days: ${weeklyCounts.absent}`,
            75,
            y
        );

        doc.text(
            `Holiday Days: ${weeklyCounts.holiday}`,
            135,
            y
        );

        y += 8;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text("Attendance Records", 12, y);

        // FIX: Pass startY and fallback labour name separately.
        y += 5;
        y = addPdfAttendanceRows(
            doc,
            weeklyAttendanceRecords,
            y,
            labourName
        );

        if (y > doc.internal.pageSize.getHeight() - 35) {
            doc.addPage();
            y = 20;
        }

        y += 4;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);

        doc.text(
            `Total Attendance Records: ${weeklyAttendanceRecords.length}`,
            105,
            y
        );

        y += 6;

        doc.text(
            `Weekly Amount: ${formatPdfCurrency(weeklyTotalAmount)}`,
            105,
            y
        );

        addPdfFooter(doc);

        const safeLabourName = String(
            labourName || "Labour"
        )
            .replace(/[^a-zA-Z0-9-_]/g, "-")
            .replace(/-+/g, "-");

        doc.save(
            `SKCP-Weekly-Attendance-${safeLabourName}-${weekStartDate}.pdf`
        );
    };

    return (
        <div className="mobile-attendance-page">
            <div className="mobile-attendance-page-header">
                <div>
                    <h2>Attendance</h2>
                    <p>Manage daily labour attendance</p>
                </div>

                <button
                    type="button"
                    className="mobile-attendance-add-button"
                    onClick={onAdd}
                >
                    <span>+</span> Add
                </button>
            </div>

            <button
                type="button"
                className="mobile-attendance-weekly-toggle"
                onClick={handleOpenWeeklyAttendance}
            >
                {showWeeklyAttendance
                    ? "Hide Weekly Summary"
                    : "Weekly Attendance Summary"}
            </button>

            {showWeeklyAttendance && (
                <section className="mobile-attendance-weekly-panel">
                    <div className="mobile-attendance-weekly-heading">
                        <h3>Weekly Attendance Summary</h3>
                        <p>
                            Select a labour and week to view attendance.
                        </p>
                    </div>

                    <div className="mobile-attendance-weekly-fields">
                        <div className="mobile-attendance-weekly-field">
                            <label>Labour</label>

                            <button
                                type="button"
                                className="mobile-attendance-picker-trigger"
                                onClick={() =>
                                    setLabourPickerOpen(true)
                                }
                                disabled={laboursLoading}
                            >
                                <span>
                                    {laboursLoading
                                        ? "Loading labours..."
                                        : selectedLabour
                                            ? selectedLabour.labourName
                                            : "Select Labour"}
                                </span>
                                <span>⌄</span>
                            </button>
                        </div>

                        <div className="mobile-attendance-weekly-field">
                            <label htmlFor="attendance-week-start">
                                Select Week
                            </label>

                            <input
                                id="attendance-week-start"
                                type="date"
                                value={weekStartDate}
                                onChange={(event) =>
                                    handleWeekDateChange(
                                        event.target.value
                                    )
                                }
                            />

                            {weekStartDate && (
                                <small>
                                    {formatDate(weekStartDate)} -{" "}
                                    {formatDate(weeklyEndDate)}
                                </small>
                            )}
                        </div>
                    </div>

                    {weeklyError && (
                        <div className="mobile-attendance-error">
                            {weeklyError}
                        </div>
                    )}

                    <div className="mobile-attendance-weekly-actions">
                        <button
                            type="button"
                            className="primary"
                            onClick={handleViewWeeklyAttendance}
                            disabled={laboursLoading}
                        >
                            View Weekly Attendance
                        </button>

                        <button
                            type="button"
                            className="secondary"
                            onClick={handleClearWeeklyFilters}
                        >
                            Clear
                        </button>
                    </div>

                    {weeklySummaryVisible && (
                        <div className="mobile-attendance-weekly-result">
                            <div className="mobile-attendance-weekly-result-heading">
                                <h4>{selectedLabour?.labourName || "Labour"}</h4>
                                <p>
                                    {formatDate(weekStartDate)} -{" "}
                                    {formatDate(weeklyEndDate)}
                                </p>
                            </div>

                            <div className="mobile-attendance-weekly-counts">
                                <div className="present">
                                    <span>Present</span>
                                    <strong>{weeklyCounts.present}</strong>
                                </div>

                                <div className="absent">
                                    <span>Absent</span>
                                    <strong>{weeklyCounts.absent}</strong>
                                </div>

                                <div className="holiday">
                                    <span>Holiday</span>
                                    <strong>{weeklyCounts.holiday}</strong>
                                </div>
                            </div>

                            {weeklyAttendanceRecords.length === 0 ? (
                                <div className="mobile-attendance-weekly-empty">
                                    No attendance records found for the
                                    selected labour and week.
                                </div>
                            ) : (
                                <>
                                    <div className="mobile-attendance-weekly-records">
                                        {weeklyAttendanceRecords.map(
                                            (attendance) => {
                                                const status = String(
                                                    attendance.attendanceStatus ||
                                                    ""
                                                ).toUpperCase();

                                                return (
                                                    <article
                                                        className="mobile-attendance-weekly-record"
                                                        key={
                                                            attendance.attendanceId
                                                        }
                                                    >
                                                        <div>
                                                            <strong>
                                                                {formatDate(
                                                                    attendance.attendanceDate
                                                                )}
                                                            </strong>
                                                            <span>
                                                                {formatDayType(
                                                                    attendance.dayType
                                                                )}
                                                            </span>
                                                        </div>

                                                        <div>
                                                            <span
                                                                className={`mobile-attendance-status ${getStatusClass(status)}`}
                                                            >
                                                                {status || "UNKNOWN"}
                                                            </span>
                                                            <strong>
                                                                {formatCurrency(
                                                                    getDailyAmount(
                                                                        attendance
                                                                    )
                                                                )}
                                                            </strong>
                                                        </div>
                                                    </article>
                                                );
                                            }
                                        )}
                                    </div>

                                    <div className="mobile-attendance-weekly-total">
                                        <span>
                                            {weeklyAttendanceRecords.length}{" "}
                                            total records
                                        </span>
                                        <strong>
                                            Weekly Amount:{" "}
                                            {formatCurrency(
                                                weeklyTotalAmount
                                            )}
                                        </strong>
                                    </div>
                                </>
                            )}

                            <button
                                type="button"
                                className="mobile-attendance-weekly-download"
                                onClick={handleDownloadWeeklyPdf}
                                disabled={
                                    weeklyAttendanceRecords.length === 0
                                }
                            >
                                Download Weekly PDF
                            </button>
                        </div>
                    )}

                    {labourPickerOpen && (
                        <div
                            className="mobile-attendance-picker-backdrop"
                            onClick={() =>
                                setLabourPickerOpen(false)
                            }
                        >
                            <div
                                className="mobile-attendance-picker-sheet"
                                onClick={(event) =>
                                    event.stopPropagation()
                                }
                            >
                                <div className="mobile-attendance-picker-heading">
                                    <strong>Select Labour</strong>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setLabourPickerOpen(false)
                                        }
                                        aria-label="Close labour picker"
                                    >
                                        ×
                                    </button>
                                </div>

                                <div className="mobile-attendance-picker-options">
                                    {laboursLoading ? (
                                        <div className="mobile-attendance-picker-empty">
                                            Loading labours...
                                        </div>
                                    ) : labours.length === 0 ? (
                                        <div className="mobile-attendance-picker-empty">
                                            No active labours found.
                                        </div>
                                    ) : (
                                        labours.map((labour) => {
                                            const labourId =
                                                labour.labourId ?? labour.id;

                                            const isSelected =
                                                String(labourId) ===
                                                String(selectedLabourId);

                                            return (
                                                <button
                                                    type="button"
                                                    key={labourId}
                                                    className={
                                                        isSelected
                                                            ? "selected"
                                                            : ""
                                                    }
                                                    onClick={() => {
                                                        setSelectedLabourId(
                                                            String(labourId)
                                                        );
                                                        setWeeklySummaryVisible(
                                                            false
                                                        );
                                                        setWeeklyError("");
                                                        setLabourPickerOpen(
                                                            false
                                                        );
                                                    }}
                                                >
                                                    <span>
                                                        {labour.labourName}
                                                        <small>
                                                            ID: {labourId}
                                                        </small>
                                                    </span>

                                                    {isSelected && (
                                                        <span>✓</span>
                                                    )}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            )}

            <div className="mobile-attendance-toolbar">
                <div className="mobile-attendance-filter-heading">
                    <span>Search Attendance</span>

                    {hasFilters && (
                        <button
                            type="button"
                            className="mobile-attendance-clear-filter"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <input
                    className="mobile-attendance-search"
                    type="search"
                    value={searchKeyword}
                    onChange={(event) =>
                        setSearchKeyword(event.target.value)
                    }
                    placeholder="Search ID, labour, status..."
                />

                <div className="mobile-attendance-date-filters">
                    <div>
                        <label htmlFor="attendance-date-from">
                            From Date
                        </label>
                        <input
                            id="attendance-date-from"
                            type="date"
                            value={dateFrom}
                            max={dateTo || undefined}
                            onChange={(event) =>
                                setDateFrom(event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="attendance-date-to">
                            To Date
                        </label>
                        <input
                            id="attendance-date-to"
                            type="date"
                            value={dateTo}
                            min={dateFrom || undefined}
                            onChange={(event) =>
                                setDateTo(event.target.value)
                            }
                        />
                    </div>
                </div>

                <div className="mobile-attendance-sort-row">
                    <label htmlFor="attendance-sort">
                        Sort by
                    </label>

                    <select
                        id="attendance-sort"
                        value={sortKey}
                        onChange={(event) =>
                            setSortKey(event.target.value)
                        }
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="mobile-attendance-sort-direction"
                        onClick={handleSortDirection}
                        aria-label={`Sort ${
                            sortDirection === "asc"
                                ? "descending"
                                : "ascending"
                        }`}
                    >
                        {sortDirection === "asc" ? "↑" : "↓"}
                    </button>
                </div>
            </div>

            {error && (
                <div className="mobile-attendance-error">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={fetchAttendance}
                    >
                        Retry
                    </button>
                </div>
            )}

            {loading ? (
                <div className="mobile-attendance-state">
                    Loading attendance records...
                </div>
            ) : paginatedAttendance.length === 0 ? (
                <div className="mobile-attendance-empty">
                    <div>📋</div>
                    <strong>
                        {hasFilters
                            ? "No matching attendance found"
                            : "No attendance records found"}
                    </strong>
                    <p>
                        {hasFilters
                            ? "Try changing your search or date filters."
                            : "Add an attendance record to get started."}
                    </p>

                    {!hasFilters && (
                        <button type="button" onClick={onAdd}>
                            + Add
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="mobile-attendance-results">
                        {paginatedAttendance.map((attendance) => {
                            const status = String(
                                attendance.attendanceStatus || ""
                            ).toUpperCase();

                            const recordStatus = String(
                                attendance.status || ""
                            ).toUpperCase();

                            return (
                                <article
                                    className="mobile-attendance-card"
                                    key={attendance.attendanceId}
                                >
                                    <div className="mobile-attendance-card-heading">
                                        <div className="mobile-attendance-identity">
                                            <div className="mobile-attendance-avatar">
                                                📋
                                            </div>

                                            <div className="mobile-attendance-identity-text">
                                                <strong>
                                                    {getLabourName(attendance)}
                                                </strong>
                                                <span>
                                                    ID:{" "}
                                                    {attendance.attendanceId ?? "—"}
                                                </span>
                                            </div>
                                        </div>

                                        <span
                                            className={`mobile-attendance-status ${getStatusClass(status)}`}
                                        >
                                            {status || "UNKNOWN"}
                                        </span>
                                    </div>

                                    <div className="mobile-attendance-card-details">
                                        <div>
                                            <span>Attendance Date</span>
                                            <strong>
                                                {formatDate(
                                                    attendance.attendanceDate
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Labour ID</span>
                                            <strong>
                                                {attendance.labourId ?? "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Day Type</span>
                                            <strong>
                                                {attendance.dayType === "HALF_DAY"
                                                    ? "Half Day"
                                                    : attendance.dayType === "FULL_DAY"
                                                        ? "Full Day"
                                                        : attendance.dayType || "—"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Daily Rate</span>
                                            <strong>
                                                {formatCurrency(
                                                    getDailyRate(attendance)
                                                )}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Daily Amount</span>
                                            <strong>
                                                {formatCurrency(
                                                    getDailyAmount(attendance)
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mobile-attendance-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => onView(attendance)}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onEdit(attendance)}
                                        >
                                            Edit
                                        </button>

                                        {recordStatus === "ACTIVE" ? (
                                            <button
                                                type="button"
                                                className="delete"
                                                onClick={() =>
                                                    setDeleteTarget(attendance)
                                                }
                                            >
                                                Delete
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    <MobilePagination
                        totalRecords={filteredAttendance.length}
                        currentPage={safePage}
                        pageSize={pageSize}
                        onPageChange={setCurrentPage}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </>
            )}

            <div className="mobile-attendance-total">
                <span>
                    {filteredAttendance.length} total records
                </span>
                <strong>
                    Total Amount: {formatCurrency(totalDailyAmount)}
                </strong>
            </div>

            <button
                type="button"
                className="mobile-attendance-daily-download"
                onClick={handleDownloadDailyPdf}
                disabled={filteredAttendance.length === 0}
            >
                Download Daily Attendance PDF
            </button>

            <MobileConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete attendance?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete the attendance record for ${getLabourName(deleteTarget)}?`
                        : ""
                }
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
                loading={deleting}
                danger
            />

            {toast && (
                <div className="mobile-attendance-toast">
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
