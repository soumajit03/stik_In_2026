package com.stikin.backend.notes;

import com.mongodb.client.result.UpdateResult;
import com.stikin.backend.common.ConflictException;
import com.stikin.backend.common.ResourceNotFoundException;
import com.stikin.backend.notes.dto.CreateNoteGroupRequest;
import com.stikin.backend.notes.dto.DeleteNoteGroupResponse;
import com.stikin.backend.notes.dto.NoteGroupResponse;
import com.stikin.backend.notes.dto.RenameNoteGroupRequest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

/**
 * Ownership-scoped Note Group management preserving the default {@code General} group.
 * Deleting a custom group safely reassigns all of its notes to {@code general} so zero notes are orphaned.
 */
@Service
public class NoteGroupService {

    public static final String DEFAULT_GROUP_KEY = NoteDocument.DEFAULT_GROUP_ID;
    public static final String DEFAULT_GROUP_NAME = "General";
    private static final String GROUP_NOT_FOUND_MESSAGE = "Note group not found.";

    private final NoteGroupRepository noteGroupRepository;
    private final MongoTemplate mongoTemplate;

    public NoteGroupService(NoteGroupRepository noteGroupRepository, MongoTemplate mongoTemplate) {
        this.noteGroupRepository = noteGroupRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public NoteGroupDocument ensureDefaultGroup(String userId) {
        return noteGroupRepository.findByUserIdAndGroupKey(userId, DEFAULT_GROUP_KEY)
                .orElseGet(() -> {
                    try {
                        return noteGroupRepository.save(
                                new NoteGroupDocument(userId, DEFAULT_GROUP_KEY, DEFAULT_GROUP_NAME, true)
                        );
                    } catch (DuplicateKeyException ex) {
                        return noteGroupRepository.findByUserIdAndGroupKey(userId, DEFAULT_GROUP_KEY)
                                .orElseThrow(() -> ex);
                    }
                });
    }

    public void assertGroupExistsForUser(String userId, String groupKey) {
        if (DEFAULT_GROUP_KEY.equals(groupKey)) {
            ensureDefaultGroup(userId);
            return;
        }
        if (!noteGroupRepository.existsByUserIdAndGroupKey(userId, groupKey)) {
            throw new IllegalArgumentException("Referenced note group does not exist.");
        }
    }

    public List<NoteGroupResponse> listGroups(String userId) {
        ensureDefaultGroup(userId);
        List<NoteGroupDocument> all = new ArrayList<>(noteGroupRepository.findByUserId(userId));
        all.sort(Comparator
                .comparing((NoteGroupDocument g) -> !DEFAULT_GROUP_KEY.equals(g.getGroupKey()))
                .thenComparing(g -> g.getCreatedAt() == null ? Instant.EPOCH : g.getCreatedAt()));
        return all.stream().map(NoteGroupResponse::from).toList();
    }

    public NoteGroupResponse createGroup(String userId, CreateNoteGroupRequest request) {
        ensureDefaultGroup(userId);
        String name = request.name().trim();
        if (name.isEmpty()) {
            throw new IllegalArgumentException("Group name must not be blank.");
        }

        String rawKey = (request.groupKey() == null || request.groupKey().isBlank())
                ? name
                : request.groupKey();
        String groupKey = normalizeGroupKey(rawKey);

        if (DEFAULT_GROUP_KEY.equals(groupKey)) {
            throw new ConflictException("The 'general' group key is reserved for the default group.");
        }
        if (noteGroupRepository.existsByUserIdAndGroupKey(userId, groupKey)) {
            throw new ConflictException("A note group with this key already exists.");
        }

        try {
            NoteGroupDocument saved = noteGroupRepository.save(
                    new NoteGroupDocument(userId, groupKey, name, false)
            );
            return NoteGroupResponse.from(saved);
        } catch (DuplicateKeyException ex) {
            throw new ConflictException("A note group with this key already exists.");
        }
    }

    public NoteGroupResponse renameGroup(String userId, String groupKey, RenameNoteGroupRequest request) {
        String normalizedKey = normalizeGroupKey(groupKey);
        if (DEFAULT_GROUP_KEY.equals(normalizedKey)) {
            throw new IllegalArgumentException("The default General group cannot be renamed.");
        }

        NoteGroupDocument group = noteGroupRepository.findByUserIdAndGroupKey(userId, normalizedKey)
                .orElseThrow(() -> new ResourceNotFoundException(GROUP_NOT_FOUND_MESSAGE));

        String newName = request.name().trim();
        if (newName.isEmpty()) {
            throw new IllegalArgumentException("Group name must not be blank.");
        }
        group.setName(newName);
        return NoteGroupResponse.from(noteGroupRepository.save(group));
    }

    public DeleteNoteGroupResponse deleteGroup(String userId, String groupKey) {
        String normalizedKey = normalizeGroupKey(groupKey);
        if (DEFAULT_GROUP_KEY.equals(normalizedKey)) {
            throw new IllegalArgumentException("The default General group cannot be deleted.");
        }

        NoteGroupDocument group = noteGroupRepository.findByUserIdAndGroupKey(userId, normalizedKey)
                .orElseThrow(() -> new ResourceNotFoundException(GROUP_NOT_FOUND_MESSAGE));

        ensureDefaultGroup(userId);

        // Safely reassign every note belonging to this user+group back to General before deleting.
        Query noteQuery = Query.query(Criteria.where("userId").is(userId).and("groupId").is(group.getGroupKey()));
        Update reassign = new Update()
                .set("groupId", DEFAULT_GROUP_KEY)
                .set("updatedAt", Instant.now());
        UpdateResult updated = mongoTemplate.updateMulti(noteQuery, reassign, NoteDocument.class);

        noteGroupRepository.deleteByUserIdAndGroupKey(userId, group.getGroupKey());
        return new DeleteNoteGroupResponse(true, updated.getModifiedCount());
    }

    public static String normalizeGroupKey(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Group key must not be blank.");
        }
        String slug = raw.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (slug.isEmpty()) {
            throw new IllegalArgumentException("Group key must contain at least one letter or digit.");
        }
        return slug.length() > 80 ? slug.substring(0, 80) : slug;
    }
}
