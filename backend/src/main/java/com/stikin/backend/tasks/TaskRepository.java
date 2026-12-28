package com.stikin.backend.tasks;

import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TaskRepository extends MongoRepository<TaskDocument, String> {

    List<TaskDocument> findByUserId(String userId);

    Optional<TaskDocument> findByIdAndUserId(String id, String userId);

    List<TaskDocument> findByUserIdAndCompleted(String userId, boolean completed);

    List<TaskDocument> findByUserIdAndDueDate(String userId, String dueDate);

    List<TaskDocument> findByUserIdAndRecurrenceSeriesId(String userId, String recurrenceSeriesId);

    long deleteByIdAndUserId(String id, String userId);
}
