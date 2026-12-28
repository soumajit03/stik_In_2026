package com.stikin.backend.auth;

/**
 * Thrown when registration attempts to use an email address that already exists.
 */
public class EmailAlreadyExistsException extends RuntimeException {

    public EmailAlreadyExistsException() {
        super("An account with this email already exists.");
    }
}
