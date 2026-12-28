package com.stikin.backend.config;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MongoConfigTest {

    @Test
    void prodProfileRejectsMissingMongoUri() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");
        MongoConfig config = new MongoConfig(env);

        assertThatThrownBy(config::validateProductionMongoUri)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("MONGODB_URI");
    }

    @Test
    void prodProfileAcceptsExplicitMongoUri() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");
        env.setProperty("spring.data.mongodb.uri", "mongodb://user:pass@cluster.example/stikin");
        MongoConfig config = new MongoConfig(env);

        assertThatCode(config::validateProductionMongoUri).doesNotThrowAnyException();
    }

    @Test
    void utcDateTimeProviderReturnsCurrentInstant() {
        MongoConfig config = new MongoConfig(new MockEnvironment());
        Optional<?> now = config.utcDateTimeProvider().getNow();
        assertThat(now).isPresent();
        assertThat(now.get()).isInstanceOf(Instant.class);
    }
}
