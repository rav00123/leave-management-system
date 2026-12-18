package com.ravi.leavemanager;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class NotificationService {

    @Async("taskExecutor")
    public void sendDecisionEmail(String toEmail, String name, LeaveStatus status) {
        log.info("Preparing email for {} on thread {}", toEmail, Thread.currentThread().getName());
        try {
            Thread.sleep(3000); // pretend this is a slow mail server
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return;
        }
        log.info("EMAIL SENT to {}: Hi {}, your leave request was {}", toEmail, name, status);
    }
}