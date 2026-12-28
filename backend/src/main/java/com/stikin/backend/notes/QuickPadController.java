package com.stikin.backend.notes;

import com.stikin.backend.common.ApiResponse;
import com.stikin.backend.notes.dto.QuickPadResponse;
import com.stikin.backend.notes.dto.UpdateQuickPadRequest;
import com.stikin.backend.security.StikInUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated REST endpoints for the user's structured QuickPad writing area.
 */
@RestController
@RequestMapping("/api/notes/quick-pad")
public class QuickPadController {

    private final QuickPadService quickPadService;

    public QuickPadController(QuickPadService quickPadService) {
        this.quickPadService = quickPadService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<QuickPadResponse>> getQuickPad(
            @AuthenticationPrincipal StikInUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(quickPadService.getQuickPad(principal.getId())));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<QuickPadResponse>> updateQuickPad(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @Valid @RequestBody UpdateQuickPadRequest request
    ) {
        QuickPadResponse updated = quickPadService.updateQuickPad(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "QuickPad updated successfully"));
    }
}
