package org.example.backend.mapper;

import org.example.backend.entity.Task;

public class TaskMapper {

    public static org.example.core.model.Task toCoreTask(Task entity) {

        int maxRetries = entity.getMaxRetries() != null ? entity.getMaxRetries() : 3;
        org.example.core.model.Task coreTask =
                new org.example.core.model.Task(
                        entity.getTaskId(),
                        entity.getType(),
                        entity.getPayload(),
                        maxRetries
                );

        if (entity.getStatus() != null) {
            try {
                coreTask.setStatus(
                        org.example.core.model.TaskStatus
                                .valueOf(entity.getStatus())
                );
            } catch (Exception ignored) {
            }
        }

        int retryCount = entity.getRetryCount() != null ? entity.getRetryCount() : 0;
        for (int i = 0; i < retryCount; i++) {
            coreTask.incrementRetryCount();
        }

        String priority = entity.getPriority() != null ? entity.getPriority() : "MEDIUM";
        coreTask.setPriority(priority);

        int timeoutSeconds = entity.getTimeoutSeconds() != null ? entity.getTimeoutSeconds() : 60;
        coreTask.setTimeoutSeconds(timeoutSeconds);

        return coreTask;
    }
}