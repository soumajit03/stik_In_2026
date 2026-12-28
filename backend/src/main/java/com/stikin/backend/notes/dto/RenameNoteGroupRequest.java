package com.stikin.backend.notes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for {@code PUT /api/notes/groups/{groupKey}}.
 */
public record RenameNoteGroupRequest(
        @NotBlank(message = "Group name is required.")
        @Size(max = 40, message = "Group name must not exceed 40 characters.")
        String name
) {}
