package com.stikin.backend.security;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RememberMeTokenRepository extends MongoRepository<RememberMeTokenDocument, String> {

    List<RememberMeTokenDocument> findByUsername(String username);

    void deleteByUsername(String username);
}
