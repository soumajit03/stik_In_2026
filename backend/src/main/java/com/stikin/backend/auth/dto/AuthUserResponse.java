package com.stikin.backend.auth.dto;

import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import java.time.Instant;

/**
 * Safe public user representation returned by authentication endpoints.
 * Explicitly omits password hashes and internal security fields.
 */
public record AuthUserResponse(
        String id,
        String email,
        String displayName,
        AccountStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static AuthUserResponse from(UserDocument user) {
        return new AuthUserResponse(
                user.getId(),
                user.getEmail(),
                user.getDisplayName(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
