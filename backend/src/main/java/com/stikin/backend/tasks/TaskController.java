package com.stikin.backend.tasks;

import com.stikin.backend.common.ApiResponse;
import com.stikin.backend.security.StikInUserPrincipal;
import com.stikin.backend.tasks.dto.CreateTaskRequest;
import com.stikin.backend.tasks.dto.TaskResponse;
import com.stikin.backend.tasks.dto.UpdateTaskRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated REST endpoints for user-owned tasks.
 */
@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TaskResponse>> createTask(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @Valid @RequestBody CreateTaskRequest request
    ) {
        TaskResponse created = taskService.createTask(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Task created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TaskResponse>>> listTasks(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @RequestParam(required = false) Boolean completed,
            @RequestParam(required = false) Boolean missed,
            @RequestParam(required = false) String dueDate,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) String recurrenceSeriesId
    ) {
        List<TaskResponse> tasks = taskService.listTasks(
                principal.getId(),
                completed,
                missed,
                dueDate,
                category,
                priority,
                recurrenceSeriesId
        );
        return ResponseEntity.ok(ApiResponse.ok(tasks));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskResponse>> getTask(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(taskService.getTask(principal.getId(), id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskResponse>> updateTask(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody UpdateTaskRequest request
    ) {
        TaskResponse updated = taskService.updateTask(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Task updated successfully"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTask(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id
    ) {
        taskService.deleteTask(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Task deleted successfully"));
    }
}
