package com.stikin.backend.tasks.dto;

import com.stikin.backend.tasks.RecurrenceFrequency;
import com.stikin.backend.tasks.TaskPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/**
 * Request payload for {@code PUT /api/tasks/{id}}.
 * Omitted ({@code null}) fields preserve existing persisted metadata.
 * Use {@code clearDueDate}/{@code clearDueTime}/{@code clearDescription} to explicitly clear optional values.
 */
public record UpdateTaskRequest(
        @Size(max = 200, message = "Task title must not exceed 200 characters.")
        String title,

        @Size(max = 4000, message = "Task description must not exceed 4000 characters.")
        String description,

        @Size(max = 60, message = "Category must not exceed 60 characters.")
        String category,

        TaskPriority priority,

        @Size(max = 30, message = "A task cannot have more than 30 tags.")
        List<@NotBlank(message = "Tag must not be blank.") @Size(max = 40, message = "Tag must not exceed 40 characters.") String> tags,

        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "dueDate must use YYYY-MM-DD format.")
        String dueDate,

        @Pattern(regexp = "^([01]\\d|2[0-3]):([0-5]\\d)$", message = "dueTime must use 24-hour HH:mm format.")
        String dueTime,

        Boolean isCompleted,

        Instant completedAt,

        Boolean isMissed,

        Instant missedAt,

        Boolean isTodayFocus,

        RecurrenceFrequency recurrenceFrequency,

        @Size(max = 100, message = "recurrenceSeriesId must not exceed 100 characters.")
        String recurrenceSeriesId,

        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "recurrenceAnchorDate must use YYYY-MM-DD format.")
        String recurrenceAnchorDate,

        @Pattern(regexp = "^\\d{4}-\\d{2}-\\d{2}$", message = "occurrenceDate must use YYYY-MM-DD format.")
        String occurrenceDate,

        Boolean recurrenceEnabled,

        Boolean clearDescription,

        Boolean clearDueDate,

        Boolean clearDueTime
) {}
