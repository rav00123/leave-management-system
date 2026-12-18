package com.ravi.leavemanager;

import jakarta.validation.constraints.NotNull;

public record RoleUpdateRequest(@NotNull Role role) {
}