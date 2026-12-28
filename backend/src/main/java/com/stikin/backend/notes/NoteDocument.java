package com.stikin.backend.notes;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document mirroring frontend {@code StickyNoteRecord} with explicit user ownership.
 */
@Document(collection = "notes")
@CompoundIndexes({
        @CompoundIndex(name = "idx_notes_user_pinned_updated", def = "{'userId': 1, 'pinned': -1, 'updatedAt': -1}"),
        @CompoundIndex(name = "idx_notes_user_group", def = "{'userId': 1, 'groupId': 1}"),
        @CompoundIndex(name = "idx_notes_user_reminder", def = "{'userId': 1, 'reminder.scheduledAt': 1}")
})
public class NoteDocument {

    public static final String DEFAULT_GROUP_ID = "general";

    @Id
    private String id;

    @NotBlank(message = "User ID is required.")
    @Indexed
    private String userId;

    @NotNull(message = "Title must not be null.")
    @Size(max = 200, message = "Note title must not exceed 200 characters.")
    private String title = "";

    @NotNull(message = "Content must not be null.")
    @Size(max = 20000, message = "Note content must not exceed 20000 characters.")
    private String content = "";

    @NotBlank(message = "groupId is required.")
    @Size(max = 80, message = "groupId must not exceed 80 characters.")
    private String groupId = DEFAULT_GROUP_ID;

    @NotNull(message = "Note color is required.")
    private NoteColor color = NoteColor.DEFAULT;

    private boolean pinned;

    @Valid
    private NoteLayout layout;

    @Valid
    private NoteReminder reminder;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public NoteDocument() {
    }

    public NoteDocument(String userId, String title, String content) {
        this.userId = userId;
        this.title = title == null ? "" : title.trim();
        this.content = content == null ? "" : content;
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
        this.title = title == null ? "" : title.trim();
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content == null ? "" : content;
    }

    public String getGroupId() {
        return groupId;
    }

    public void setGroupId(String groupId) {
        this.groupId = (groupId == null || groupId.isBlank()) ? DEFAULT_GROUP_ID : groupId.trim();
    }

    public NoteColor getColor() {
        return color;
    }

    public void setColor(NoteColor color) {
        this.color = color == null ? NoteColor.DEFAULT : color;
    }

    public boolean isPinned() {
        return pinned;
    }

    public void setPinned(boolean pinned) {
        this.pinned = pinned;
    }

    public NoteLayout getLayout() {
        return layout;
    }

    public void setLayout(NoteLayout layout) {
        this.layout = layout;
    }

    public NoteReminder getReminder() {
        return reminder;
    }

    public void setReminder(NoteReminder reminder) {
        this.reminder = reminder;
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
