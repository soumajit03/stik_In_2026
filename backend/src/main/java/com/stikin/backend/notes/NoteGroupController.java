package com.stikin.backend.notes;

import com.stikin.backend.common.ApiResponse;
import com.stikin.backend.notes.dto.CreateNoteGroupRequest;
import com.stikin.backend.notes.dto.DeleteNoteGroupResponse;
import com.stikin.backend.notes.dto.NoteGroupResponse;
import com.stikin.backend.notes.dto.RenameNoteGroupRequest;
import com.stikin.backend.security.StikInUserPrincipal;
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
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated REST endpoints for user-owned note groups.
 */
@RestController
@RequestMapping("/api/notes/groups")
public class NoteGroupController {

    private final NoteGroupService noteGroupService;

    public NoteGroupController(NoteGroupService noteGroupService) {
        this.noteGroupService = noteGroupService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<NoteGroupResponse>>> listGroups(
            @AuthenticationPrincipal StikInUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(noteGroupService.listGroups(principal.getId())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<NoteGroupResponse>> createGroup(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @Valid @RequestBody CreateNoteGroupRequest request
    ) {
        NoteGroupResponse created = noteGroupService.createGroup(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Note group created successfully"));
    }

    @PutMapping("/{groupKey}")
    public ResponseEntity<ApiResponse<NoteGroupResponse>> renameGroup(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String groupKey,
            @Valid @RequestBody RenameNoteGroupRequest request
    ) {
        NoteGroupResponse updated = noteGroupService.renameGroup(principal.getId(), groupKey, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Note group renamed successfully"));
    }

    @DeleteMapping("/{groupKey}")
    public ResponseEntity<ApiResponse<DeleteNoteGroupResponse>> deleteGroup(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String groupKey
    ) {
        DeleteNoteGroupResponse result = noteGroupService.deleteGroup(principal.getId(), groupKey);
        return ResponseEntity.ok(ApiResponse.ok(result, "Note group deleted successfully"));
    }
}
