package com.stikin.backend.tasks;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Mirrors frontend {@code RecurrenceFrequency} values exactly.
 */
public enum RecurrenceFrequency {
    NONE("none"),
    DAILY("daily"),
    WEEKLY("weekly"),
    MONTHLY("monthly"),
    BIMONTHLY("bimonthly"),
    QUARTERLY("quarterly"),
    QUADRIMESTER("quadrimester"),
    YEARLY("yearly");

    private final String value;

    RecurrenceFrequency(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }
}
