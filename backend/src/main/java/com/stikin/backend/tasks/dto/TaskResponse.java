package com.stikin.backend.tasks.dto;

import com.stikin.backend.tasks.RecurrenceFrequency;
import com.stikin.backend.tasks.TaskDocument;
import com.stikin.backend.tasks.TaskPriority;
import java.time.Instant;
import java.util.List;

/**
 * Safe API representation of a task mirroring the frontend {@code TaskRecord} shape.
 */
public record TaskResponse(
        String id,
        String title,
        String description,
        String category,
        TaskPriority priority,
        List<String> tags,
        String dueDate,
        String dueTime,
        boolean isCompleted,
        Instant completedAt,
        boolean isMissed,
        Instant missedAt,
        boolean isTodayFocus,
        RecurrenceFrequency recurrenceFrequency,
        String recurrenceSeriesId,
        String recurrenceAnchorDate,
        String occurrenceDate,
        Boolean recurrenceEnabled,
        Instant createdAt,
        Instant updatedAt
) {
    public static TaskResponse from(TaskDocument doc) {
        return new TaskResponse(
                doc.getId(),
                doc.getTitle(),
                doc.getDescription(),
                doc.getCategory(),
                doc.getPriority(),
                doc.getTags() == null ? List.of() : List.copyOf(doc.getTags()),
                doc.getDueDate(),
                doc.getDueTime(),
                doc.isCompleted(),
                doc.getCompletedAt(),
                doc.isMissed(),
                doc.getMissedAt(),
                doc.isTodayFocus(),
                doc.getRecurrenceFrequency(),
                doc.getRecurrenceSeriesId(),
                doc.getRecurrenceAnchorDate(),
                doc.getOccurrenceDate(),
                doc.getRecurrenceEnabled(),
                doc.getCreatedAt(),
                doc.getUpdatedAt()
        );
    }
}
