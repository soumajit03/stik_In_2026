package com.stikin.backend.security;

import com.stikin.backend.users.AccountStatus;
import com.stikin.backend.users.UserDocument;
import java.io.Serial;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Immutable Spring Security principal derived from {@link UserDocument}.
 * Never serialized directly in REST responses.
 */
public class StikInUserPrincipal implements UserDetails {

    @Serial
    private static final long serialVersionUID = 1L;

    private final String id;
    private final String email;
    private final String passwordHash;
    private final String displayName;
    private final AccountStatus status;

    public StikInUserPrincipal(
            String id,
            String email,
            String passwordHash,
            String displayName,
            AccountStatus status
    ) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.displayName = displayName;
        this.status = status;
    }

    public static StikInUserPrincipal from(UserDocument user) {
        return new StikInUserPrincipal(
                user.getId(),
                user.getEmail(),
                user.getPasswordHash(),
                user.getDisplayName(),
                user.getStatus()
        );
    }

    public String getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getDisplayName() {
        return displayName;
    }

    public AccountStatus getStatus() {
        return status;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return status != AccountStatus.DISABLED;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return status == AccountStatus.ACTIVE;
    }
}
