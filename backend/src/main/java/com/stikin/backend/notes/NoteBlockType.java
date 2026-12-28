package com.stikin.backend.notes;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Mirrors frontend {@code NoteBlockType} so structured paragraph/numbered-list content is preserved intact.
 */
public enum NoteBlockType {
    PARAGRAPH("paragraph"),
    NUMBERED("numbered");

    private final String value;

    NoteBlockType(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }
}
