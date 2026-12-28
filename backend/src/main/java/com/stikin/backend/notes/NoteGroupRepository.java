package com.stikin.backend.notes;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface NoteGroupRepository extends MongoRepository<NoteGroupDocument, String> {

    List<NoteGroupDocument> findByUserId(String userId);

    Optional<NoteGroupDocument> findByUserIdAndGroupKey(String userId, String groupKey);

    boolean existsByUserIdAndGroupKey(String userId, String groupKey);

    long deleteByUserIdAndGroupKey(String userId, String groupKey);
}
