package com.ravi.leavemanager;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record LeaveRequestDto(
        @NotNull LocalDate fromDate,
        @NotNull LocalDate toDate,
        @NotBlank String reason) {
}