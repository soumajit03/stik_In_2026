package com.stikin.backend.config;

import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.tasks.RecurrenceFrequency;
import com.stikin.backend.tasks.TaskPriority;
import java.util.Locale;
import org.springframework.context.annotation.Configuration;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * MVC formatters matching lowercase frontend enum query parameters (e.g., {@code ?priority=high},
 * {@code ?color=sage}). CORS is owned exclusively by {@code SecurityConfig#corsConfigurationSource()}.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(String.class, TaskPriority.class,
                source -> parseEnumByValue(TaskPriority.values(), source, "priority"));
        registry.addConverter(String.class, NoteColor.class,
                source -> parseEnumByValue(NoteColor.values(), source, "color"));
        registry.addConverter(String.class, RecurrenceFrequency.class,
                source -> parseEnumByValue(RecurrenceFrequency.values(), source, "recurrenceFrequency"));
    }

    private static <E extends Enum<E>> E parseEnumByValue(E[] values, String raw, String fieldName) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String normalized = raw.trim().toLowerCase(Locale.ROOT);
        for (E candidate : values) {
            if (candidate.name().toLowerCase(Locale.ROOT).equals(normalized)) {
                return candidate;
            }
        }
        throw new IllegalArgumentException("Invalid " + fieldName + " value: " + raw);
    }
}
