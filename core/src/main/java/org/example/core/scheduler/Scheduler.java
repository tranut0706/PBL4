package org.example.core.scheduler;


import org.example.core.model.Task;
import org.example.core.queue.TaskQueue;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.WorkerRegistry;
import org.example.core.scheduler.strategy.WorkerSelectionStrategy;

public class Scheduler {
    private final WorkerRegistry workerRegistry;

    private final WorkerSelectionStrategy strategy;

    private final TaskAssignmentRegistry assignmentRegistry;

    private final TaskQueue taskQueue;


    public Scheduler(
            WorkerRegistry workerRegistry,
            WorkerSelectionStrategy strategy,
            TaskAssignmentRegistry assignmentRegistry,
            TaskQueue taskQueue
    ) {
        this.workerRegistry = workerRegistry;
        this.strategy = strategy;
        this.assignmentRegistry = assignmentRegistry;
        this.taskQueue = taskQueue;
    }


    public void submit(Task task) {

        taskQueue.submit(task);

        System.out.println(
                "[SCHEDULER] Task submitted: "
                        + task.getId()
        );
    }

}
