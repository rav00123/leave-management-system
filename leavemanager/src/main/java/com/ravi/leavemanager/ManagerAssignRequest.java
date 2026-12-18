package com.ravi.leavemanager;

import jakarta.validation.constraints.NotNull;

public record ManagerAssignRequest(@NotNull Long managerId) {
}