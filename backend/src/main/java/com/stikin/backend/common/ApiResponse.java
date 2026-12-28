package com.stikin.backend.common;

import java.time.Instant;

/**
 * Standard response envelope returned by StikIn REST endpoints.
 */
public record ApiResponse<T>(
        boolean success,
        T data,
        String message,
        Instant timestamp
) {
    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, data, message, Instant.now());
    }

    public static <T> ApiResponse<T> ok(T data) {
        return ok(data, "Success");
    }
}
