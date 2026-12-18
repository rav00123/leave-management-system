package com.ravi.leavemanager;

import java.util.concurrent.Executor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "taskExecutor")
    public Executor taskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);      // threads always kept ready
        executor.setMaxPoolSize(8);       // extra threads, used only when the queue is full
        executor.setQueueCapacity(50);    // waiting tasks
        executor.setThreadNamePrefix("worker-");
        executor.initialize();
        return executor;
    }
}