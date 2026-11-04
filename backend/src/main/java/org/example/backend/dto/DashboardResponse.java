package org.example.backend.dto;

public class DashboardResponse {

    private long totalWorkers;
    private long startingWorkers;
    private long idleWorkers;
    private long busyWorkers;
    private long offlineWorkers;

    private long totalJobs;
    private long pendingJobs;
    private long runningJobs;
    private long completedJobs;
    private long failedJobs;

    private long totalTasks;
    private long pendingTasks;
    private long runningTasks;
    private long completedTasks;
    private long failedTasks;

    private long queueSize;
    private double throughputPerMinute;
    private double avgExecutionTimeMs;
    private double retryRate;

    public DashboardResponse() {
    }

    public long getTotalWorkers() {
        return totalWorkers;
    }

    public void setTotalWorkers(long totalWorkers) {
        this.totalWorkers = totalWorkers;
    }

    public long getStartingWorkers() {
        return startingWorkers;
    }

    public void setStartingWorkers(long startingWorkers) {
        this.startingWorkers = startingWorkers;
    }

    public long getIdleWorkers() {
        return idleWorkers;
    }

    public void setIdleWorkers(long idleWorkers) {
        this.idleWorkers = idleWorkers;
    }

    public long getBusyWorkers() {
        return busyWorkers;
    }

    public void setBusyWorkers(long busyWorkers) {
        this.busyWorkers = busyWorkers;
    }

    public long getOfflineWorkers() {
        return offlineWorkers;
    }

    public void setOfflineWorkers(long offlineWorkers) {
        this.offlineWorkers = offlineWorkers;
    }

    public long getTotalJobs() {
        return totalJobs;
    }

    public void setTotalJobs(long totalJobs) {
        this.totalJobs = totalJobs;
    }

    public long getPendingJobs() {
        return pendingJobs;
    }

    public void setPendingJobs(long pendingJobs) {
        this.pendingJobs = pendingJobs;
    }

    public long getRunningJobs() {
        return runningJobs;
    }

    public void setRunningJobs(long runningJobs) {
        this.runningJobs = runningJobs;
    }

    public long getCompletedJobs() {
        return completedJobs;
    }

    public void setCompletedJobs(long completedJobs) {
        this.completedJobs = completedJobs;
    }

    public long getFailedJobs() {
        return failedJobs;
    }

    public void setFailedJobs(long failedJobs) {
        this.failedJobs = failedJobs;
    }

    public long getTotalTasks() {
        return totalTasks;
    }

    public void setTotalTasks(long totalTasks) {
        this.totalTasks = totalTasks;
    }

    public long getPendingTasks() {
        return pendingTasks;
    }

    public void setPendingTasks(long pendingTasks) {
        this.pendingTasks = pendingTasks;
    }

    public long getRunningTasks() {
        return runningTasks;
    }

    public void setRunningTasks(long runningTasks) {
        this.runningTasks = runningTasks;
    }

    public long getCompletedTasks() {
        return completedTasks;
    }

    public void setCompletedTasks(long completedTasks) {
        this.completedTasks = completedTasks;
    }

    public long getFailedTasks() {
        return failedTasks;
    }

    public void setFailedTasks(long failedTasks) {
        this.failedTasks = failedTasks;
    }

    public long getQueueSize() {
        return queueSize;
    }

    public void setQueueSize(long queueSize) {
        this.queueSize = queueSize;
    }

    public double getThroughputPerMinute() {
        return throughputPerMinute;
    }

    public void setThroughputPerMinute(double throughputPerMinute) {
        this.throughputPerMinute = throughputPerMinute;
    }

    public double getAvgExecutionTimeMs() {
        return avgExecutionTimeMs;
    }

    public void setAvgExecutionTimeMs(double avgExecutionTimeMs) {
        this.avgExecutionTimeMs = avgExecutionTimeMs;
    }

    public double getRetryRate() {
        return retryRate;
    }

    public void setRetryRate(double retryRate) {
        this.retryRate = retryRate;
    }
}