package com.stikin.backend.common;

/**
 * Thrown when a request conflicts with existing state (e.g., duplicate unique key per user).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
