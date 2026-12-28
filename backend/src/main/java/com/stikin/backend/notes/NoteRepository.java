package com.stikin.backend.notes;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface NoteRepository extends MongoRepository<NoteDocument, String> {

    List<NoteDocument> findByUserIdOrderByPinnedDescUpdatedAtDesc(String userId);

    Optional<NoteDocument> findByIdAndUserId(String id, String userId);

    List<NoteDocument> findByUserIdAndGroupId(String userId, String groupId);

    List<NoteDocument> findByUserIdAndPinnedTrue(String userId);

    long deleteByIdAndUserId(String id, String userId);
}
