package com.stikin.backend.users;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Locale;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * MongoDB document representing a StikIn user account.
 * Authentication and password-hashing flows are implemented on Day 18;
 * {@code passwordHash} must never hold plaintext passwords and is excluded from JSON output.
 */
@Document(collection = "users")
public class UserDocument {

    @Id
    private String id;

    @NotBlank(message = "Email is required.")
    @Email(message = "Email must be a valid email address.")
    @Size(max = 254, message = "Email must not exceed 254 characters.")
    @Indexed(unique = true)
    private String email;

    @JsonIgnore
    @NotBlank(message = "Password hash is required.")
    @Size(max = 255, message = "Password hash must not exceed 255 characters.")
    private String passwordHash;

    @NotBlank(message = "Display name is required.")
    @Size(max = 80, message = "Display name must not exceed 80 characters.")
    private String displayName;

    @NotNull(message = "Account status is required.")
    private AccountStatus status = AccountStatus.ACTIVE;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public UserDocument() {
    }

    public UserDocument(String email, String passwordHash, String displayName) {
        setEmail(email);
        this.passwordHash = passwordHash;
        setDisplayName(displayName);
        this.status = AccountStatus.ACTIVE;
    }

    public static String normalizeEmail(String rawEmail) {
        return rawEmail == null ? null : rawEmail.trim().toLowerCase(Locale.ROOT);
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = normalizeEmail(email);
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName == null ? null : displayName.trim();
    }

    public AccountStatus getStatus() {
        return status;
    }

    public void setStatus(AccountStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
