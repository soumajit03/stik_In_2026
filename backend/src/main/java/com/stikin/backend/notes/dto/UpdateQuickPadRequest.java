package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteEditorBlock;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Request payload for {@code PUT /api/notes/quick-pad}.
 * Preserves structured paragraph and numbered-list blocks, block IDs, and ordering.
 */
public record UpdateQuickPadRequest(
        @NotNull(message = "Blocks list is required.")
        @Size(max = 500, message = "QuickPad cannot exceed 500 blocks.")
        List<@NotNull(message = "Block entry must not be null.") @Valid NoteEditorBlock> blocks
) {}
