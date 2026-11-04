package org.example.core.metrics;

public class WorkerMetrics {

    private double cpuUsage;
    private double memoryUsage;
    private int cpuCores;

    public WorkerMetrics(
            double cpuUsage,
            double memoryUsage,
            int cpuCores
    ) {
        this.cpuUsage = cpuUsage;
        this.memoryUsage = memoryUsage;
        this.cpuCores = cpuCores;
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

    @Override
    public String toString() {
        return "WorkerMetrics{" +
                "cpuUsage=" + String.format("%.2f", cpuUsage) + "%" +
                ", memoryUsage=" + String.format("%.2f", memoryUsage) + "%" +
                ", cpuCores=" + cpuCores +
                '}';
    }
}