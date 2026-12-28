package com.stikin.backend.security;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document storing revocable Spring Security persistent Remember-Me tokens.
 * Uses the series/token rotation pattern so reused stolen tokens invalidate all sessions.
 */
@Document(collection = "remember_me_tokens")
public class RememberMeTokenDocument {

    @Id
    private String series;

    @Indexed
    private String username;

    private String token;

    private Instant lastUsed;

    @Indexed(expireAfter = "0s")
    private Instant expiresAt;

    public RememberMeTokenDocument() {
    }

    public RememberMeTokenDocument(
            String series,
            String username,
            String token,
            Instant lastUsed,
            Instant expiresAt
    ) {
        this.series = series;
        this.username = username;
        this.token = token;
        this.lastUsed = lastUsed;
        this.expiresAt = expiresAt;
    }

    public String getSeries() {
        return series;
    }

    public void setSeries(String series) {
        this.series = series;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public Instant getLastUsed() {
        return lastUsed;
    }

    public void setLastUsed(Instant lastUsed) {
        this.lastUsed = lastUsed;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }
}
