package com.stikin.backend.tasks;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Mirrors frontend {@code TaskPriority} ('easy' retained for legacy backward compatibility).
 */
public enum TaskPriority {
    EASY("easy"),
    LOW("low"),
    MEDIUM("medium"),
    HIGH("high"),
    CRITICAL("critical");

    private final String value;

    TaskPriority(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }
}
