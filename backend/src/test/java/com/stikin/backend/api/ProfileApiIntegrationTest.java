package com.stikin.backend.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import jakarta.servlet.http.Cookie;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.time.Instant;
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
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration tests for {@code GET/PUT /api/profile} and real-time revocation of disabled
 * or deleted accounts across protected APIs. Uses an isolated ephemeral MongoDB database.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIf("isLocalMongoAvailable")
class ProfileApiIntegrationTest {

    private static final String TEST_DB_NAME = "stikin_day20_test_" + UUID.randomUUID().toString().replace("-", "");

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

    private record TestUser(String id, MockHttpSession session, Cookie xsrf) {}

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanUsers() {
        userRepository.deleteAll();
    }

    @AfterAll
    void dropTestDb() {
        if (mongoTemplate != null) {
            mongoTemplate.getDb().drop();
        }
    }

    private Cookie fetchCsrf() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("XSRF-TOKEN");
    }

    private TestUser registerAndLogin(String email, String displayName) throws Exception {
        Cookie xsrf = fetchCsrf();
        String regBody = objectMapper.writeValueAsString(Map.of(
                "email", email,
                "password", "StrongPass!123",
                "displayName", displayName
        ));
        MvcResult reg = mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(regBody))
                .andExpect(status().isCreated())
                .andReturn();
        String userId = objectMapper.readTree(reg.getResponse().getContentAsString())
                .path("data").path("id").asText();

        String loginBody = objectMapper.writeValueAsString(Map.of(
                "email", email,
                "password", "StrongPass!123",
                "rememberMe", false
        ));
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) login.getRequest().getSession(false);
        return new TestUser(userId, session, xsrf);
    }

    @Test
    void unauthenticatedProfileRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        Cookie xsrf = fetchCsrf();
        mockMvc.perform(put("/api/profile")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Ghost\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getAndUpdateProfileTrimsDisplayNameUpdatesTimestampAndProtectsImmutableFields() throws Exception {
        TestUser alice = registerAndLogin("alice-prof@stikin.dev", "Alice Initial");
        TestUser bob = registerAndLogin("bob-prof@stikin.dev", "Bob Owner");

        // GET /api/profile returns safe DTO without sensitive fields
        MvcResult initial = mockMvc.perform(get("/api/profile").session(alice.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(alice.id()))
                .andExpect(jsonPath("$.data.displayName").value("Alice Initial"))
                .andExpect(jsonPath("$.data.email").value("alice-prof@stikin.dev"))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.data.updatedAt").isNotEmpty())
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist())
                .andReturn();

        String initialJson = initial.getResponse().getContentAsString();
        assertThat(initialJson)
                .doesNotContain("passwordHash")
                .doesNotContain("StrongPass!123")
                .doesNotContain("rememberMe")
                .doesNotContain("sessionId");

        JsonNode initialData = objectMapper.readTree(initialJson).path("data");
        Instant initialUpdatedAt = Instant.parse(initialData.path("updatedAt").asText());
        String originalHash = userRepository.findById(alice.id()).orElseThrow().getPasswordHash();

        Thread.sleep(20);

        // Attempt to spoof protected fields alongside valid trimmed displayName
        String updateBody = """
                {
                  "id": "%s",
                  "userId": "%s",
                  "email": "attacker@evil.dev",
                  "status": "DISABLED",
                  "passwordHash": "spoofed-hash",
                  "displayName": "   Alice Updated   "
                }
                """.formatted(bob.id(), bob.id());

        MvcResult updated = mockMvc.perform(put("/api/profile")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(alice.id()))
                .andExpect(jsonPath("$.data.displayName").value("Alice Updated"))
                .andExpect(jsonPath("$.data.email").value("alice-prof@stikin.dev"))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist())
                .andReturn();

        Instant newUpdatedAt = Instant.parse(
                objectMapper.readTree(updated.getResponse().getContentAsString())
                        .path("data").path("updatedAt").asText()
        );
        assertThat(newUpdatedAt).isAfterOrEqualTo(initialUpdatedAt);

        // Verify MongoDB records untouched for Bob and protected fields immutable for Alice
        UserDocument aliceStored = userRepository.findById(alice.id()).orElseThrow();
        assertThat(aliceStored.getDisplayName()).isEqualTo("Alice Updated");
        assertThat(aliceStored.getEmail()).isEqualTo("alice-prof@stikin.dev");
        assertThat(aliceStored.getStatus()).isEqualTo(AccountStatus.ACTIVE);
        assertThat(aliceStored.getPasswordHash()).isEqualTo(originalHash);

        UserDocument bobStored = userRepository.findById(bob.id()).orElseThrow();
        assertThat(bobStored.getDisplayName()).isEqualTo("Bob Owner");

        // Bob only sees his own profile
        mockMvc.perform(get("/api/profile").session(bob.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(bob.id()))
                .andExpect(jsonPath("$.data.displayName").value("Bob Owner"));
    }

    @Test
    void invalidProfileUpdatesAreRejected() throws Exception {
        TestUser alice = registerAndLogin("alice-invalid@stikin.dev", "Alice Valid");
        String tooLong = "A".repeat(81);

        for (String payload : new String[]{
                "{\"displayName\":\"\"}",
                "{\"displayName\":\"   \"}",
                "{\"displayName\":\"A\"}",
                "{\"displayName\":\"" + tooLong + "\"}"
        }) {
            mockMvc.perform(put("/api/profile")
                            .session(alice.session())
                            .cookie(alice.xsrf())
                            .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));
        }

        assertThat(userRepository.findById(alice.id()).orElseThrow().getDisplayName())
                .isEqualTo("Alice Valid");
    }

    @Test
    void disabledAndDeletedUsersAreImmediatelyBlockedOnAllProtectedApis() throws Exception {
        TestUser alice = registerAndLogin("alice-disabled@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob-deleted@stikin.dev", "Bob");

        // Disable Alice in DB while session is active
        UserDocument aliceDoc = userRepository.findById(alice.id()).orElseThrow();
        aliceDoc.setStatus(AccountStatus.DISABLED);
        userRepository.save(aliceDoc);

        mockMvc.perform(get("/api/profile").session(alice.session()))
                .andExpect(status().isUnauthorized());
        assertThat(alice.session().isInvalid()).isTrue();

        // Also verify task & note routes reject disabled account immediately
        TestUser carol = registerAndLogin("carol-disabled@stikin.dev", "Carol");
        UserDocument carolDoc = userRepository.findById(carol.id()).orElseThrow();
        carolDoc.setStatus(AccountStatus.DISABLED);
        userRepository.save(carolDoc);
        mockMvc.perform(get("/api/tasks").session(carol.session()))
                .andExpect(status().isUnauthorized());

        // Delete Bob in DB while session is active
        userRepository.deleteById(bob.id());
        mockMvc.perform(get("/api/notes").session(bob.session()))
                .andExpect(status().isUnauthorized());
        assertThat(bob.session().isInvalid()).isTrue();
    }
}
