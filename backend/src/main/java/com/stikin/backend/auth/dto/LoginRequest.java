package com.stikin.backend.auth.dto;

import com.stikin.backend.users.UserDocument;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Validated request payload for {@code POST /api/auth/login}.
 * Normalizes email before validation; password is never trimmed.
 */
public record LoginRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Email must be a valid email address.")
        @Size(max = 254, message = "Email must not exceed 254 characters.")
        String email,

        @NotBlank(message = "Password is required.")
        @Size(max = 72, message = "Password must not exceed 72 characters.")
        String password,

        boolean rememberMe
) {
    public LoginRequest {
        email = UserDocument.normalizeEmail(email);
    }
}
