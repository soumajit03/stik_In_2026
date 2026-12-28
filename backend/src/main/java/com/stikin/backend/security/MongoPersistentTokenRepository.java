package com.stikin.backend.security;

import com.stikin.backend.config.SecurityProperties;
import com.stikin.backend.users.UserDocument;
import java.time.Instant;
import java.util.Date;
import org.springframework.security.web.authentication.rememberme.PersistentRememberMeToken;
import org.springframework.security.web.authentication.rememberme.PersistentTokenRepository;
import org.springframework.stereotype.Component;

/**
 * MongoDB-backed {@link PersistentTokenRepository} enabling revocable, server-side
 * Remember-Me persistence with automatic TTL cleanup of expired tokens.
 */
@Component
public class MongoPersistentTokenRepository implements PersistentTokenRepository {

    private final RememberMeTokenRepository tokenRepository;
    private final SecurityProperties securityProperties;

    public MongoPersistentTokenRepository(
            RememberMeTokenRepository tokenRepository,
            SecurityProperties securityProperties
    ) {
        this.tokenRepository = tokenRepository;
        this.securityProperties = securityProperties;
    }

    @Override
    public void createNewToken(PersistentRememberMeToken token) {
        Instant now = token.getDate().toInstant();
        Instant expiresAt = now.plusSeconds(securityProperties.rememberMe().validitySeconds());
        String normalizedEmail = UserDocument.normalizeEmail(token.getUsername());
        tokenRepository.save(new RememberMeTokenDocument(
                token.getSeries(),
                normalizedEmail,
                token.getTokenValue(),
                now,
                expiresAt
        ));
    }

    @Override
    public void updateToken(String series, String tokenValue, Date lastUsed) {
        tokenRepository.findById(series).ifPresent(doc -> {
            Instant usedAt = lastUsed.toInstant();
            doc.setToken(tokenValue);
            doc.setLastUsed(usedAt);
            doc.setExpiresAt(usedAt.plusSeconds(securityProperties.rememberMe().validitySeconds()));
            tokenRepository.save(doc);
        });
    }

    @Override
    public PersistentRememberMeToken getTokenForSeries(String seriesId) {
        return tokenRepository.findById(seriesId)
                .filter(doc -> doc.getExpiresAt() == null || doc.getExpiresAt().isAfter(Instant.now()))
                .map(doc -> new PersistentRememberMeToken(
                        doc.getUsername(),
                        doc.getSeries(),
                        doc.getToken(),
                        Date.from(doc.getLastUsed())
                ))
                .orElse(null);
    }

    @Override
    public void removeUserTokens(String username) {
        if (username != null) {
            tokenRepository.deleteByUsername(UserDocument.normalizeEmail(username));
        }
    }
}
