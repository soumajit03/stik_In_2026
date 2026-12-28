package com.stikin.backend.security;

import com.stikin.backend.config.SecurityProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.rememberme.PersistentTokenBasedRememberMeServices;
import org.springframework.security.web.authentication.rememberme.PersistentTokenRepository;

/**
 * Customizes {@link PersistentTokenBasedRememberMeServices} so the {@code STIKIN_REMEMBER_ME}
 * cookie explicitly carries {@code HttpOnly}, {@code Secure}, {@code SameSite}, {@code Path=/},
 * and {@code Max-Age} on both issuance and cancellation.
 */
public class StikInRememberMeServices extends PersistentTokenBasedRememberMeServices {

    public static final String COOKIE_NAME = "STIKIN_REMEMBER_ME";

    private final SecurityProperties.CookieSettings cookieSettings;

    public StikInRememberMeServices(
            String key,
            UserDetailsService userDetailsService,
            PersistentTokenRepository tokenRepository,
            SecurityProperties securityProperties
    ) {
        super(key, userDetailsService, tokenRepository);
        this.cookieSettings = securityProperties.cookie();
        setCookieName(COOKIE_NAME);
        setParameter("rememberMe");
        setTokenValiditySeconds(securityProperties.rememberMe().validitySeconds());
        setUseSecureCookie(cookieSettings.secure());
        setAlwaysRemember(true);
    }

    @Override
    protected void setCookie(
            String[] tokens,
            int maxAge,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String encoded = encodeCookie(tokens);
        ResponseCookie cookie = ResponseCookie.from(getCookieName(), encoded)
                .httpOnly(true)
                .secure(cookieSettings.secure())
                .sameSite(cookieSettings.sameSite())
                .path("/")
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    @Override
    protected void cancelCookie(HttpServletRequest request, HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(getCookieName(), "")
                .httpOnly(true)
                .secure(cookieSettings.secure())
                .sameSite(cookieSettings.sameSite())
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
