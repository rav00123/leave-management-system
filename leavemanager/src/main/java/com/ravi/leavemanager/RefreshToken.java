package com.ravi.leavemanager;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id")
    private AppUser user;

    // SHA-256 of the token. The real token is never stored.
    @Column(nullable = false, unique = true, length = 64)
    private String tokenHash;

    private Instant createdAt;     // doubles as the login time
    private Instant expiresAt;
    private Instant revokedAt;     // null while the token is still usable
    private String revokeReason;   // ROTATED, LOGOUT or REUSE_DETECTED
}