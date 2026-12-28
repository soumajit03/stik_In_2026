package com.stikin.backend.tasks;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document mirroring the frontend {@code TaskRecord} contract with explicit user ownership.
 * Local calendar dates ({@code dueDate}, {@code recurrenceAnchorDate}, {@code occurrenceDate})
 * are stored as {@code YYYY-MM-DD} strings to avoid UTC timezone drift.
 */
@Document(collection = "tasks")
@CompoundIndexes({
        @CompoundIndex(name = "idx_tasks_user_due", def = "{'userId': 1, 'dueDate': 1}"),
        @CompoundIndex(name = "idx_tasks_user_completed", def = "{'userId': 1, 'completed': 1}"),
        @CompoundIndex(name = "idx_tasks_user_series", def = "{'userId': 1, 'recurrenceSeriesId': 1}")
})
public class TaskDocument {

    private static final String ISO_DATE_REGEX = "^\\d{4}-\\d{2}-\\d{2}$";
    private static final String TIME_24H_REGEX = "^([01]\\d|2[0-3]):([0-5]\\d)$";

    @Id
    private String id;

    @NotBlank(message = "User ID is required.")
    @Indexed
    private String userId;

    @NotBlank(message = "Task title is required.")
    @Size(max = 200, message = "Task title must not exceed 200 characters.")
    private String title;

    @Size(max = 4000, message = "Task description must not exceed 4000 characters.")
    private String description;

    /** Kept as String so legacy and future Settings-managed custom categories are preserved. */
    @NotBlank(message = "Category is required.")
    @Size(max = 60, message = "Category must not exceed 60 characters.")
    private String category = "Personal";

    @NotNull(message = "Priority is required.")
    private TaskPriority priority = TaskPriority.MEDIUM;

    @Size(max = 30, message = "A task cannot have more than 30 tags.")
    private List<@NotBlank @Size(max = 40) String> tags = new ArrayList<>();

    @Pattern(regexp = ISO_DATE_REGEX, message = "dueDate must use YYYY-MM-DD format.")
    private String dueDate;

    @Pattern(regexp = TIME_24H_REGEX, message = "dueTime must use 24-hour HH:mm format.")
    private String dueTime;

    private boolean completed;

    private Instant completedAt;

    private boolean missed;

    private Instant missedAt;

    private boolean todayFocus;

    private RecurrenceFrequency recurrenceFrequency = RecurrenceFrequency.NONE;

    @Size(max = 100, message = "recurrenceSeriesId must not exceed 100 characters.")
    private String recurrenceSeriesId;

    @Pattern(regexp = ISO_DATE_REGEX, message = "recurrenceAnchorDate must use YYYY-MM-DD format.")
    private String recurrenceAnchorDate;

    @Pattern(regexp = ISO_DATE_REGEX, message = "occurrenceDate must use YYYY-MM-DD format.")
    private String occurrenceDate;

    private Boolean recurrenceEnabled;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public TaskDocument() {
    }

    public TaskDocument(String userId, String title, String category, TaskPriority priority) {
        this.userId = userId;
        this.title = title == null ? null : title.trim();
        this.category = category == null ? "Personal" : category.trim();
        this.priority = priority == null ? TaskPriority.MEDIUM : priority;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title == null ? null : title.trim();
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category == null ? null : category.trim();
    }

    public TaskPriority getPriority() {
        return priority;
    }

    public void setPriority(TaskPriority priority) {
        this.priority = priority;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags == null ? new ArrayList<>() : new ArrayList<>(tags);
    }

    public String getDueDate() {
        return dueDate;
    }

    public void setDueDate(String dueDate) {
        this.dueDate = dueDate;
    }

    public String getDueTime() {
        return dueTime;
    }

    public void setDueTime(String dueTime) {
        this.dueTime = dueTime;
    }

    public boolean isCompleted() {
        return completed;
    }

    public void setCompleted(boolean completed) {
        this.completed = completed;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(Instant completedAt) {
        this.completedAt = completedAt;
    }

    public boolean isMissed() {
        return missed;
    }

    public void setMissed(boolean missed) {
        this.missed = missed;
    }

    public Instant getMissedAt() {
        return missedAt;
    }

    public void setMissedAt(Instant missedAt) {
        this.missedAt = missedAt;
    }

    public boolean isTodayFocus() {
        return todayFocus;
    }

    public void setTodayFocus(boolean todayFocus) {
        this.todayFocus = todayFocus;
    }

    public RecurrenceFrequency getRecurrenceFrequency() {
        return recurrenceFrequency;
    }

    public void setRecurrenceFrequency(RecurrenceFrequency recurrenceFrequency) {
        this.recurrenceFrequency = recurrenceFrequency;
    }

    public String getRecurrenceSeriesId() {
        return recurrenceSeriesId;
    }

    public void setRecurrenceSeriesId(String recurrenceSeriesId) {
        this.recurrenceSeriesId = recurrenceSeriesId;
    }

    public String getRecurrenceAnchorDate() {
        return recurrenceAnchorDate;
    }

    public void setRecurrenceAnchorDate(String recurrenceAnchorDate) {
        this.recurrenceAnchorDate = recurrenceAnchorDate;
    }

    public String getOccurrenceDate() {
        return occurrenceDate;
    }

    public void setOccurrenceDate(String occurrenceDate) {
        this.occurrenceDate = occurrenceDate;
    }

    public Boolean getRecurrenceEnabled() {
        return recurrenceEnabled;
    }

    public void setRecurrenceEnabled(Boolean recurrenceEnabled) {
        this.recurrenceEnabled = recurrenceEnabled;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
