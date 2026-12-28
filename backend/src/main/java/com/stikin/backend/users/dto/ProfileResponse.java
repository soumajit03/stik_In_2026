package com.stikin.backend.users.dto;

import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import java.time.Instant;

/**
 * Safe public representation of the authenticated user's profile.
 * Never exposes password hashes, remember-me tokens, session IDs, or internal security metadata.
 */
public record ProfileResponse(
        String id,
        String displayName,
        String email,
        AccountStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static ProfileResponse from(UserDocument user) {
        return new ProfileResponse(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                user.getStatus(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
