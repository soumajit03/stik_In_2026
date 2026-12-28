package com.stikin.backend.notes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for {@code POST /api/notes/groups}.
 * Optional {@code groupKey} is normalized; if omitted, a slug is derived from {@code name}.
 */
public record CreateNoteGroupRequest(
        @NotBlank(message = "Group name is required.")
        @Size(max = 40, message = "Group name must not exceed 40 characters.")
        String name,

        @Size(max = 80, message = "groupKey must not exceed 80 characters.")
        String groupKey
) {}
