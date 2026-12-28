package com.stikin.backend;

import com.stikin.backend.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class StikInBackendApplicationTests {

    @Autowired
    private AppProperties appProperties;

    @Test
    void contextLoadsWithTypedProperties() {
        assertThat(appProperties.name()).isEqualTo("StikIn Backend Test");
        assertThat(appProperties.version()).isEqualTo("0.1.0-TEST");
        assertThat(appProperties.environment()).isEqualTo("test");
        assertThat(appProperties.cors().allowedOrigins()).containsExactly("http://localhost:5173");
    }
}
