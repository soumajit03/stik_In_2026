package com.stikin.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.config.AppProperties;
import com.stikin.backend.config.SecurityProperties;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SecurityConfigTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private SecurityConfig buildConfig(
            MockEnvironment env,
            List<String> origins,
            boolean secureCookie,
            String rememberMeKey
    ) {
        AppProperties appProps = new AppProperties(
                "StikIn",
                "0.1.0",
                env.getActiveProfiles().length > 0 ? env.getActiveProfiles()[0] : "local",
                new AppProperties.Cors(origins)
        );
        SecurityProperties secProps = new SecurityProperties(
                10,
                new SecurityProperties.CookieSettings(secureCookie, "lax"),
                new SecurityProperties.RememberMeSettings(rememberMeKey, 1209600)
        );
        return new SecurityConfig(
                env,
                appProps,
                secProps,
                new RestAuthenticationEntryPoint(objectMapper),
                new RestAccessDeniedHandler(objectMapper)
        );
    }

    @Test
    void prodProfileRejectsMissingOrShortRememberMeKey() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");

        SecurityConfig missingKey = buildConfig(env, List.of("https://app.stikin.dev"), true, "");
        assertThatThrownBy(missingKey::validateProductionSecurityConfig)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("STIKIN_REMEMBER_ME_KEY");

        SecurityConfig shortKey = buildConfig(env, List.of("https://app.stikin.dev"), true, "too-short");
        assertThatThrownBy(shortKey::validateProductionSecurityConfig)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 characters");
    }

    @Test
    void prodProfileRejectsInsecureCookieFlag() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");

        SecurityConfig config = buildConfig(
                env,
                List.of("https://app.stikin.dev"),
                false,
                "a-very-strong-random-key-with-more-than-32-chars"
        );
        assertThatThrownBy(config::validateProductionSecurityConfig)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("STIKIN_COOKIE_SECURE");
    }

    @Test
    void wildcardCorsOriginIsRejectedEverywhere() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("local");

        SecurityConfig config = buildConfig(
                env,
                List.of("*"),
                false,
                "local-dev-key-at-least-32-characters-long-12345"
        );
        assertThatThrownBy(config::validateProductionSecurityConfig)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Wildcard CORS");
        assertThatThrownBy(config::corsConfigurationSource)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Wildcard CORS");
    }

    @Test
    void validProdConfigurationPasses() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("prod");

        SecurityConfig config = buildConfig(
                env,
                List.of("https://app.stikin.dev"),
                true,
                "a-very-strong-random-key-with-more-than-32-chars"
        );
        assertThatCode(config::validateProductionSecurityConfig).doesNotThrowAnyException();
    }
}
