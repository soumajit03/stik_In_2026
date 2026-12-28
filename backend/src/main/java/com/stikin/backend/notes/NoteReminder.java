package com.stikin.backend.notes;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Embedded reminder metadata mirroring frontend {@code NoteReminder}.
 * Stores canonical UTC {@code scheduledAt} alongside local wall-clock fields for DST-safe display.
 */
public record NoteReminder(
        @NotNull(message = "scheduledAt is required.")
        Instant scheduledAt,

        @NotBlank(message = "localDate is required.")
        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "localDate must use YYYY-MM-DD format.")
        String localDate,

        @NotBlank(message = "localTime is required.")
        @Pattern(regexp = "^([01]\\d|2[0-3]):([0-5]\\d)$", message = "localTime must use HH:mm format.")
        String localTime,

        @NotBlank(message = "scheduleId is required.")
        @Size(max = 100, message = "scheduleId must not exceed 100 characters.")
        String scheduleId,

        Instant notifiedAt,

        Instant dismissedAt
) {}
