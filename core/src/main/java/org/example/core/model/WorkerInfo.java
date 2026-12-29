package org.example.core.model;

import org.example.network.connection.WorkerConnection;

import java.util.concurrent.atomic.AtomicInteger;

public class WorkerInfo {
    private final String workerId;

    private final WorkerConnection connection;

    private volatile WorkerStatus status;

    private volatile long lastHeartbeat;

    private final AtomicInteger activeTasks;

    private int weight;

    private volatile double cpuUsage;
    private volatile double memoryUsage;
    private volatile int cpuCores;
    private volatile boolean approved = false;
    private volatile long healthTimeoutMillis = DEFAULT_HEALTH_TIMEOUT_MS;

    public static final long DEFAULT_HEALTH_TIMEOUT_MS = 5_000L;

    public WorkerInfo(
            String workerId,
            WorkerConnection connection,
            int weight
    ) {

        this.workerId = workerId;

        this.connection = connection;

        this.status = WorkerStatus.STARTING;

        this.lastHeartbeat =
                System.currentTimeMillis();

        this.activeTasks =
                new AtomicInteger(0);

        this.weight = weight;

        this.cpuUsage = 0;

        this.memoryUsage = 0;

        this.cpuCores = 0;
    }
    public String getWorkerId() {
        return workerId;
    }


    public WorkerConnection getConnection() {
        return connection;
    }


    public WorkerStatus getStatus() {
        return status;
    }

    public double getCpuUsage() {
        return cpuUsage;
    }

    public double getMemoryUsage() {
        return memoryUsage;
    }

    public int getCpuCores() {
        return cpuCores;
    }

    public void setStatus(
            WorkerStatus status
    ) {

        this.status = status;
    }

    public void setWeight(int weight) {
        this.weight = weight;
    }

    public long getLastHeartbeat() {
        return lastHeartbeat;
    }

    public int getWeight() {
        return weight;
    }

    public void updateMetrics(
            double cpuUsage,
            double memoryUsage,
            int cpuCores
    ) {
        this.cpuUsage = cpuUsage;
        this.memoryUsage = memoryUsage;
        this.cpuCores = cpuCores;
    }

    public void updateHeartbeat() {

        lastHeartbeat =
                System.currentTimeMillis();

        if (status != WorkerStatus.BUSY) {

            status = WorkerStatus.IDLE;
        }
    }


    public int getActiveTasks() {
        return activeTasks.get();
    }


    public void incrementActiveTasks() {

        activeTasks.incrementAndGet();

        status = WorkerStatus.BUSY;
    }


    public void decrementActiveTasks() {

        int value =
                activeTasks.decrementAndGet();

        if (value <= 0) {

            activeTasks.set(0);

            status = WorkerStatus.IDLE;
        }
    }


    public boolean isHealthy(
            long timeoutMillis
    ) {

        long elapsed =
                System.currentTimeMillis()
                        - lastHeartbeat;

        return elapsed <= timeoutMillis;
    }

    public boolean isApproved() {
        return approved;
    }

    public void setApproved(boolean approved) {
        this.approved = approved;
    }

    public long getHealthTimeoutMillis() {
        return healthTimeoutMillis;
    }

    public void setHealthTimeoutMillis(long healthTimeoutMillis) {
        if (healthTimeoutMillis > 0) {
            this.healthTimeoutMillis = healthTimeoutMillis;
        }
    }

    public boolean isSelectable() {
        return approved
                && status != WorkerStatus.OFFLINE
                && status != WorkerStatus.STARTING
                && isHealthy(healthTimeoutMillis);
    }

    public double calculateScore() {

        double cpuScore =
                100.0 - cpuUsage;

        double memoryScore =
                100.0 - memoryUsage;

        double taskScore =
                100.0 / (1 + activeTasks.get());

        return
                cpuScore * 0.4
                        + memoryScore * 0.3
                        + taskScore * 0.3;
    }
}
