package com.ravi.leavemanager;

public record LeaveSummaryResponse(long pending, long approved, long rejected) {
}