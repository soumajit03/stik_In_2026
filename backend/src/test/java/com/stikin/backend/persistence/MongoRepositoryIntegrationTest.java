package com.stikin.backend.persistence;

import com.stikin.backend.config.MongoConfig;
import com.stikin.backend.notes.NoteBlockType;
import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.notes.NoteDocument;
import com.stikin.backend.notes.NoteEditorBlock;
import com.stikin.backend.notes.NoteGroupDocument;
import com.stikin.backend.notes.NoteGroupRepository;
import com.stikin.backend.notes.NoteLayout;
import com.stikin.backend.notes.NoteReminder;
import com.stikin.backend.notes.NoteRepository;
import com.stikin.backend.notes.QuickPadDocument;
import com.stikin.backend.notes.QuickPadRepository;
import com.stikin.backend.tasks.RecurrenceFrequency;
import com.stikin.backend.tasks.TaskDocument;
import com.stikin.backend.tasks.TaskPriority;
import com.stikin.backend.tasks.TaskRepository;
import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.data.mongo.DataMongoTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Isolated MongoDB repository integration tests running against an ephemeral database
 * ({@code stikin_day17_test_<uuid>}) that is dropped after execution so personal data
 * is never touched. Skips cleanly if no local MongoDB daemon is listening on 127.0.0.1:27017.
 */
@DataMongoTest
@Import(MongoConfig.class)
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIf("isLocalMongoAvailable")
class MongoRepositoryIntegrationTest {

    private static final String TEST_DB_NAME = "stikin_day17_test_" + UUID.randomUUID().toString().replace("-", "");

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
    void dropEphemeralTestDatabase() {
        if (mongoTemplate != null) {
            mongoTemplate.getDb().drop();
        }
    }

    @Test
    void userPersistenceAuditingAndUniqueEmailIndex() {
        UserDocument alice = userRepository.save(
                new UserDocument("Alice@StikIn.dev", "$2a$10$dummyhash", "Alice")
        );

        assertThat(alice.getId()).isNotBlank();
        assertThat(alice.getEmail()).isEqualTo("alice@stikin.dev");
        assertThat(alice.getCreatedAt()).isNotNull();
        assertThat(alice.getUpdatedAt()).isNotNull();
        assertThat(userRepository.existsByEmail("alice@stikin.dev")).isTrue();
        assertThat(userRepository.findByEmail("alice@stikin.dev")).isPresent();

        UserDocument duplicate = new UserDocument("alice@stikin.dev", "$2a$10$otherhash", "Alice 2");
        assertThatThrownBy(() -> userRepository.save(duplicate))
                .isInstanceOf(DuplicateKeyException.class);
    }

    @Test
    void taskOwnershipQueriesAndRecurrenceFieldsPersistIntact() {
        TaskDocument t1 = new TaskDocument("user-a", "Finish Day 17", "Work", TaskPriority.HIGH);
        t1.setDescription("MongoDB setup and tests");
        t1.setTags(List.of("Focus", "Backend"));
        t1.setDueDate("2026-12-27");
        t1.setDueTime("18:00");
        t1.setRecurrenceFrequency(RecurrenceFrequency.DAILY);
        t1.setRecurrenceSeriesId("series-a1");
        t1.setRecurrenceAnchorDate("2026-12-27");
        t1.setOccurrenceDate("2026-12-27");
        t1.setRecurrenceEnabled(true);
        t1 = taskRepository.save(t1);

        TaskDocument t2 = new TaskDocument("user-b", "Private task", "Personal", TaskPriority.LOW);
        t2.setDueDate("2026-12-27");
        t2.setCompleted(true);
        t2.setCompletedAt(Instant.parse("2026-12-27T05:00:00Z"));
        t2 = taskRepository.save(t2);

        assertThat(taskRepository.findByUserId("user-a")).hasSize(1);
        assertThat(taskRepository.findByIdAndUserId(t1.getId(), "user-b")).isEmpty();
        assertThat(taskRepository.findByUserIdAndDueDate("user-a", "2026-12-27")).hasSize(1);
        assertThat(taskRepository.findByUserIdAndCompleted("user-b", true)).hasSize(1);
        assertThat(taskRepository.findByUserIdAndRecurrenceSeriesId("user-a", "series-a1")).hasSize(1);

        // User B cannot delete User A's task
        assertThat(taskRepository.deleteByIdAndUserId(t1.getId(), "user-b")).isZero();
        assertThat(taskRepository.findById(t1.getId())).isPresent();

        TaskDocument reloaded = taskRepository.findByIdAndUserId(t1.getId(), "user-a").orElseThrow();
        assertThat(reloaded.getTags()).containsExactly("Focus", "Backend");
        assertThat(reloaded.getRecurrenceFrequency()).isEqualTo(RecurrenceFrequency.DAILY);
        assertThat(reloaded.getCreatedAt()).isNotNull();
        assertThat(reloaded.getUpdatedAt()).isNotNull();

        assertThat(taskRepository.deleteByIdAndUserId(t2.getId(), "user-b")).isEqualTo(1L);
    }

    @Test
    void noteGroupQuickPadOwnershipAndStructuredBlocksPersistIntact() {
        // Per-user unique compound index allows identical groupKey across different users
        noteGroupRepository.save(new NoteGroupDocument("user-a", "general", "General", true));
        noteGroupRepository.save(new NoteGroupDocument("user-b", "general", "General", true));
        assertThatThrownBy(() -> noteGroupRepository.save(
                new NoteGroupDocument("user-a", "general", "General Dup", true)
        )).isInstanceOf(DuplicateKeyException.class);

        Instant reminderInstant = Instant.parse("2026-12-28T03:30:00Z");
        NoteDocument regular = new NoteDocument("user-a", "Regular", "Plain body");
        regular.setGroupId("general");
        regular = noteRepository.save(regular);

        NoteDocument pinned = new NoteDocument("user-a", "Pinned", "Important");
        pinned.setGroupId("work");
        pinned.setColor(NoteColor.SAGE);
        pinned.setPinned(true);
        pinned.setLayout(new NoteLayout(10, 20, 260, 180));
        pinned.setReminder(new NoteReminder(reminderInstant, "2026-12-28", "09:00", "rem-1", null, null));
        pinned = noteRepository.save(pinned);

        List<NoteDocument> ordered = noteRepository.findByUserIdOrderByPinnedDescUpdatedAtDesc("user-a");
        assertThat(ordered).extracting(NoteDocument::getId).containsExactly(pinned.getId(), regular.getId());
        assertThat(ordered.get(0).getLayout()).isEqualTo(new NoteLayout(10, 20, 260, 180));
        assertThat(ordered.get(0).getReminder().scheduledAt()).isEqualTo(reminderInstant);
        assertThat(noteRepository.findByIdAndUserId(pinned.getId(), "user-b")).isEmpty();
        assertThat(noteRepository.findByUserIdAndGroupId("user-a", "work")).hasSize(1);
        assertThat(noteRepository.findByUserIdAndPinnedTrue("user-a")).hasSize(1);

        QuickPadDocument pad = quickPadRepository.save(new QuickPadDocument("user-a", List.of(
                new NoteEditorBlock("blk-1", NoteBlockType.PARAGRAPH, "Header text"),
                new NoteEditorBlock("blk-2", NoteBlockType.NUMBERED, "First item"),
                new NoteEditorBlock("blk-3", NoteBlockType.NUMBERED, "Second item")
        )));
        assertThat(pad.getUpdatedAt()).isNotNull();

        QuickPadDocument reloadedPad = quickPadRepository.findByUserId("user-a").orElseThrow();
        assertThat(reloadedPad.getBlocks()).hasSize(3);
        assertThat(reloadedPad.getBlocks().get(1).type()).isEqualTo(NoteBlockType.NUMBERED);
        assertThat(reloadedPad.getBlocks().get(2).text()).isEqualTo("Second item");
    }
}
