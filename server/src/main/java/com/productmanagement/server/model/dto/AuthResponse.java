package com.productmanagement.server.model.dto;

import java.io.Serializable;

/** Returned by register/login. Clients send the token as {@code Authorization: Bearer <token>}. */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInMs,
        UserResponse user) implements Serializable {
}
