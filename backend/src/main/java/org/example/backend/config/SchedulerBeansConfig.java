package org.example.backend.config;

import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.registry.WorkerRegistry;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SchedulerBeansConfig {

    @Bean
    public WorkerRegistry workerRegistry(
            @Value("${scheduler.worker-timeout-ms:5000}") long workerTimeoutMillis
    ) {
        return new WorkerRegistry(workerTimeoutMillis);
    }

    @Bean
    public TaskAssignmentRegistry taskAssignmentRegistry() {
        return new TaskAssignmentRegistry();
    }

    @Bean
    public TaskAttemptRegistry taskAttemptRegistry() {
        return new TaskAttemptRegistry();
    }
}
