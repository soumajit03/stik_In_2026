package com.stikin.backend.notes;

import com.stikin.backend.common.ApiResponse;
import com.stikin.backend.notes.dto.CreateNoteRequest;
import com.stikin.backend.notes.dto.NoteResponse;
import com.stikin.backend.notes.dto.UpdateNoteRequest;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated REST endpoints for user-owned sticky notes.
 */
@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<NoteResponse>> createNote(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @Valid @RequestBody CreateNoteRequest request
    ) {
        NoteResponse created = noteService.createNote(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Note created successfully"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<NoteResponse>>> listNotes(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @RequestParam(required = false) String groupId,
            @RequestParam(required = false) Boolean pinned,
            @RequestParam(required = false) NoteColor color
    ) {
        List<NoteResponse> notes = noteService.listNotes(principal.getId(), groupId, pinned, color);
        return ResponseEntity.ok(ApiResponse.ok(notes));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<NoteResponse>> getNote(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(noteService.getNote(principal.getId(), id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<NoteResponse>> updateNote(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id,
            @Valid @RequestBody UpdateNoteRequest request
    ) {
        NoteResponse updated = noteService.updateNote(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Note updated successfully"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNote(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @PathVariable String id
    ) {
        noteService.deleteNote(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Note deleted successfully"));
    }
}
