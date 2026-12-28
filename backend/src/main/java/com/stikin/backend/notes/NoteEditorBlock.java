package com.stikin.backend.notes;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Structured block mirroring frontend {@code NoteEditorBlock} (preserves numbered-list structure).
 */
public record NoteEditorBlock(
        @NotBlank(message = "Block id is required.")
        @Size(max = 100, message = "Block id must not exceed 100 characters.")
        String id,

        @NotNull(message = "Block type is required.")
        NoteBlockType type,

        @NotNull(message = "Block text must not be null.")
        @Size(max = 10000, message = "Block text must not exceed 10000 characters.")
        String text
) {}
