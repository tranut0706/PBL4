package org.example.core.registry;

import org.example.core.model.Task;

public class TaskAssignment {

    private final Task task;
    private final String workerId;

    public TaskAssignment(
            Task task,
            String workerId
    ) {

        this.task = task;
        this.workerId = workerId;
    }

    public Task getTask() {
        return task;
    }

    public String getWorkerId() {
        return workerId;
    }

    @Override
    public String toString() {

        return "TaskAssignment{" +
                "task=" + task.getId() +
                ", workerId='" + workerId + '\'' +
                '}';
    }
}