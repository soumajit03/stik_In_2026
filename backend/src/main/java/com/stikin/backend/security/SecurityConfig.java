package com.stikin.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.config.AppProperties;
import com.stikin.backend.config.SecurityProperties;
import com.stikin.backend.users.UserRepository;
import jakarta.annotation.PostConstruct;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.RememberMeServices;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Central Spring Security configuration for StikIn:
 * session cookies (HttpOnly), MongoDB-backed persistent Remember-Me,
 * SPA double-submit cookie CSRF protection, credentialed explicit-origin CORS,
 * and consistent JSON 401/403 error responses.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final Environment environment;
    private final AppProperties appProperties;
    private final SecurityProperties securityProperties;
    private final RestAuthenticationEntryPoint authenticationEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    public SecurityConfig(
            Environment environment,
            AppProperties appProperties,
            SecurityProperties securityProperties,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler
    ) {
        this.environment = environment;
        this.appProperties = appProperties;
        this.securityProperties = securityProperties;
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
    }

    @PostConstruct
    void validateProductionSecurityConfig() {
        List<String> origins = appProperties.cors() != null
                ? appProperties.cors().allowedOrigins()
                : List.of();
        if (origins.contains("*")) {
            throw new IllegalStateException(
                    "Wildcard CORS origin '*' is not permitted when credentialed cookies are enabled."
            );
        }
        String key = securityProperties.rememberMe().key();
        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            if (key == null || key.isBlank() || key.length() < 32) {
                throw new IllegalStateException(
                        "STIKIN_REMEMBER_ME_KEY must be explicitly configured with at least 32 characters in 'prod'."
                );
            }
            if (!securityProperties.cookie().secure()) {
                throw new IllegalStateException(
                        "STIKIN_COOKIE_SECURE must be true when running with the 'prod' profile."
                );
            }
        } else if (key == null || key.isBlank()) {
            throw new IllegalStateException(
                    "stikin.security.remember-me.key must be configured."
            );
        }
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(securityProperties.bcryptStrength());
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public RememberMeServices rememberMeServices(
            StikInUserDetailsService userDetailsService,
            MongoPersistentTokenRepository persistentTokenRepository
    ) {
        return new StikInRememberMeServices(
                securityProperties.rememberMe().key(),
                userDetailsService,
                persistentTokenRepository,
                securityProperties
        );
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        List<String> origins = appProperties.cors() != null
                ? appProperties.cors().allowedOrigins()
                : List.of();
        if (origins.contains("*")) {
            throw new IllegalStateException(
                    "Wildcard CORS origin '*' is not permitted when credentialed cookies are enabled."
            );
        }
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "Accept", "X-XSRF-TOKEN"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SecurityContextRepository securityContextRepository,
            RememberMeServices rememberMeServices,
            UserRepository userRepository,
            ObjectMapper objectMapper,
            @Value("${server.servlet.session.cookie.name:STIKIN_SESSION}") String sessionCookieName
    ) throws Exception {
        CookieCsrfTokenRepository csrfTokenRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfTokenRepository.setCookieCustomizer(cookie -> cookie
                .path("/")
                .secure(securityProperties.cookie().secure())
                .sameSite(securityProperties.cookie().sameSite()));

        ActiveUserCheckFilter activeUserCheckFilter = new ActiveUserCheckFilter(
                userRepository,
                rememberMeServices,
                securityProperties,
                sessionCookieName,
                objectMapper
        );

        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                .addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class)
                .addFilterAfter(activeUserCheckFilter, AnonymousAuthenticationFilter.class)
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation(fixation -> fixation.changeSessionId()))
                .rememberMe(rememberMe -> rememberMe
                        .rememberMeServices(rememberMeServices)
                        .key(securityProperties.rememberMe().key()))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/health", "/api/auth/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/logout")
                        .permitAll()
                        .anyRequest().authenticated());

        return http.build();
    }
}
