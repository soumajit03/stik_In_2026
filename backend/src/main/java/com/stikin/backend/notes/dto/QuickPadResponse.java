package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteEditorBlock;
import com.stikin.backend.notes.QuickPadDocument;
import java.time.Instant;
import java.util.List;

/**
 * API representation of the user's structured QuickPad document mirroring frontend {@code MyNotesDocument}.
 */
public record QuickPadResponse(
        List<NoteEditorBlock> blocks,
        Instant updatedAt
) {
    public static QuickPadResponse from(QuickPadDocument doc) {
        return new QuickPadResponse(
                doc.getBlocks() == null ? List.of() : List.copyOf(doc.getBlocks()),
                doc.getUpdatedAt()
        );
    }
}
