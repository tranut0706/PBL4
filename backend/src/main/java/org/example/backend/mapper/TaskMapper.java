package org.example.backend.mapper;

import org.example.backend.entity.Task;

public class TaskMapper {

    public static org.example.core.model.Task toCoreTask(Task entity) {

        org.example.core.model.Task coreTask =
                new org.example.core.model.Task(
                        entity.getTaskId(),
                        entity.getType(),
                        entity.getPayload(),
                        entity.getMaxRetries()
                );

        coreTask.setStatus(
                org.example.core.model.TaskStatus
                        .valueOf(entity.getStatus())
        );

        for (int i = 0; i < entity.getRetryCount(); i++) {
            coreTask.incrementRetryCount();
        }

        coreTask.setPriority(entity.getPriority());
        coreTask.setTimeoutSeconds(entity.getTimeoutSeconds());

        return coreTask;
    }
}