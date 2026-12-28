package com.stikin.backend.notes.dto;

import com.stikin.backend.notes.NoteGroupDocument;
import java.time.Instant;

/**
 * Safe API representation of a note group mirroring frontend {@code NoteGroup}.
 * Exposes {@code groupKey} as {@code id} so it matches {@code NoteResponse.groupId}.
 */
public record NoteGroupResponse(
        String id,
        String name,
        boolean isDefault,
        Instant createdAt
) {
    public static NoteGroupResponse from(NoteGroupDocument doc) {
        return new NoteGroupResponse(
                doc.getGroupKey(),
                doc.getName(),
                doc.isDefault(),
                doc.getCreatedAt()
        );
    }
}
