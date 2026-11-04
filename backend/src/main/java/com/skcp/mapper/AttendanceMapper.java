
package com.skcp.mapper;

import com.skcp.dto.request.attendance.AttendanceCreateRequest;
import com.skcp.dto.request.attendance.AttendanceUpdateRequest;
import com.skcp.dto.response.attendance.AttendanceResponse;
//import com.skcp.dto.response.attendance.AttendanceSummaryResponse;
import com.skcp.entity.Attendance;

public class AttendanceMapper
{

    // ============================================================
    // CREATE REQUEST → ENTITY
    // ============================================================

    public static Attendance toEntity(
            AttendanceCreateRequest request
    )
    {
        Attendance attendance =
                new Attendance();

        attendance.setAttendanceDate(
                request.getAttendanceDate()
        );

        attendance.setAttendanceStatus(
                request.getAttendanceStatus()
        );

        attendance.setDayType(
                request.getDayType()
        );

        attendance.setLeaveReason(
                request.getLeaveReason()
        );

        attendance.setRemarks(
                request.getRemarks()
        );

        /*
         * Labour is resolved by Service.
         *
         * dailyRate is backend-controlled.
         *
         * dailyAmount is backend-controlled.
         *
         * status is backend-controlled.
         */

        return attendance;
    }


    // ============================================================
    // UPDATE REQUEST → EXISTING ENTITY
    // ============================================================

    public static void updateEntity(
            Attendance attendance,
            AttendanceUpdateRequest request
    )
    {
        attendance.setAttendanceDate(
                request.getAttendanceDate()
        );

        attendance.setAttendanceStatus(
                request.getAttendanceStatus()
        );
        attendance.setDayType(
                request.getDayType()
        );
        attendance.setLeaveReason(
                request.getLeaveReason()
        );

        attendance.setRemarks(
                request.getRemarks()
        );

        /*
         * Labour is resolved by Service.
         *
         * dailyRate is recalculated by Service.
         *
         * dailyAmount is recalculated by Service.
         *
         * status is NOT changed during normal update.
         */
    }


    // ============================================================
    // ENTITY → RESPONSE
    // ============================================================

    public static AttendanceResponse toResponse(
            Attendance attendance
    )
    {
        AttendanceResponse response =
                new AttendanceResponse();

        response.setAttendanceId(
                attendance.getAttendanceId()
        );

        response.setAttendanceDate(
                attendance.getAttendanceDate()
        );

        response.setAttendanceStatus(
                attendance.getAttendanceStatus()
        );
        response.setDayType(
                attendance.getDayType()
        );
        response.setLeaveReason(
                attendance.getLeaveReason()
        );


        if (attendance.getLabour() != null)
        {
            response.setLabourId(
                    attendance.getLabour().getLabourId()
            );

            response.setLabourName(
                    attendance.getLabour().getLabourName()
            );
        }


        response.setDailyRate(
                attendance.getDailyRate()
        );

        response.setDailyAmount(
                attendance.getDailyAmount()
        );

        response.setRemarks(
                attendance.getRemarks()
        );

        response.setStatus(
                attendance.getStatus()
        );

        response.setCreatedAt(
                attendance.getCreatedAt()
        );

        return response;
    }
}