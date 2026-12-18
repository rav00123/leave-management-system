package com.ravi.leavemanager;

import java.time.LocalDate;

public record LeaveRequestResponse(
        Long id,
        String employeeName,
        String employeeEmail,
        LocalDate fromDate,
        LocalDate toDate,
        String reason,
        LeaveStatus status) {
}