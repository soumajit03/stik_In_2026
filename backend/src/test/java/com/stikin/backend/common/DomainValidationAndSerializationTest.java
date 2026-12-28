package com.stikin.backend.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.stikin.backend.notes.NoteBlockType;
import com.stikin.backend.notes.NoteColor;
import com.stikin.backend.notes.NoteDocument;
import com.stikin.backend.notes.NoteEditorBlock;
import com.stikin.backend.notes.NoteLayout;
import com.stikin.backend.notes.NoteReminder;
import com.stikin.backend.notes.QuickPadDocument;
import com.stikin.backend.tasks.RecurrenceFrequency;
import com.stikin.backend.tasks.TaskDocument;
import com.stikin.backend.tasks.TaskPriority;
import com.stikin.backend.tasks.dto.CreateTaskRequest;
import com.stikin.backend.tasks.dto.UpdateTaskRequest;
import com.stikin.backend.users.UserDocument;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class DomainValidationAndSerializationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());

    @Test
    void userValidatesEmailAndNeverExposesPasswordHashInJson() throws Exception {
        UserDocument invalid = new UserDocument("not-an-email", "", "");
        Set<ConstraintViolation<UserDocument>> violations = validator.validate(invalid);
        assertThat(violations).extracting(v -> v.getPropertyPath().toString())
                .contains("email", "passwordHash", "displayName");

        UserDocument valid = new UserDocument("  Alice@Example.COM ", "hashed-bcrypt-value", "Alice");
        assertThat(validator.validate(valid)).isEmpty();
        assertThat(valid.getEmail()).isEqualTo("alice@example.com");

        String json = objectMapper.writeValueAsString(valid);
        assertThat(json).contains("alice@example.com");
        assertThat(json).doesNotContain("passwordHash");
        assertThat(json).doesNotContain("hashed-bcrypt-value");
    }

    @Test
    void taskValidatesContractAndSerializesLowercaseEnums() throws Exception {
        TaskDocument invalid = new TaskDocument("", "", "Work", TaskPriority.HIGH);
        invalid.setDueDate("27-12-2026");
        assertThat(validator.validate(invalid))
                .extracting(v -> v.getPropertyPath().toString())
                .contains("userId", "title", "dueDate");

        TaskDocument valid = new TaskDocument("u-1", "Review PR", "Work", TaskPriority.CRITICAL);
        valid.setDueDate("2026-12-27");
        valid.setDueTime("14:30");
        valid.setTags(List.of("Focus", "Review"));
        valid.setRecurrenceFrequency(RecurrenceFrequency.WEEKLY);
        valid.setRecurrenceSeriesId("ser-1");
        valid.setRecurrenceAnchorDate("2026-12-27");
        valid.setOccurrenceDate("2026-12-27");
        valid.setRecurrenceEnabled(true);

        assertThat(validator.validate(valid)).isEmpty();
        String json = objectMapper.writeValueAsString(valid);
        assertThat(json).contains("\"priority\":\"critical\"");
        assertThat(json).contains("\"recurrenceFrequency\":\"weekly\"");
    }

    @Test
    void taskDueTimeEnforcesStrict24HourFormatAcrossDocumentAndDtos() {
        for (String validTime : new String[]{null, "00:00", "09:05", "14:30", "23:59"}) {
            TaskDocument doc = new TaskDocument("u-1", "Valid Time", "Work", TaskPriority.LOW);
            doc.setDueTime(validTime);
            assertThat(validator.validate(doc)).as("TaskDocument dueTime=%s", validTime).isEmpty();

            CreateTaskRequest create = new CreateTaskRequest(
                    "Valid Time", null, "Work", TaskPriority.LOW, null, null, validTime,
                    null, null, null, null, null, null, null, null, null, null
            );
            assertThat(validator.validate(create)).as("CreateTaskRequest dueTime=%s", validTime).isEmpty();

            UpdateTaskRequest update = new UpdateTaskRequest(
                    null, null, null, null, null, null, validTime,
                    null, null, null, null, null, null, null, null, null, null,
                    null, null, null
            );
            assertThat(validator.validate(update)).as("UpdateTaskRequest dueTime=%s", validTime).isEmpty();
        }

        for (String badTime : new String[]{"", "   ", "9:30", "24:00", "25:10", "12:60", "14:30:00", "noon", "09:5"}) {
            TaskDocument doc = new TaskDocument("u-1", "Bad Time", "Work", TaskPriority.LOW);
            doc.setDueTime(badTime);
            assertThat(validator.validate(doc))
                    .as("TaskDocument invalid dueTime=%s", badTime)
                    .extracting(v -> v.getPropertyPath().toString())
                    .contains("dueTime");

            CreateTaskRequest create = new CreateTaskRequest(
                    "Bad Time", null, "Work", TaskPriority.LOW, null, null, badTime,
                    null, null, null, null, null, null, null, null, null, null
            );
            assertThat(validator.validate(create))
                    .as("CreateTaskRequest invalid dueTime=%s", badTime)
                    .extracting(v -> v.getPropertyPath().toString())
                    .contains("dueTime");

            UpdateTaskRequest update = new UpdateTaskRequest(
                    null, null, null, null, null, null, badTime,
                    null, null, null, null, null, null, null, null, null, null,
                    null, null, null
            );
            assertThat(validator.validate(update))
                    .as("UpdateTaskRequest invalid dueTime=%s", badTime)
                    .extracting(v -> v.getPropertyPath().toString())
                    .contains("dueTime");
        }
    }

    @Test
    void noteAndQuickPadPreserveNestedLayoutsRemindersAndStructuredBlocks() throws Exception {
        NoteDocument note = new NoteDocument("u-1", "Sprint 4", "Details");
        note.setColor(NoteColor.SAGE);
        note.setPinned(true);
        note.setLayout(new NoteLayout(24, 48, 280, 190));
        note.setReminder(new NoteReminder(
                Instant.parse("2026-12-28T03:30:00Z"),
                "2026-12-28",
                "09:00",
                "rem-1",
                null,
                null
        ));
        assertThat(validator.validate(note)).isEmpty();

        String noteJson = objectMapper.writeValueAsString(note);
        assertThat(noteJson).contains("\"color\":\"sage\"");
        assertThat(noteJson).contains("\"localTime\":\"09:00\"");

        NoteDocument badNote = new NoteDocument("u-1", "Bad", "Body");
        badNote.setLayout(new NoteLayout(-10, 0, 50, 50));
        badNote.setReminder(new NoteReminder(Instant.now(), "bad-date", "25:99", "", null, null));
        assertThat(validator.validate(badNote))
                .extracting(v -> v.getPropertyPath().toString())
                .contains("layout.x", "layout.width", "reminder.localDate", "reminder.localTime");

        QuickPadDocument pad = new QuickPadDocument("u-1", List.of(
                new NoteEditorBlock("blk-1", NoteBlockType.PARAGRAPH, "Intro"),
                new NoteEditorBlock("blk-2", NoteBlockType.NUMBERED, "Step one")
        ));
        assertThat(validator.validate(pad)).isEmpty();
        String padJson = objectMapper.writeValueAsString(pad);
        assertThat(padJson).contains("\"type\":\"paragraph\"");
        assertThat(padJson).contains("\"type\":\"numbered\"");
    }
}
