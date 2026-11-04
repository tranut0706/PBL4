package org.example.core.retry;

import org.example.core.model.Task;
import org.example.core.model.TaskStatus;
import org.example.core.scheduler.Scheduler;

public class RetryService {

    private final Scheduler scheduler;

    public RetryService(
            Scheduler scheduler
    ) {
        this.scheduler = scheduler;
    }

    public boolean retry(Task task) {

        if (!task.canRetry()) {

            System.out.println(
                    "[RETRY] Không thể retry task "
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

        scheduler.submit(task);

        return true;
    }
}