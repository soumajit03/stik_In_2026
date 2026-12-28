package com.stikin.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed security settings under the {@code stikin.security.*} prefix.
 */
@ConfigurationProperties(prefix = "stikin.security")
public record SecurityProperties(
        int bcryptStrength,
        CookieSettings cookie,
        RememberMeSettings rememberMe
) {
    public SecurityProperties {
        if (bcryptStrength < 4 || bcryptStrength > 31) {
            throw new IllegalArgumentException("stikin.security.bcrypt-strength must be between 4 and 31.");
        }
        cookie = cookie == null ? new CookieSettings(false, "lax") : cookie;
        rememberMe = rememberMe == null ? new RememberMeSettings("", 1209600) : rememberMe;
    }

    public record CookieSettings(
            boolean secure,
            String sameSite
    ) {
        public CookieSettings {
            sameSite = (sameSite == null || sameSite.isBlank()) ? "lax" : sameSite.trim().toLowerCase();
        }
    }

    public record RememberMeSettings(
            String key,
            int validitySeconds
    ) {
        public RememberMeSettings {
            key = key == null ? "" : key;
            if (validitySeconds <= 0) {
                throw new IllegalArgumentException("stikin.security.remember-me.validity-seconds must be positive.");
            }
        }
    }
}
