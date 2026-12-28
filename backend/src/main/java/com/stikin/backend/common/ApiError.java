package com.stikin.backend.common;

import java.time.Instant;

/**
 * Standard error payload returned by {@link GlobalExceptionHandler}.
 */
public record ApiError(
        boolean success,
        int status,
        String error,
        String message,
        String path,
        Instant timestamp
) {
    public static ApiError of(int status, String error, String message, String path) {
        return new ApiError(false, status, error, message, path, Instant.now());
    }
}
