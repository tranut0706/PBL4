package org.example.core.recovery;

import org.example.core.model.Task;
import org.example.core.model.TaskStatus;
import org.example.core.registry.TaskAssignment;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.retry.RetryService;

import java.util.List;

public class RecoveryManager {

    private final TaskAssignmentRegistry assignmentRegistry;
    private final RetryService retryService;
    private final TaskAttemptRegistry attemptRegistry;
    private RecoveryListener listener;

    public RecoveryManager(
            TaskAssignmentRegistry assignmentRegistry,
            RetryService retryService,
            TaskAttemptRegistry attemptRegistry
    ) {
        this.attemptRegistry = attemptRegistry;
        this.assignmentRegistry = assignmentRegistry;
        this.retryService = retryService;
    }

    public void setListener(RecoveryListener listener) {
        this.listener = listener;
    }

    public void recoverWorker(String workerId) {

        System.out.println("[RECOVERY] Recovering tasks for worker: " + workerId);

        List<TaskAssignment> assignments = assignmentRegistry.getAssignmentsByWorkerId(workerId);

        if (assignments.isEmpty()) {
            System.out.println("[RECOVERY] No tasks to recover for worker: " + workerId);
            return;
        }

        for (TaskAssignment assignment : assignments) {

            Task task = assignment.getTask();
            System.out.println("[RECOVERY] Recovering task: " + task.getId());

            task.setStatus(TaskStatus.FAILED);
            assignmentRegistry.remove(task.getId());
            attemptRegistry.updateLatestAttemptStatus(task.getId(), TaskStatus.FAILED);

            boolean retried = retryService.retry(task);

            if (retried) {
                System.out.println("[RECOVERY] Task " + task.getId() + " scheduled for retry");
            } else {
                System.out.println("[RECOVERY] Task " + task.getId() + " cannot be retried and failed permanently");
            }

                if (listener != null) {
                    listener.onTaskRecovered(task, retried);
                }
        }
    }
}