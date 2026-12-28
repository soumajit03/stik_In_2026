package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.notes.NoteDocument;
import com.stikin.backend.notes.NoteLayout;
import com.stikin.backend.notes.NoteReminder;
import java.time.Instant;

/**
 * Safe API representation of a sticky note mirroring frontend {@code StickyNoteRecord}.
 */
public record NoteResponse(
        String id,
        String title,
        String content,
        String groupId,
        NoteColor color,
        boolean pinned,
        NoteLayout layout,
        NoteReminder reminder,
        Instant createdAt,
        Instant updatedAt
) {
    public static NoteResponse from(NoteDocument doc) {
        return new NoteResponse(
                doc.getId(),
                doc.getTitle(),
                doc.getContent(),
                doc.getGroupId(),
                doc.getColor(),
                doc.isPinned(),
                doc.getLayout(),
                doc.getReminder(),
                doc.getCreatedAt(),
                doc.getUpdatedAt()
        );
    }
}
