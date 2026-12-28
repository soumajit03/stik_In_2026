package com.stikin.backend.users.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Validated request payload for {@code PUT /api/profile}.
 * Only {@code displayName} is mutable right now; email changes remain immutable until
 * a verified email-change workflow is specified. Protected fields ({@code id}, {@code status},
 * {@code passwordHash}) are intentionally absent and cannot be modified.
 */
public record UpdateProfileRequest(
        @NotBlank(message = "Display name is required.")
        @Size(min = 2, max = 80, message = "Display name must be between 2 and 80 characters.")
        String displayName
) {
    public UpdateProfileRequest {
        displayName = displayName == null ? null : displayName.trim();
    }
}
