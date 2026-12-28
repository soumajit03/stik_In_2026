package com.stikin.backend.config;

import jakarta.annotation.PostConstruct;
import java.time.Instant;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import org.springframework.boot.autoconfigure.mongo.MongoClientSettingsBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.data.auditing.DateTimeProvider;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

/**
 * Spring Data MongoDB configuration enabling UTC auditing timestamps, predictable
 * connection timeouts, and fail-fast validation when {@code MONGODB_URI} is missing in prod.
 */
@Configuration
@EnableMongoAuditing(dateTimeProviderRef = "utcDateTimeProvider")
public class MongoConfig {

    private final Environment environment;

    public MongoConfig(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validateProductionMongoUri() {
        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            String uri = environment.getProperty("spring.data.mongodb.uri");
            if (uri == null || uri.isBlank()) {
                throw new IllegalStateException(
                        "MONGODB_URI must be explicitly configured when running with the 'prod' profile."
                );
            }
        }
    }

    @Bean
    public DateTimeProvider utcDateTimeProvider() {
        return () -> Optional.of(Instant.now());
    }

    @Bean
    public MongoClientSettingsBuilderCustomizer mongoTimeoutsCustomizer() {
        return builder -> builder
                .applyToClusterSettings(cluster -> cluster.serverSelectionTimeout(5, TimeUnit.SECONDS))
                .applyToSocketSettings(socket -> socket.connectTimeout(5, TimeUnit.SECONDS));
    }
}
