package com.productmanagement.server.common;

import java.io.Serializable;
import java.time.Instant;
import java.util.List;

/**
 * Single envelope for every REST response, success or failure:
 * {@code {success, message, data, errors, timestamp}}.
 * {@code data} is null on failure; {@code errors} is empty on success.
 * Serializable so instances (via DTOs) can be stored in the Redis cache.
 */
public record ApiResponse<T>(
        boolean success,
        String message,
        T data,
        List<String> errors,
        Instant timestamp) implements Serializable {

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>(true, message, data, List.of(), Instant.now());
    }

    public static <T> ApiResponse<T> success(T data) {
        return success(data, "Operation completed successfully");
    }

    public static <T> ApiResponse<T> failure(String message) {
        return new ApiResponse<>(false, message, null, List.of(), Instant.now());
    }

    public static <T> ApiResponse<T> failure(String message, List<String> errors) {
        // Defensive copy: callers must not mutate the response after the fact.
        return new ApiResponse<>(false, message, null, List.copyOf(errors), Instant.now());
    }
}
