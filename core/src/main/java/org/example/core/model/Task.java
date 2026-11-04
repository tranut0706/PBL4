package org.example.core.model;

public class Task implements Comparable<Task> {
    private final String id;
    private final String type;
    private final String payload;
    private TaskStatus status;
    private int retryCount;
    private int maxRetries;
    private String priority = "MEDIUM";
    private int timeoutSeconds = 60;

    public Task(String id, String type, String payload, int maxRetries) {
        this.id = id;
        this.payload = payload;
        this.status = TaskStatus.PENDING;
        this.type = type;
        this.maxRetries = maxRetries;
        this.retryCount = 0;
    }

    public void setPriority(String priority) {
        this.priority = priority != null ? priority : "MEDIUM";
    }

    public String getPriority() {
        return priority;
    }

    public int getTimeoutSeconds() {
        return timeoutSeconds;
    }

    public void setTimeoutSeconds(int timeoutSeconds) {
        this.timeoutSeconds = timeoutSeconds > 0 ? timeoutSeconds : 60;
    }

    private int getPriorityValue() {
        if ("HIGH".equalsIgnoreCase(priority)) return 3;
        if ("MEDIUM".equalsIgnoreCase(priority)) return 2;
        if ("LOW".equalsIgnoreCase(priority)) return 1;
        return 2;
    }

    @Override
    public int compareTo(Task other) {
        return Integer.compare(other.getPriorityValue(), this.getPriorityValue());
    }

    public Task(String id, String type, String payload) {
        this(id, type, payload, 3);
    }

    public String getId() {
        return id;
    }

    public String getPayload() {
        return payload;
    }

    public String getType() {
        return type;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void setMaxRetries(int maxRetries) {
        this.maxRetries = maxRetries;
    }

    public int getMaxRetries() {
        return maxRetries;
    }

    public int getRetryCount() {
        return retryCount;
    }

    public boolean canRetry() {
        return retryCount < maxRetries;
    }

    public void incrementRetryCount() {
        retryCount++;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
    }
    @Override
    public String toString() {

        return "Task{" +
                "id='" + id + '\'' +
                ", type='" + type + '\'' +
                ", payload='" + payload + '\'' +
                ", status=" + status +
                ", retryCount=" + retryCount +
                ", maxRetries=" + maxRetries +
                '}';
    }

}
