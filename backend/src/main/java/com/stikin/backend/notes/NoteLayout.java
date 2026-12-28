package com.stikin.backend.notes;

import jakarta.validation.constraints.DecimalMin;

/**
 * Embedded canvas geometry mirroring frontend {@code StickyNoteLayout}.
 */
public record NoteLayout(
        @DecimalMin(value = "0.0", message = "x must be >= 0.")
        double x,
        @DecimalMin(value = "0.0", message = "y must be >= 0.")
        double y,
        @DecimalMin(value = "100.0", message = "width must be >= 100.")
        double width,
        @DecimalMin(value = "100.0", message = "height must be >= 100.")
        double height
) {}
