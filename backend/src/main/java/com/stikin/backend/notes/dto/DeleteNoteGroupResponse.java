package com.stikin.backend.notes.dto;

/**
 * Response payload for {@code DELETE /api/notes/groups/{groupKey}}.
 */
public record DeleteNoteGroupResponse(
        boolean deleted,
        long reassignedCount
) {}
