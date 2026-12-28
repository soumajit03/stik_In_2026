package com.stikin.backend.auth.dto;

/**
 * CSRF descriptor for SPA clients. Call {@code GET /api/auth/csrf} to ensure the
 * {@code XSRF-TOKEN} cookie is issued, then echo that cookie's value in the
 * {@code X-XSRF-TOKEN} request header on state-changing requests.
 */
public record CsrfTokenResponse(
        String cookieName,
        String headerName,
        String parameterName
) {}
