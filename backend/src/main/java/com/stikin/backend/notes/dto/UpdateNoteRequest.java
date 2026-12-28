package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.notes.NoteLayout;
import com.stikin.backend.notes.NoteReminder;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

/**
 * Request payload for {@code PUT /api/notes/{id}}.
 * Omitted ({@code null}) fields preserve existing persisted metadata.
 * Use {@code clearLayout} / {@code clearReminder} to explicitly remove layout or reminder data.
 */
public record UpdateNoteRequest(
        @Size(max = 200, message = "Note title must not exceed 200 characters.")
        String title,

        @Size(max = 20000, message = "Note content must not exceed 20000 characters.")
        String content,

        @Size(max = 80, message = "groupId must not exceed 80 characters.")
        String groupId,

        NoteColor color,

        Boolean pinned,

        @Valid
        NoteLayout layout,

        @Valid
        NoteReminder reminder,

        Boolean clearLayout,

        Boolean clearReminder
) {}
