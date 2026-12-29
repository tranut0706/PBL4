package org.example.core.retry;

import org.example.core.model.Task;
import org.example.core.model.TaskStatus;
import org.example.core.queue.TaskQueue;

public class RetryService {

    private final TaskQueue taskQueue;

    public RetryService(
            TaskQueue taskQueue
    ) {
        this.taskQueue = taskQueue;
    }

    public boolean retry(Task task) {

        if (!task.canRetry()) {

            System.out.println(
                    "[RETRY] Cannot retry task "
                            + task.getId()
            );

            return false;
        }

        task.incrementRetryCount();

        task.setStatus(
                TaskStatus.RETRYING
        );

        System.out.println(
                "[RETRY] Retrying "
                        + task.getId()
                        + " attempt="
                        + task.getRetryCount()
        );

        taskQueue.submit(task);

        return true;
    }
}