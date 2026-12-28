package com.stikin.backend.notes;

import com.stikin.backend.common.ResourceNotFoundException;
import com.stikin.backend.notes.dto.CreateNoteRequest;
import com.stikin.backend.notes.dto.NoteResponse;
import com.stikin.backend.notes.dto.UpdateNoteRequest;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

/**
 * Ownership-scoped Sticky Note service backed by MongoDB.
 * Preserves layout, reminder, color, pinned status, and group associations on partial updates.
 */
@Service
public class NoteService {

    private static final String NOTE_NOT_FOUND_MESSAGE = "Note not found.";

    private final NoteRepository noteRepository;
    private final NoteGroupService noteGroupService;
    private final MongoTemplate mongoTemplate;

    public NoteService(
            NoteRepository noteRepository,
            NoteGroupService noteGroupService,
            MongoTemplate mongoTemplate
    ) {
        this.noteRepository = noteRepository;
        this.noteGroupService = noteGroupService;
        this.mongoTemplate = mongoTemplate;
    }

    public NoteResponse createNote(String userId, CreateNoteRequest request) {
        String title = request.title().trim();
        String content = request.content();
        if (title.isEmpty() && content.trim().isEmpty()) {
            throw new IllegalArgumentException("A note must contain a title or content.");
        }

        String groupId = (request.groupId() == null || request.groupId().isBlank())
                ? NoteGroupService.DEFAULT_GROUP_KEY
                : NoteGroupService.normalizeGroupKey(request.groupId());
        noteGroupService.assertGroupExistsForUser(userId, groupId);

        if (request.reminder() != null) {
            validateReminderLocalDate(request.reminder());
        }

        NoteDocument doc = new NoteDocument(userId, title, content);
        doc.setGroupId(groupId);
        doc.setColor(request.color() == null ? NoteColor.DEFAULT : request.color());
        doc.setPinned(Boolean.TRUE.equals(request.pinned()));
        doc.setLayout(request.layout());
        doc.setReminder(request.reminder());

        return NoteResponse.from(noteRepository.save(doc));
    }

    public List<NoteResponse> listNotes(
            String userId,
            String groupId,
            Boolean pinned,
            NoteColor color
    ) {
        if (groupId == null && pinned == null && color == null) {
            return noteRepository.findByUserIdOrderByPinnedDescUpdatedAtDesc(userId).stream()
                    .map(NoteResponse::from)
                    .toList();
        }

        Criteria criteria = Criteria.where("userId").is(userId);
        if (groupId != null && !groupId.isBlank()) {
            criteria = criteria.and("groupId").is(NoteGroupService.normalizeGroupKey(groupId));
        }
        if (pinned != null) {
            criteria = criteria.and("pinned").is(pinned);
        }
        if (color != null) {
            criteria = criteria.and("color").is(color);
        }

        Query query = Query.query(criteria).with(Sort.by(
                Sort.Order.desc("pinned"),
                Sort.Order.desc("updatedAt")
        ));
        return mongoTemplate.find(query, NoteDocument.class).stream()
                .map(NoteResponse::from)
                .toList();
    }

    public NoteResponse getNote(String userId, String noteId) {
        NoteDocument doc = noteRepository.findByIdAndUserId(noteId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(NOTE_NOT_FOUND_MESSAGE));
        return NoteResponse.from(doc);
    }

    public NoteResponse updateNote(String userId, String noteId, UpdateNoteRequest request) {
        NoteDocument doc = noteRepository.findByIdAndUserId(noteId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(NOTE_NOT_FOUND_MESSAGE));

        if (request.title() != null) {
            doc.setTitle(request.title().trim());
        }
        if (request.content() != null) {
            doc.setContent(request.content());
        }
        if (doc.getTitle().isEmpty() && doc.getContent().trim().isEmpty()) {
            throw new IllegalArgumentException("A note must contain a title or content.");
        }
        if (request.groupId() != null) {
            String targetGroup = NoteGroupService.normalizeGroupKey(request.groupId());
            noteGroupService.assertGroupExistsForUser(userId, targetGroup);
            doc.setGroupId(targetGroup);
        }
        if (request.color() != null) {
            doc.setColor(request.color());
        }
        if (request.pinned() != null) {
            doc.setPinned(request.pinned());
        }
        if (Boolean.TRUE.equals(request.clearLayout())) {
            doc.setLayout(null);
        } else if (request.layout() != null) {
            doc.setLayout(request.layout());
        }
        if (Boolean.TRUE.equals(request.clearReminder())) {
            doc.setReminder(null);
        } else if (request.reminder() != null) {
            validateReminderLocalDate(request.reminder());
            doc.setReminder(request.reminder());
        }

        return NoteResponse.from(noteRepository.save(doc));
    }

    public void deleteNote(String userId, String noteId) {
        long deleted = noteRepository.deleteByIdAndUserId(noteId, userId);
        if (deleted == 0) {
            throw new ResourceNotFoundException(NOTE_NOT_FOUND_MESSAGE);
        }
    }

    private static void validateReminderLocalDate(NoteReminder reminder) {
        try {
            LocalDate.parse(reminder.localDate());
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("reminder.localDate must be a valid calendar date (YYYY-MM-DD).");
        }
    }
}
