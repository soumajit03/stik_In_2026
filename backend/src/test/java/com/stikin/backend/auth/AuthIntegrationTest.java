package com.stikin.backend.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.security.RememberMeTokenDocument;
import com.stikin.backend.security.RememberMeTokenRepository;
import com.stikin.backend.security.StikInRememberMeServices;
import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import jakarta.servlet.http.Cookie;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end Spring Security + MongoDB authentication tests against an isolated ephemeral DB
 * ({@code stikin_day18_test_<uuid>}) dropped automatically after execution.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIf("isLocalMongoAvailable")
class AuthIntegrationTest {

    private static final String TEST_DB_NAME = "stikin_day18_test_" + UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void registerTestDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.data.mongodb.uri", () -> "mongodb://127.0.0.1:27017/" + TEST_DB_NAME);
        registry.add("spring.data.mongodb.database", () -> TEST_DB_NAME);
        registry.add("spring.data.mongodb.auto-index-creation", () -> "true");
    }

    static boolean isLocalMongoAvailable() {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", 27017), 500);
            return true;
        } catch (IOException ex) {
            return false;
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RememberMeTokenRepository rememberMeTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDatabase() {
        userRepository.deleteAll();
        rememberMeTokenRepository.deleteAll();
    }

    @AfterAll
    void dropEphemeralTestDatabase() {
        if (mongoTemplate != null) {
            mongoTemplate.getDb().drop();
        }
    }

    private Cookie fetchCsrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.headerName").value("X-XSRF-TOKEN"))
                .andReturn();
        Cookie xsrf = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(xsrf).isNotNull();
        assertThat(xsrf.isHttpOnly()).isFalse();
        assertThat(xsrf.getValue()).isNotBlank();
        return xsrf;
    }

    private MvcResult registerUser(Cookie xsrf, String email, String password, String displayName) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "email", email,
                "password", password,
                "displayName", displayName
        ));
        return mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
    }

    private MvcResult loginUser(Cookie xsrf, String email, String password, boolean rememberMe) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "email", email,
                "password", password,
                "rememberMe", rememberMe
        ));
        return mockMvc.perform(post("/api/auth/login")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
    }

    @Test
    void registerHashesPasswordNormalizesEmailAndRejectsDuplicates() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        MvcResult created = registerUser(xsrf, "  Alice@StikIn.dev  ", "StrongPass!123", "Alice");
        assertThat(created.getResponse().getStatus()).isEqualTo(201);
        String json = created.getResponse().getContentAsString();
        assertThat(json)
                .contains("\"email\":\"alice@stikin.dev\"")
                .contains("\"displayName\":\"Alice\"")
                .contains("\"status\":\"ACTIVE\"")
                .doesNotContain("passwordHash")
                .doesNotContain("StrongPass!123");

        UserDocument stored = userRepository.findByEmail("alice@stikin.dev").orElseThrow();
        assertThat(stored.getPasswordHash()).startsWith("$2");
        assertThat(stored.getPasswordHash()).isNotEqualTo("StrongPass!123");
        assertThat(passwordEncoder.matches("StrongPass!123", stored.getPasswordHash())).isTrue();

        // Duplicate email (different casing) returns 409 Conflict
        MvcResult duplicate = registerUser(xsrf, "ALICE@stikin.dev", "AnotherPass!456", "Alice Two");
        assertThat(duplicate.getResponse().getStatus()).isEqualTo(409);
        assertThat(duplicate.getResponse().getContentAsString()).contains("\"status\":409");
    }

    @Test
    void registerValidatesInputConstraints() throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        MvcResult invalid = registerUser(xsrf, "not-an-email", "short", "A");
        assertThat(invalid.getResponse().getStatus()).isEqualTo(400);
        assertThat(invalid.getResponse().getContentAsString())
                .contains("\"success\":false")
                .contains("\"status\":400");
        assertThat(userRepository.count()).isZero();
    }

    @Test
    void csrfTokenIsRequiredForStateChangingAuthEndpoints() throws Exception {
        String registerBody = objectMapper.writeValueAsString(Map.of(
                "email", "csrf@stikin.dev",
                "password", "StrongPass!123",
                "displayName", "Csrf User"
        ));
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value("Invalid or missing CSRF token."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void loginMeAndLogoutLifecycleWithSessionInvalidation() throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        registerUser(xsrf, "bob@stikin.dev", "StrongPass!123", "Bob");

        // Unauthenticated /api/auth/me returns 401 ApiError
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(401));

        // Login with rememberMe=false
        MvcResult loginResult = loginUser(xsrf, "BOB@stikin.dev", "StrongPass!123", false);
        assertThat(loginResult.getResponse().getStatus()).isEqualTo(200);
        assertThat(loginResult.getResponse().getContentAsString())
                .contains("\"email\":\"bob@stikin.dev\"")
                .doesNotContain("passwordHash")
                .doesNotContain("StrongPass!123");
        assertThat(loginResult.getResponse().getHeaders(HttpHeaders.SET_COOKIE))
                .noneMatch(header -> header.startsWith(StikInRememberMeServices.COOKIE_NAME + "=")
                        && !header.contains("Max-Age=0"));

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertThat(session).isNotNull();

        // Authenticated /api/auth/me returns safe user data
        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("bob@stikin.dev"))
                .andExpect(jsonPath("$.data.displayName").value("Bob"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());

        // Logout invalidates session and expires session cookie
        MvcResult logoutResult = mockMvc.perform(post("/api/auth/logout")
                        .session(session)
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andReturn();

        assertThat(session.isInvalid()).isTrue();
        List<String> setCookies = logoutResult.getResponse().getHeaders(HttpHeaders.SET_COOKIE);
        assertThat(setCookies).anyMatch(c -> c.startsWith("STIKIN_SESSION=") && c.contains("Max-Age=0") && c.contains("HttpOnly"));

        // Old unauthenticated call returns 401
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void invalidLoginAndDisabledAccountDoNotLeakAccountState() throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        registerUser(xsrf, "carol@stikin.dev", "StrongPass!123", "Carol");

        // Wrong password vs unknown email yield identical 401 response message
        MvcResult wrongPass = loginUser(xsrf, "carol@stikin.dev", "WrongPass!999", false);
        MvcResult unknownEmail = loginUser(xsrf, "nobody@stikin.dev", "WrongPass!999", false);
        assertThat(wrongPass.getResponse().getStatus()).isEqualTo(401);
        assertThat(unknownEmail.getResponse().getStatus()).isEqualTo(401);
        assertThat(wrongPass.getResponse().getContentAsString()).contains("Invalid email or password.");
        assertThat(unknownEmail.getResponse().getContentAsString()).contains("Invalid email or password.");

        // Disable Carol's account
        UserDocument carol = userRepository.findByEmail("carol@stikin.dev").orElseThrow();
        carol.setStatus(AccountStatus.DISABLED);
        userRepository.save(carol);

        // Wrong password on disabled account still returns generic 401 (no enumeration)
        MvcResult disabledWrongPass = loginUser(xsrf, "carol@stikin.dev", "WrongPass!999", false);
        assertThat(disabledWrongPass.getResponse().getStatus()).isEqualTo(401);

        // Correct password on disabled account is blocked with 403 Forbidden
        MvcResult disabledCorrectPass = loginUser(xsrf, "carol@stikin.dev", "StrongPass!123", false);
        assertThat(disabledCorrectPass.getResponse().getStatus()).isEqualTo(403);
        assertThat(disabledCorrectPass.getResponse().getContentAsString()).contains("disabled");
    }

    @Test
    void rememberMePersistsAcrossNewSessionsRotatesTokenAndRevokesOnLogout() throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        registerUser(xsrf, "dave@stikin.dev", "StrongPass!123", "Dave");

        MvcResult loginResult = loginUser(xsrf, "dave@stikin.dev", "StrongPass!123", true);
        assertThat(loginResult.getResponse().getStatus()).isEqualTo(200);

        List<String> setCookies = loginResult.getResponse().getHeaders(HttpHeaders.SET_COOKIE);
        String rememberHeader = setCookies.stream()
                .filter(h -> h.startsWith(StikInRememberMeServices.COOKIE_NAME + "="))
                .findFirst()
                .orElseThrow();
        assertThat(rememberHeader)
                .contains("HttpOnly")
                .contains("SameSite=lax")
                .contains("Path=/")
                .contains("Max-Age=1209600");

        String cookieValue = rememberHeader.substring(
                rememberHeader.indexOf('=') + 1,
                rememberHeader.indexOf(';')
        );
        Cookie rememberCookie = new Cookie(StikInRememberMeServices.COOKIE_NAME, cookieValue);

        List<RememberMeTokenDocument> storedTokens = rememberMeTokenRepository.findByUsername("dave@stikin.dev");
        assertThat(storedTokens).hasSize(1);
        String initialToken = storedTokens.get(0).getToken();
        assertThat(storedTokens.get(0).getExpiresAt()).isNotNull();

        // Hit /api/auth/me with ONLY the remember-me cookie (simulating expired/new session)
        MvcResult autoLoginMe = mockMvc.perform(get("/api/auth/me").cookie(rememberCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("dave@stikin.dev"))
                .andReturn();

        // Token must rotate on auto-login
        List<RememberMeTokenDocument> rotatedTokens = rememberMeTokenRepository.findByUsername("dave@stikin.dev");
        assertThat(rotatedTokens).hasSize(1);
        assertThat(rotatedTokens.get(0).getToken()).isNotEqualTo(initialToken);

        String rotatedHeader = autoLoginMe.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith(StikInRememberMeServices.COOKIE_NAME + "="))
                .findFirst()
                .orElseThrow();
        String rotatedValue = rotatedHeader.substring(
                rotatedHeader.indexOf('=') + 1,
                rotatedHeader.indexOf(';')
        );
        Cookie rotatedCookie = new Cookie(StikInRememberMeServices.COOKIE_NAME, rotatedValue);

        // Logout with the rotated remember-me cookie revokes DB token and expires cookie
        MvcResult logoutResult = mockMvc.perform(post("/api/auth/logout")
                        .cookie(xsrf, rotatedCookie)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andReturn();

        assertThat(rememberMeTokenRepository.findByUsername("dave@stikin.dev")).isEmpty();
        assertThat(logoutResult.getResponse().getHeaders(HttpHeaders.SET_COOKIE))
                .anyMatch(h -> h.startsWith(StikInRememberMeServices.COOKIE_NAME + "=") && h.contains("Max-Age=0"));

        // Reusing revoked remember-me cookie fails with 401 Unauthorized
        mockMvc.perform(get("/api/auth/me").cookie(rotatedCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rememberMeAlsoBlocksDisabledAccounts() throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        registerUser(xsrf, "eve@stikin.dev", "StrongPass!123", "Eve");

        MvcResult loginResult = loginUser(xsrf, "eve@stikin.dev", "StrongPass!123", true);
        String rememberHeader = loginResult.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith(StikInRememberMeServices.COOKIE_NAME + "="))
                .findFirst()
                .orElseThrow();
        String cookieValue = rememberHeader.substring(
                rememberHeader.indexOf('=') + 1,
                rememberHeader.indexOf(';')
        );
        Cookie rememberCookie = new Cookie(StikInRememberMeServices.COOKIE_NAME, cookieValue);

        UserDocument eve = userRepository.findByEmail("eve@stikin.dev").orElseThrow();
        eve.setStatus(AccountStatus.DISABLED);
        userRepository.save(eve);

        mockMvc.perform(get("/api/auth/me").cookie(rememberCookie))
                .andExpect(status().isUnauthorized());
    }
}
