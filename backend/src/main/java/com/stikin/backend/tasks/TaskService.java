package com.stikin.backend.tasks;

import com.stikin.backend.common.ResourceNotFoundException;
import com.stikin.backend.tasks.dto.CreateTaskRequest;
import com.stikin.backend.tasks.dto.TaskResponse;
import com.stikin.backend.tasks.dto.UpdateTaskRequest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

/**
 * Ownership-scoped Task service backed by MongoDB.
 * Every query and mutation requires the authenticated caller's {@code userId}.
 */
@Service
public class TaskService {

    private static final String DEFAULT_CATEGORY = "Personal";
    private static final String TASK_NOT_FOUND_MESSAGE = "Task not found.";

    private final TaskRepository taskRepository;
    private final MongoTemplate mongoTemplate;

    public TaskService(TaskRepository taskRepository, MongoTemplate mongoTemplate) {
        this.taskRepository = taskRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public TaskResponse createTask(String userId, CreateTaskRequest request) {
        String title = requireTrimmed(request.title(), "Task title is required.");
        String category = (request.category() == null || request.category().isBlank())
                ? DEFAULT_CATEGORY
                : request.category().trim();
        TaskPriority priority = request.priority() == null ? TaskPriority.MEDIUM : request.priority();

        validateCalendarDate(request.dueDate(), "dueDate");
        validateCalendarDate(request.recurrenceAnchorDate(), "recurrenceAnchorDate");
        validateCalendarDate(request.occurrenceDate(), "occurrenceDate");

        TaskDocument doc = new TaskDocument(userId, title, category, priority);
        doc.setDescription(request.description() == null ? null : request.description().trim());
        doc.setTags(normalizeTags(request.tags()));
        doc.setDueDate(request.dueDate());
        doc.setDueTime(blankToNull(request.dueTime()));
        doc.setTodayFocus(Boolean.TRUE.equals(request.isTodayFocus()));

        boolean completed = Boolean.TRUE.equals(request.isCompleted());
        doc.setCompleted(completed);
        doc.setCompletedAt(completed ? (request.completedAt() != null ? request.completedAt() : Instant.now()) : null);

        boolean missed = Boolean.TRUE.equals(request.isMissed());
        doc.setMissed(missed);
        doc.setMissedAt(missed ? (request.missedAt() != null ? request.missedAt() : Instant.now()) : null);

        RecurrenceFrequency frequency = request.recurrenceFrequency() == null
                ? RecurrenceFrequency.NONE
                : request.recurrenceFrequency();
        doc.setRecurrenceFrequency(frequency);
        if (frequency != RecurrenceFrequency.NONE) {
            doc.setRecurrenceSeriesId(blankToNull(request.recurrenceSeriesId()) != null
                    ? request.recurrenceSeriesId().trim()
                    : "series-" + UUID.randomUUID());
            String anchor = request.recurrenceAnchorDate() != null
                    ? request.recurrenceAnchorDate()
                    : request.dueDate();
            doc.setRecurrenceAnchorDate(anchor);
            doc.setOccurrenceDate(request.occurrenceDate() != null ? request.occurrenceDate() : request.dueDate());
            doc.setRecurrenceEnabled(request.recurrenceEnabled() == null ? Boolean.TRUE : request.recurrenceEnabled());
        } else {
            doc.setRecurrenceSeriesId(blankToNull(request.recurrenceSeriesId()));
            doc.setRecurrenceAnchorDate(request.recurrenceAnchorDate());
            doc.setOccurrenceDate(request.occurrenceDate());
            doc.setRecurrenceEnabled(request.recurrenceEnabled());
        }

        return TaskResponse.from(taskRepository.save(doc));
    }

    public List<TaskResponse> listTasks(
            String userId,
            Boolean completed,
            Boolean missed,
            String dueDate,
            String category,
            TaskPriority priority,
            String recurrenceSeriesId
    ) {
        Criteria criteria = Criteria.where("userId").is(userId);
        if (completed != null) {
            criteria = criteria.and("completed").is(completed);
        }
        if (missed != null) {
            criteria = criteria.and("missed").is(missed);
        }
        if (dueDate != null && !dueDate.isBlank()) {
            validateCalendarDate(dueDate, "dueDate");
            criteria = criteria.and("dueDate").is(dueDate.trim());
        }
        if (category != null && !category.isBlank()) {
            criteria = criteria.and("category").is(category.trim());
        }
        if (priority != null) {
            criteria = criteria.and("priority").is(priority);
        }
        if (recurrenceSeriesId != null && !recurrenceSeriesId.isBlank()) {
            criteria = criteria.and("recurrenceSeriesId").is(recurrenceSeriesId.trim());
        }

        Query query = Query.query(criteria).with(Sort.by(Sort.Order.desc("createdAt")));
        return mongoTemplate.find(query, TaskDocument.class).stream()
                .map(TaskResponse::from)
                .toList();
    }

    public TaskResponse getTask(String userId, String taskId) {
        TaskDocument doc = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(TASK_NOT_FOUND_MESSAGE));
        return TaskResponse.from(doc);
    }

    public TaskResponse updateTask(String userId, String taskId, UpdateTaskRequest request) {
        TaskDocument doc = taskRepository.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(TASK_NOT_FOUND_MESSAGE));

        if (request.title() != null) {
            doc.setTitle(requireTrimmed(request.title(), "Task title must not be blank."));
        }
        if (Boolean.TRUE.equals(request.clearDescription())) {
            doc.setDescription(null);
        } else if (request.description() != null) {
            doc.setDescription(request.description().trim());
        }
        if (request.category() != null) {
            doc.setCategory(requireTrimmed(request.category(), "Category must not be blank."));
        }
        if (request.priority() != null) {
            doc.setPriority(request.priority());
        }
        if (request.tags() != null) {
            doc.setTags(normalizeTags(request.tags()));
        }
        if (Boolean.TRUE.equals(request.clearDueDate())) {
            doc.setDueDate(null);
        } else if (request.dueDate() != null) {
            validateCalendarDate(request.dueDate(), "dueDate");
            doc.setDueDate(request.dueDate());
        }
        if (Boolean.TRUE.equals(request.clearDueTime())) {
            doc.setDueTime(null);
        } else if (request.dueTime() != null) {
            doc.setDueTime(blankToNull(request.dueTime()));
        }
        if (request.isTodayFocus() != null) {
            doc.setTodayFocus(request.isTodayFocus());
        }
        if (request.isCompleted() != null) {
            boolean completed = request.isCompleted();
            doc.setCompleted(completed);
            if (completed) {
                doc.setCompletedAt(request.completedAt() != null
                        ? request.completedAt()
                        : (doc.getCompletedAt() != null ? doc.getCompletedAt() : Instant.now()));
            } else {
                doc.setCompletedAt(null);
            }
        } else if (request.completedAt() != null && doc.isCompleted()) {
            doc.setCompletedAt(request.completedAt());
        }
        if (request.isMissed() != null) {
            boolean missed = request.isMissed();
            doc.setMissed(missed);
            if (missed) {
                doc.setMissedAt(request.missedAt() != null
                        ? request.missedAt()
                        : (doc.getMissedAt() != null ? doc.getMissedAt() : Instant.now()));
            } else {
                doc.setMissedAt(null);
            }
        } else if (request.missedAt() != null && doc.isMissed()) {
            doc.setMissedAt(request.missedAt());
        }
        if (request.recurrenceFrequency() != null) {
            doc.setRecurrenceFrequency(request.recurrenceFrequency());
            if (request.recurrenceFrequency() != RecurrenceFrequency.NONE
                    && doc.getRecurrenceSeriesId() == null
                    && blankToNull(request.recurrenceSeriesId()) == null) {
                doc.setRecurrenceSeriesId("series-" + UUID.randomUUID());
            }
            if (request.recurrenceFrequency() != RecurrenceFrequency.NONE
                    && doc.getRecurrenceEnabled() == null
                    && request.recurrenceEnabled() == null) {
                doc.setRecurrenceEnabled(Boolean.TRUE);
            }
        }
        if (request.recurrenceSeriesId() != null) {
            doc.setRecurrenceSeriesId(blankToNull(request.recurrenceSeriesId()));
        }
        if (request.recurrenceAnchorDate() != null) {
            validateCalendarDate(request.recurrenceAnchorDate(), "recurrenceAnchorDate");
            doc.setRecurrenceAnchorDate(request.recurrenceAnchorDate());
        }
        if (request.occurrenceDate() != null) {
            validateCalendarDate(request.occurrenceDate(), "occurrenceDate");
            doc.setOccurrenceDate(request.occurrenceDate());
        }
        if (request.recurrenceEnabled() != null) {
            doc.setRecurrenceEnabled(request.recurrenceEnabled());
        }

        return TaskResponse.from(taskRepository.save(doc));
    }

    public void deleteTask(String userId, String taskId) {
        long deleted = taskRepository.deleteByIdAndUserId(taskId, userId);
        if (deleted == 0) {
            throw new ResourceNotFoundException(TASK_NOT_FOUND_MESSAGE);
        }
    }

    static List<String> normalizeTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) {
            return new ArrayList<>();
        }
        Map<String, String> unique = new LinkedHashMap<>();
        for (String tag : tags) {
            if (tag == null) {
                continue;
            }
            String trimmed = tag.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            unique.putIfAbsent(trimmed.toLowerCase(Locale.ROOT), trimmed);
        }
        return new ArrayList<>(unique.values());
    }

    private static String requireTrimmed(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }

    private static String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private static void validateCalendarDate(String value, String fieldName) {
        if (value == null) {
            return;
        }
        try {
            LocalDate.parse(value.trim());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException(fieldName + " must be a valid calendar date (YYYY-MM-DD).");
        }
    }
}
