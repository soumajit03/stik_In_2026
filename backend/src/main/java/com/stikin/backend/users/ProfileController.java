package com.stikin.backend.users;

import com.stikin.backend.common.ApiResponse;
import com.stikin.backend.security.StikInUserPrincipal;
import com.stikin.backend.users.dto.ProfileResponse;
import com.stikin.backend.users.dto.UpdateProfileRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated REST endpoints for viewing and updating the signed-in user's profile.
 */
@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<ProfileResponse>> getProfile(
            @AuthenticationPrincipal StikInUserPrincipal principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(profileService.getProfile(principal.getId())));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<ProfileResponse>> updateProfile(
            @AuthenticationPrincipal StikInUserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        ProfileResponse updated = profileService.updateProfile(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Profile updated successfully"));
    }
}
