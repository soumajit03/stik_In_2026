package com.stikin.backend.notes;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document mirroring frontend {@code MyNotesDocument} (Quick pad structured blocks).
 * Keeps paragraphs and numbered-list items structured rather than flattening them.
 */
@Document(collection = "note_pads")
public class QuickPadDocument {

    @Id
    private String id;

    @NotBlank(message = "User ID is required.")
    @Indexed(unique = true)
    private String userId;

    @NotNull(message = "Blocks list must not be null.")
    private List<@Valid NoteEditorBlock> blocks = new ArrayList<>();

    @LastModifiedDate
    private Instant updatedAt;

    public QuickPadDocument() {
    }

    public QuickPadDocument(String userId, List<NoteEditorBlock> blocks) {
        this.userId = userId;
        this.blocks = blocks == null ? new ArrayList<>() : new ArrayList<>(blocks);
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

    public List<NoteEditorBlock> getBlocks() {
        return blocks;
    }

    public void setBlocks(List<NoteEditorBlock> blocks) {
        this.blocks = blocks == null ? new ArrayList<>() : new ArrayList<>(blocks);
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
