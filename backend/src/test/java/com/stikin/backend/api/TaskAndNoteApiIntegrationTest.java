package com.stikin.backend.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.stikin.backend.notes.NoteGroupRepository;
import com.stikin.backend.notes.NoteRepository;
import com.stikin.backend.notes.QuickPadRepository;
import com.stikin.backend.tasks.TaskRepository;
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
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end REST API integration tests for Tasks, Sticky Notes, Note Groups, and QuickPad
 * running against an isolated ephemeral MongoDB database dropped automatically in {@link #dropTestDb()}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIf("isLocalMongoAvailable")
class TaskAndNoteApiIntegrationTest {

    private static final String TEST_DB_NAME = "stikin_day19_test_" + UUID.randomUUID().toString().replace("-", "");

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

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private NoteRepository noteRepository;

    @Autowired
    private NoteGroupRepository noteGroupRepository;

    @Autowired
    private QuickPadRepository quickPadRepository;

    @BeforeEach
    void cleanCollections() {
        userRepository.deleteAll();
        taskRepository.deleteAll();
        noteRepository.deleteAll();
        noteGroupRepository.deleteAll();
        quickPadRepository.deleteAll();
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
    void unauthenticatedRequestsToAllTaskAndNoteEndpointsReturn401() throws Exception {
        mockMvc.perform(get("/api/tasks")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/tasks/abc")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notes")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notes/abc")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notes/groups")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/notes/quick-pad")).andExpect(status().isUnauthorized());
    }

    @Test
    void taskCrudFilteringRecurrenceValidationAndOwnershipIsolation() throws Exception {
        TestUser alice = registerAndLogin("alice@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob@stikin.dev", "Bob");

        // Include a spoofed userId to verify server ignores client-supplied ownership.
        String createBody = """
                {
                  "userId": "%s",
                  "title": "  Prepare Sprint Demo  ",
                  "description": "Walk through Day 19 APIs",
                  "category": "Work",
                  "priority": "high",
                  "tags": ["Focus", "focus", "Backend", "  "],
                  "dueDate": "2026-12-28",
                  "dueTime": "14:30",
                  "isTodayFocus": true,
                  "recurrenceFrequency": "weekly"
                }
                """.formatted(bob.id());

        // Blank tag rejected
        mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isBadRequest());

        String validCreateBody = """
                {
                  "userId": "%s",
                  "title": "  Prepare Sprint Demo  ",
                  "description": "Walk through Day 19 APIs",
                  "category": "Work",
                  "priority": "high",
                  "tags": ["Focus", "focus", "Backend"],
                  "dueDate": "2026-12-28",
                  "dueTime": "14:30",
                  "isTodayFocus": true,
                  "recurrenceFrequency": "weekly"
                }
                """.formatted(bob.id());

        MvcResult created = mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validCreateBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title").value("Prepare Sprint Demo"))
                .andExpect(jsonPath("$.data.priority").value("high"))
                .andExpect(jsonPath("$.data.tags.length()").value(2))
                .andExpect(jsonPath("$.data.isCompleted").value(false))
                .andExpect(jsonPath("$.data.isTodayFocus").value(true))
                .andExpect(jsonPath("$.data.recurrenceFrequency").value("weekly"))
                .andExpect(jsonPath("$.data.recurrenceSeriesId").isNotEmpty())
                .andExpect(jsonPath("$.data.recurrenceAnchorDate").value("2026-12-28"))
                .andExpect(jsonPath("$.data.recurrenceEnabled").value(true))
                .andReturn();

        JsonNode createdData = objectMapper.readTree(created.getResponse().getContentAsString()).path("data");
        String taskId = createdData.path("id").asText();
        String seriesId = createdData.path("recurrenceSeriesId").asText();

        // Stored owner MUST be Alice, never spoofed Bob
        assertThat(taskRepository.findByIdAndUserId(taskId, alice.id())).isPresent();
        assertThat(taskRepository.findByIdAndUserId(taskId, bob.id())).isEmpty();

        // Validation: invalid calendar date & blank title
        mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Bad date\",\"dueDate\":\"2026-02-31\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \"}"))
                .andExpect(status().isBadRequest());

        // Cross-user isolation: Bob cannot read, update, list, or delete Alice's task
        mockMvc.perform(get("/api/tasks").session(bob.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(get("/api/tasks/" + taskId).session(bob.session()))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/tasks/" + taskId)
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isCompleted\":true}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/tasks/" + taskId)
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue()))
                .andExpect(status().isNotFound());

        // Alice completes task via partial PUT; omitted metadata stays intact
        mockMvc.perform(put("/api/tasks/" + taskId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isCompleted\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isCompleted").value(true))
                .andExpect(jsonPath("$.data.completedAt").isNotEmpty())
                .andExpect(jsonPath("$.data.description").value("Walk through Day 19 APIs"))
                .andExpect(jsonPath("$.data.recurrenceSeriesId").value(seriesId))
                .andExpect(jsonPath("$.data.tags.length()").value(2));

        // Filter queries scoped to Alice
        mockMvc.perform(get("/api/tasks")
                        .session(alice.session())
                        .param("completed", "true")
                        .param("priority", "high")
                        .param("dueDate", "2026-12-28")
                        .param("category", "Work")
                        .param("recurrenceSeriesId", seriesId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        mockMvc.perform(get("/api/tasks")
                        .session(alice.session())
                        .param("completed", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        // Reopen clears completedAt
        mockMvc.perform(put("/api/tasks/" + taskId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isCompleted\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isCompleted").value(false))
                .andExpect(jsonPath("$.data.completedAt").doesNotExist());

        // Delete removes task permanently
        mockMvc.perform(delete("/api/tasks/" + taskId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue()))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/tasks/" + taskId).session(alice.session()))
                .andExpect(status().isNotFound());
    }

    @Test
    void noteCrudMetadataPreservationAndOwnershipIsolation() throws Exception {
        TestUser alice = registerAndLogin("alice-notes@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob-notes@stikin.dev", "Bob");

        String createNoteBody = """
                {
                  "title": "Architecture Idea",
                  "content": "Keep API modular",
                  "color": "sage",
                  "pinned": true,
                  "layout": { "x": 40, "y": 60, "width": 280, "height": 190 },
                  "reminder": {
                    "scheduledAt": "2026-12-29T04:00:00Z",
                    "localDate": "2026-12-29",
                    "localTime": "09:30",
                    "scheduleId": "sched-1"
                  }
                }
                """;

        MvcResult created = mockMvc.perform(post("/api/notes")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createNoteBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.groupId").value("general"))
                .andExpect(jsonPath("$.data.color").value("sage"))
                .andExpect(jsonPath("$.data.pinned").value(true))
                .andExpect(jsonPath("$.data.layout.width").value(280))
                .andExpect(jsonPath("$.data.reminder.scheduleId").value("sched-1"))
                .andReturn();

        String noteId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Reject empty note
        mockMvc.perform(post("/api/notes")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"   \",\"content\":\"   \"}"))
                .andExpect(status().isBadRequest());

        // Partial PUT preserves layout, reminder, color, pinned, and content
        mockMvc.perform(put("/api/notes/" + noteId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Updated Idea\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("Updated Idea"))
                .andExpect(jsonPath("$.data.content").value("Keep API modular"))
                .andExpect(jsonPath("$.data.color").value("sage"))
                .andExpect(jsonPath("$.data.pinned").value(true))
                .andExpect(jsonPath("$.data.layout.x").value(40))
                .andExpect(jsonPath("$.data.reminder.localDate").value("2026-12-29"));

        // Explicit clearReminder removes reminder while preserving layout
        mockMvc.perform(put("/api/notes/" + noteId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clearReminder\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reminder").doesNotExist())
                .andExpect(jsonPath("$.data.layout.x").value(40));

        // Cross-user isolation
        mockMvc.perform(get("/api/notes/" + noteId).session(bob.session()))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/notes/" + noteId)
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hacked\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/notes/" + noteId)
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue()))
                .andExpect(status().isNotFound());

        // Filter query
        mockMvc.perform(get("/api/notes")
                        .session(alice.session())
                        .param("pinned", "true")
                        .param("color", "sage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));
    }

    @Test
    void noteGroupsEnforceDefaultGroupUniquenessIsolationAndSafeDeletion() throws Exception {
        TestUser alice = registerAndLogin("alice-grp@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob-grp@stikin.dev", "Bob");

        // Default General group always present
        mockMvc.perform(get("/api/notes/groups").session(alice.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value("general"))
                .andExpect(jsonPath("$.data[0].name").value("General"))
                .andExpect(jsonPath("$.data[0].isDefault").value(true));

        // Reserved key rejected with 409; cannot rename or delete General
        mockMvc.perform(post("/api/notes/groups")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"General\"}"))
                .andExpect(status().isConflict());
        mockMvc.perform(put("/api/notes/groups/general")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Main\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(delete("/api/notes/groups/general")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue()))
                .andExpect(status().isBadRequest());

        // Create custom group; duplicate for Alice returns 409; same key for Bob succeeds
        mockMvc.perform(post("/api/notes/groups")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Project Ideas\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value("project-ideas"));

        mockMvc.perform(post("/api/notes/groups")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"project ideas\"}"))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/notes/groups")
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Project Ideas\"}"))
                .andExpect(status().isCreated());

        // Create 2 notes inside Alice's custom group
        String n1Body = "{\"title\":\"Idea 1\",\"content\":\"A\",\"groupId\":\"project-ideas\",\"color\":\"amber\"}";
        String n2Body = "{\"title\":\"Idea 2\",\"content\":\"B\",\"groupId\":\"project-ideas\"}";
        mockMvc.perform(post("/api/notes")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(n1Body))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/notes")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(n2Body))
                .andExpect(status().isCreated());

        // Rename group preserves key
        mockMvc.perform(put("/api/notes/groups/project-ideas")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Active Ideas\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("project-ideas"))
                .andExpect(jsonPath("$.data.name").value("Active Ideas"));

        // Safe delete reassigns both notes to 'general' without deleting them or Bob's group
        mockMvc.perform(delete("/api/notes/groups/project-ideas")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.deleted").value(true))
                .andExpect(jsonPath("$.data.reassignedCount").value(2));

        mockMvc.perform(get("/api/notes").session(alice.session()).param("groupId", "general"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));
        mockMvc.perform(get("/api/notes/groups").session(bob.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2));
    }

    @Test
    void quickPadPreservesStructuredBlocksValidatesTypesAndIsolatesUsers() throws Exception {
        TestUser alice = registerAndLogin("alice-pad@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob-pad@stikin.dev", "Bob");

        // Initial QuickPad returns default empty paragraph block
        mockMvc.perform(get("/api/notes/quick-pad").session(alice.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.blocks.length()").value(1))
                .andExpect(jsonPath("$.data.blocks[0].type").value("paragraph"));

        String padBody = """
                {
                  "blocks": [
                    { "id": "blk-1", "type": "paragraph", "text": "Morning plan" },
                    { "id": "blk-2", "type": "numbered", "text": "Review PRs" },
                    { "id": "blk-3", "type": "numbered", "text": "Write API tests" }
                  ]
                }
                """;
        mockMvc.perform(put("/api/notes/quick-pad")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(padBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.blocks.length()").value(3))
                .andExpect(jsonPath("$.data.blocks[0].id").value("blk-1"))
                .andExpect(jsonPath("$.data.blocks[1].type").value("numbered"))
                .andExpect(jsonPath("$.data.blocks[2].text").value("Write API tests"))
                .andExpect(jsonPath("$.data.updatedAt").isNotEmpty());

        // QuickPad remains independent from sticky notes
        assertThat(noteRepository.findByUserIdOrderByPinnedDescUpdatedAtDesc(alice.id())).isEmpty();

        // Bob cannot see Alice's QuickPad
        mockMvc.perform(get("/api/notes/quick-pad").session(bob.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.blocks.length()").value(1))
                .andExpect(jsonPath("$.data.blocks[0].text").value(""));

        // Invalid block type rejected (400)
        mockMvc.perform(put("/api/notes/quick-pad")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocks\":[{\"id\":\"blk-x\",\"type\":\"heading\",\"text\":\"Nope\"}]}"))
                .andExpect(status().isBadRequest());

        // Duplicate block IDs rejected (400)
        mockMvc.perform(put("/api/notes/quick-pad")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"blocks\":[{\"id\":\"dup\",\"type\":\"paragraph\",\"text\":\"A\"},{\"id\":\"dup\",\"type\":\"numbered\",\"text\":\"B\"}]}"))
                .andExpect(status().isBadRequest());

        // Existing blocks preserved after rejected writes
        mockMvc.perform(get("/api/notes/quick-pad").session(alice.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.blocks.length()").value(3))
                .andExpect(jsonPath("$.data.blocks[2].text").value("Write API tests"));
    }

    @Test
    void taskDueTimeValidates24HourFormatAcrossCreateAndUpdate() throws Exception {
        TestUser alice = registerAndLogin("alice-time@stikin.dev", "Alice");

        // Omitted dueTime stays valid (optional field)
        mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"No time task\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.dueTime").doesNotExist());

        // Valid HH:mm dueTime succeeds on create
        MvcResult created = mockMvc.perform(post("/api/tasks")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Standup\",\"dueDate\":\"2026-12-28\",\"dueTime\":\"09:05\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.dueTime").value("09:05"))
                .andReturn();
        String taskId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Invalid formats rejected on both create and update
        for (String badTime : new String[]{"", "   ", "9:30", "24:00", "12:60", "14:30:00", "noon"}) {
            String createPayload = objectMapper.writeValueAsString(Map.of("title", "Bad", "dueTime", badTime));
            mockMvc.perform(post("/api/tasks")
                            .session(alice.session())
                            .cookie(alice.xsrf())
                            .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(createPayload))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));

            String updatePayload = objectMapper.writeValueAsString(Map.of("dueTime", badTime));
            mockMvc.perform(put("/api/tasks/" + taskId)
                            .session(alice.session())
                            .cookie(alice.xsrf())
                            .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(updatePayload))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.status").value(400));
        }

        // Valid update succeeds; rejected updates did not overwrite stored dueTime
        mockMvc.perform(put("/api/tasks/" + taskId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dueTime\":\"23:59\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dueTime").value("23:59"));

        // Explicit clearDueTime removes optional dueTime cleanly
        mockMvc.perform(put("/api/tasks/" + taskId)
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clearDueTime\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dueTime").doesNotExist());
    }

    @Test
    void notesCannotReferenceAnotherUsersGroup() throws Exception {
        TestUser alice = registerAndLogin("alice-xgrp@stikin.dev", "Alice");
        TestUser bob = registerAndLogin("bob-xgrp@stikin.dev", "Bob");

        mockMvc.perform(post("/api/notes/groups")
                        .session(bob.session())
                        .cookie(bob.xsrf())
                        .header("X-XSRF-TOKEN", bob.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bob Secret\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/notes")
                        .session(alice.session())
                        .cookie(alice.xsrf())
                        .header("X-XSRF-TOKEN", alice.xsrf().getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Try\",\"content\":\"X\",\"groupId\":\"bob-secret\"}"))
                .andExpect(status().isBadRequest());
    }
}
