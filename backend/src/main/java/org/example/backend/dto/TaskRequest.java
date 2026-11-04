package org.example.backend.dto;

public class TaskRequest {

    private String taskId;
    private String jobId;
    private String type;
    private String payload;
    private Integer maxRetries;
    private String priority;
    private Integer timeoutSeconds = 60;
    private String scheduledTime;
    private Integer delaySeconds;

    public TaskRequest() {
    }

    public Integer getTimeoutSeconds() {
        return timeoutSeconds != null ? timeoutSeconds : 60;
    }

    public void setTimeoutSeconds(Integer timeoutSeconds) {
        this.timeoutSeconds = timeoutSeconds;
    }

    public String getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(String scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public Integer getDelaySeconds() {
        return delaySeconds;
    }

    public void setDelaySeconds(Integer delaySeconds) {
        this.delaySeconds = delaySeconds;
    }

    public String getTaskId() {
        return taskId;
    }

    public String getJobId() {
        return jobId;
    }

    public String getType() {
        return type;
    }

    public String getPayload() {
        return payload;
    }

    public Integer getMaxRetries() {
        return maxRetries;
    }

    public String getPriority() {
        return priority;
    }

    public void setTaskId(String taskId) {
        this.taskId = taskId;
    }

    public void setJobId(String jobId) {
        this.jobId = jobId;
    }

    public void setType(String type) {
        this.type = type;
    }

    public void setPayload(String payload) {
        this.payload = payload;
    }

    public void setMaxRetries(Integer maxRetries) {
        this.maxRetries = maxRetries;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }
}