package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.notes.NoteLayout;
import com.stikin.backend.notes.NoteReminder;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Request payload for {@code POST /api/notes}.
 * Deliberately excludes {@code userId}; ownership comes from the authenticated principal.
 */
public record CreateNoteRequest(
        @NotNull(message = "Title must not be null.")
        @Size(max = 200, message = "Note title must not exceed 200 characters.")
        String title,

        @NotNull(message = "Content must not be null.")
        @Size(max = 20000, message = "Note content must not exceed 20000 characters.")
        String content,

        @Size(max = 80, message = "groupId must not exceed 80 characters.")
        String groupId,

        NoteColor color,

        Boolean pinned,

        @Valid
        NoteLayout layout,

        @Valid
        NoteReminder reminder
) {}
