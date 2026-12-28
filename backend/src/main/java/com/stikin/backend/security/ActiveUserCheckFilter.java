package com.stikin.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.common.ApiError;
import com.stikin.backend.config.SecurityProperties;
import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Ensures disabled or deleted accounts cannot keep using existing sessions or remember-me
 * cookies on any protected endpoint (not only {@code /api/auth/me}).
 * Instantiated directly inside {@link SecurityConfig} to avoid double servlet registration.
 */
public final class ActiveUserCheckFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;
    private final RememberMeServices rememberMeServices;
    private final SecurityProperties securityProperties;
    private final String sessionCookieName;
    private final ObjectMapper objectMapper;

    public ActiveUserCheckFilter(
            UserRepository userRepository,
            RememberMeServices rememberMeServices,
            SecurityProperties securityProperties,
            String sessionCookieName,
            ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.rememberMeServices = rememberMeServices;
        this.securityProperties = securityProperties;
        this.sessionCookieName = sessionCookieName;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return "/api/auth/logout".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof StikInUserPrincipal principal) {
            UserDocument user = userRepository.findById(principal.getId()).orElse(null);
            if (user == null || user.getStatus() != AccountStatus.ACTIVE) {
                if (rememberMeServices instanceof LogoutHandler logoutHandler) {
                    logoutHandler.logout(request, response, authentication);
                }
                new SecurityContextLogoutHandler().logout(request, response, authentication);
                ResponseCookie expired = ResponseCookie.from(sessionCookieName, "")
                        .httpOnly(true)
                        .secure(securityProperties.cookie().secure())
                        .sameSite(securityProperties.cookie().sameSite())
                        .path("/")
                        .maxAge(0)
                        .build();
                response.addHeader(HttpHeaders.SET_COOKIE, expired.toString());

                ApiError body = ApiError.of(
                        HttpStatus.UNAUTHORIZED.value(),
                        HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                        "Authentication is required to access this resource.",
                        request.getRequestURI()
                );
                response.setStatus(HttpStatus.UNAUTHORIZED.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                objectMapper.writeValue(response.getOutputStream(), body);
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
