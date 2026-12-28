package com.stikin.backend.notes;

import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface QuickPadRepository extends MongoRepository<QuickPadDocument, String> {

    Optional<QuickPadDocument> findByUserId(String userId);
}
