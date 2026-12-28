package com.stikin.backend.security;

import com.stikin.backend.users.UserDocument;
import com.stikin.backend.users.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Loads StikIn users from MongoDB by normalized email address.
 */
@Service
public class StikInUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public StikInUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        String normalizedEmail = UserDocument.normalizeEmail(username);
        if (normalizedEmail == null || normalizedEmail.isBlank()) {
            throw new UsernameNotFoundException("User not found.");
        }
        UserDocument user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found."));
        return StikInUserPrincipal.from(user);
    }
}
