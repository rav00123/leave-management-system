package com.ravi.leavemanager;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RefreshTokenService {

    // The owner of a refresh token, plus the new refresh token that replaces it
    public record Rotation(AppUser user, String refreshToken) {
    }

    private final RefreshTokenRepository repository;
    private final Duration lifetime;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository,
                               @Value("${app.refresh.expiration-seconds}") long lifetimeSeconds) {
        this.repository = repository;
        this.lifetime = Duration.ofSeconds(lifetimeSeconds);
    }

    // Creates a refresh token and returns the real value. This is the only time it exists in plain form.
    @Transactional
    public String issue(AppUser user) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        Instant now = Instant.now();
        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setTokenHash(hash(rawToken));
        token.setCreatedAt(now);
        token.setExpiresAt(now.plus(lifetime));
        repository.save(token);
        return rawToken;
    }

    // Swaps a valid refresh token for a new one. Each token works only once.
    // noRollbackFor keeps the "revoke everything" update when we then throw the 401.
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Rotation rotate(String rawToken) {
        RefreshToken token = repository.findByTokenHash(hash(rawToken))
                .orElseThrow(this::invalid);
        Instant now = Instant.now();

        if (token.getRevokedAt() != null) {
            // An already-used token came back. It was probably stolen,
            // so end every login of this user, the thief's and the real one's.
            repository.revokeAllForUser(token.getUser(), now, "REUSE_DETECTED");
            throw invalid();
        }
        if (token.getExpiresAt().isBefore(now)) {
            throw invalid();
        }

        token.setRevokedAt(now);
        token.setRevokeReason("ROTATED");
        AppUser user = token.getUser();
        return new Rotation(user, issue(user));
    }

    // Logout: this refresh token can never be used again
    @Transactional
    public void revoke(String rawToken, String reason) {
        repository.findByTokenHash(hash(rawToken)).ifPresent(token -> {
            if (token.getRevokedAt() == null) {
                token.setRevokedAt(Instant.now());
                token.setRevokeReason(reason);
            }
        });
    }

    private ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token");
    }

    private String hash(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}