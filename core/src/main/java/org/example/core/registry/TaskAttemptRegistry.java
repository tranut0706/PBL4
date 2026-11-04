package org.example.core.registry;

import org.example.core.model.TaskAttempt;
import org.example.core.model.TaskStatus;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ConcurrentHashMap;

public class TaskAttemptRegistry {

    private final Map<String, List<TaskAttempt>> attempts;

    public TaskAttemptRegistry() {
        attempts = new ConcurrentHashMap<>();
    }

    public void addAttempt(
            String taskId,
            TaskAttempt attempt
    ) {

        attempts
                .computeIfAbsent(
                        taskId,
                        key -> new CopyOnWriteArrayList<>()
                )
                .add(attempt);

        System.out.println(
                "[ATTEMPT] "
                        + taskId
                        + " -> attempt "
                        + attempt.getAttemptNumber()
                        + " on "
                        + attempt.getWorkerId()
                        + " status="
                        + attempt.getTaskStatus()
        );
    }

    public List<TaskAttempt> getAttempts(String taskId) {

        return new ArrayList<>(attempts.getOrDefault(
                taskId,
                List.of()
        ));
    }

    public int getAttemptCount(String taskId) {

        List<TaskAttempt> taskAttempts = attempts.get(taskId);
        return taskAttempts == null ? 0 : taskAttempts.size();
    }
    public void updateLatestAttemptStatus(
            String taskId,
            TaskStatus status
    ) {

        List<TaskAttempt> taskAttempts =
                attempts.get(taskId);

        if (taskAttempts == null || taskAttempts.isEmpty()) {
            System.out.println(
                    "[ATTEMPT] Không tìm thấy attempt nào cho " + taskId
            );
            return;
        }

        TaskAttempt latestAttempt =
                taskAttempts.get(taskAttempts.size() - 1);

        latestAttempt.setTaskStatus(status);

        System.out.println(
                "[ATTEMPT] "
                        + taskId
                        + " attempt "
                        + latestAttempt.getAttemptNumber()
                        + " status -> "
                        + status
        );
    }
}