package com.stikin.backend.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly typed environment-backed application settings under the {@code stikin.*} prefix.
 */
@ConfigurationProperties(prefix = "stikin")
public record AppProperties(
        String name,
        String version,
        String environment,
        Cors cors
) {
    public record Cors(List<String> allowedOrigins) {
        public Cors {
            allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
        }
    }
}
