package com.stikin.backend.notes;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Mirrors frontend {@code NoteColorId} palette presets.
 */
public enum NoteColor {
    DEFAULT("default"),
    SAGE("sage"),
    AMBER("amber"),
    SKY("sky"),
    ROSE("rose"),
    LAVENDER("lavender");

    private final String value;

    NoteColor(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }
}
