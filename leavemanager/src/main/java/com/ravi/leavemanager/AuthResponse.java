package com.ravi.leavemanager;

// token = the short-lived access token
public record AuthResponse(String token, String refreshToken) {
}