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

        System.out.println("[RECOVERY] đang phục hồi các task của worker: " + workerId);

        List<TaskAssignment> assignments = assignmentRegistry.getAssignmentsByWorkerId(workerId);

        if (assignments.isEmpty()) {
            System.out.println("[RECOVERY] Không có task nào để phục hồi cho worker: " + workerId);
            return;
        }

        for (TaskAssignment assignment : assignments) {

            Task task = assignment.getTask();
            System.out.println("[RECOVERY] đang phục hồi task: " + task.getId());

            task.setStatus(TaskStatus.FAILED);
            assignmentRegistry.remove(task.getId());
            attemptRegistry.updateLatestAttemptStatus(task.getId(), TaskStatus.FAILED);

            boolean retried = retryService.retry(task);

            if (retried) {
                System.out.println("[RECOVERY] Task " + task.getId() + " đang được retry");
            } else {
                System.out.println("[RECOVERY] Task " + task.getId() + " không thể retry và đã thất bại");
            }

                if (listener != null) {
                    listener.onTaskRecovered(task, retried);
                }
        }
    }
}