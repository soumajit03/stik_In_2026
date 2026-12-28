package com.stikin.backend.auth;

import com.stikin.backend.auth.dto.AuthUserResponse;
import com.stikin.backend.auth.dto.LoginRequest;
import com.stikin.backend.auth.dto.RegisterRequest;
import com.stikin.backend.config.SecurityProperties;
import com.stikin.backend.security.StikInUserPrincipal;
import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;

/**
 * Core authentication workflows for StikIn: registration, credential verification,
 * session management with fixation protection, revocable Remember-Me tokens, and logout.
 */
@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email or password.";
    private static final String DISABLED_ACCOUNT_MESSAGE = "This account is currently disabled.";
    private static final int BCRYPT_MAX_BYTES = 72;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityContextRepository securityContextRepository;
    private final RememberMeServices rememberMeServices;
    private final SecurityProperties securityProperties;
    private final String sessionCookieName;
    private final String dummyBcryptHash;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            SecurityContextRepository securityContextRepository,
            RememberMeServices rememberMeServices,
            SecurityProperties securityProperties,
            @Value("${server.servlet.session.cookie.name:STIKIN_SESSION}") String sessionCookieName
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.securityContextRepository = securityContextRepository;
        this.rememberMeServices = rememberMeServices;
        this.securityProperties = securityProperties;
        this.sessionCookieName = sessionCookieName;
        this.dummyBcryptHash = passwordEncoder.encode("stikin-timing-mitigation-dummy-secret");
    }

    public AuthUserResponse register(RegisterRequest request) {
        String normalizedEmail = UserDocument.normalizeEmail(request.email());
        validatePasswordByteLength(request.password());

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyExistsException();
        }

        String passwordHash = passwordEncoder.encode(request.password());
        UserDocument user = new UserDocument(normalizedEmail, passwordHash, request.displayName());
        user.setStatus(AccountStatus.ACTIVE);

        try {
            UserDocument saved = userRepository.save(user);
            return AuthUserResponse.from(saved);
        } catch (DuplicateKeyException ex) {
            throw new EmailAlreadyExistsException();
        }
    }

    public AuthUserResponse login(
            LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String normalizedEmail = UserDocument.normalizeEmail(request.email());
        UserDocument user = userRepository.findByEmail(normalizedEmail).orElse(null);

        // Verify password BEFORE checking account eligibility so wrong passwords never reveal
        // account existence or disabled state.
        if (user == null) {
            passwordEncoder.matches(request.password(), dummyBcryptHash);
            throw new BadCredentialsException(INVALID_CREDENTIALS_MESSAGE);
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException(INVALID_CREDENTIALS_MESSAGE);
        }
        if (user.getStatus() != AccountStatus.ACTIVE) {
            throw new DisabledException(DISABLED_ACCOUNT_MESSAGE);
        }

        StikInUserPrincipal principal = StikInUserPrincipal.from(user);
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(
                principal,
                null,
                principal.getAuthorities()
        );

        // Prevent session fixation by rotating any pre-existing session ID on login.
        HttpSession existingSession = httpRequest.getSession(false);
        if (existingSession != null) {
            httpRequest.changeSessionId();
        } else {
            httpRequest.getSession(true);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);

        if (request.rememberMe()) {
            rememberMeServices.loginSuccess(httpRequest, httpResponse, authentication);
        } else {
            rememberMeServices.loginFail(httpRequest, httpResponse);
        }

        return AuthUserResponse.from(user);
    }

    public AuthUserResponse getCurrentUser(
            Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof StikInUserPrincipal principal)) {
            throw new BadCredentialsException("Authentication is required to access this resource.");
        }

        UserDocument user = userRepository.findById(principal.getId()).orElse(null);
        if (user == null || user.getStatus() != AccountStatus.ACTIVE) {
            logout(authentication, httpRequest, httpResponse);
            throw new BadCredentialsException("Authentication is required to access this resource.");
        }

        return AuthUserResponse.from(user);
    }

    public void logout(
            Authentication authentication,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        if (rememberMeServices instanceof LogoutHandler logoutHandler) {
            logoutHandler.logout(httpRequest, httpResponse, authentication);
        }
        new SecurityContextLogoutHandler().logout(httpRequest, httpResponse, authentication);
        expireSessionCookie(httpResponse);
    }

    private void expireSessionCookie(HttpServletResponse response) {
        ResponseCookie expired = ResponseCookie.from(sessionCookieName, "")
                .httpOnly(true)
                .secure(securityProperties.cookie().secure())
                .sameSite(securityProperties.cookie().sameSite())
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, expired.toString());
    }

    private void validatePasswordByteLength(String password) {
        if (password != null && password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_BYTES) {
            throw new IllegalArgumentException("Password must not exceed 72 UTF-8 bytes.");
        }
    }
}
