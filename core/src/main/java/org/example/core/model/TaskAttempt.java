package org.example.core.model;

public class TaskAttempt {

    private final int attemptNumber;

    private final String workerId;

    private TaskStatus taskStatus;

    public TaskAttempt(
            int attemptNumber,
            String workerId,
            TaskStatus taskStatus
    ) {
        this.attemptNumber = attemptNumber;
        this.taskStatus = taskStatus;
        this.workerId = workerId;
    }

    public String getWorkerId() {
        return workerId;
    }

    public int getAttemptNumber() {
        return attemptNumber;
    }

    public TaskStatus getTaskStatus() {
        return taskStatus;
    }

    public void setTaskStatus(TaskStatus taskStatus) {
        this.taskStatus = taskStatus;
    }
}