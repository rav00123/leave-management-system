package com.ravi.leavemanager;

public record UserResponse(Long id, String name, String email, Role role, String managerName) {
}