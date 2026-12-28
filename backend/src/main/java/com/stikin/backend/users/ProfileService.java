package com.stikin.backend.users;

import com.stikin.backend.users.dto.ProfileResponse;
import com.stikin.backend.users.dto.UpdateProfileRequest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;

/**
 * Authenticated user profile service backed by existing {@link UserDocument} persistence.
 * Email, account ID, and account status remain immutable through profile endpoints.
 */
@Service
public class ProfileService {

    private final UserRepository userRepository;

    public ProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public ProfileResponse getProfile(String userId) {
        UserDocument user = loadActiveUser(userId);
        return ProfileResponse.from(user);
    }

    public ProfileResponse updateProfile(String userId, UpdateProfileRequest request) {
        UserDocument user = loadActiveUser(userId);
        user.setDisplayName(request.displayName());
        UserDocument saved = userRepository.save(user);
        return ProfileResponse.from(saved);
    }

    private UserDocument loadActiveUser(String userId) {
        UserDocument user = userRepository.findById(userId).orElse(null);
        if (user == null || user.getStatus() != AccountStatus.ACTIVE) {
            throw new BadCredentialsException("Authentication is required to access this resource.");
        }
        return user;
    }
}
