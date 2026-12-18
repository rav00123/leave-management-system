package com.ravi.leavemanager;

import java.time.Duration;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Component
@EnableScheduling
public class RefreshTokenCleanupJob {

    private final RefreshTokenRepository repository;

    public RefreshTokenCleanupJob(RefreshTokenRepository repository) {
        this.repository = repository;
    }

    // Runs 30 seconds after startup, then every hour
    @Scheduled(initialDelay = 30_000, fixedRate = 3_600_000)
    @Transactional
    public void deleteOldTokens() {
        // Expired tokens are kept for one more day, so that replaying an old one is still detected
        int deleted = repository.deleteExpiredBefore(Instant.now().minus(Duration.ofDays(1)));
        if (deleted > 0) {
            log.info("Deleted {} expired refresh token(s)", deleted);
        }
    }
}