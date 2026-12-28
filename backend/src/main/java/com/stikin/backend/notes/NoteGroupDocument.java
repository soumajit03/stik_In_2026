package com.stikin.backend.notes;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document mirroring frontend {@code NoteGroup} with per-user uniqueness on {@code groupKey}.
 */
@Document(collection = "note_groups")
@CompoundIndex(name = "idx_note_groups_user_key", def = "{'userId': 1, 'groupKey': 1}", unique = true)
public class NoteGroupDocument {

    @Id
    private String id;

    @NotBlank(message = "User ID is required.")
    @Indexed
    private String userId;

    @NotBlank(message = "groupKey is required.")
    @Size(max = 80, message = "groupKey must not exceed 80 characters.")
    private String groupKey;

    @NotBlank(message = "Group name is required.")
    @Size(max = 40, message = "Group name must not exceed 40 characters.")
    private String name;

    private boolean isDefault;

    @CreatedDate
    private Instant createdAt;

    public NoteGroupDocument() {
    }

    public NoteGroupDocument(String userId, String groupKey, String name, boolean isDefault) {
        this.userId = userId;
        this.groupKey = groupKey == null ? null : groupKey.trim();
        this.name = name == null ? null : name.trim();
        this.isDefault = isDefault;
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

    public String getGroupKey() {
        return groupKey;
    }

    public void setGroupKey(String groupKey) {
        this.groupKey = groupKey == null ? null : groupKey.trim();
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name == null ? null : name.trim();
    }

    public boolean isDefault() {
        return isDefault;
    }

    public void setDefault(boolean aDefault) {
        isDefault = aDefault;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
