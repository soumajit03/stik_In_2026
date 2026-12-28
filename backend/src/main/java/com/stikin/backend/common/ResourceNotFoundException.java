package com.stikin.backend.common;

/**
 * Thrown when a requested domain record does not exist or is not accessible to the caller.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
