package org.example.core.metrics;

import oshi.SystemInfo;
import oshi.hardware.CentralProcessor;
import oshi.hardware.GlobalMemory;

public class SystemMetricsCollector {

    private final SystemInfo systemInfo;
    private final CentralProcessor processor;
    private final GlobalMemory memory;

    private long[] previousCpuTicks;

    public SystemMetricsCollector() {

        systemInfo = new SystemInfo();

        processor =
                systemInfo
                        .getHardware()
                        .getProcessor();

        memory =
                systemInfo
                        .getHardware()
                        .getMemory();

        previousCpuTicks =
                processor.getSystemCpuLoadTicks();
    }

    public WorkerMetrics collect() {

        double cpuUsage =
                processor.getSystemCpuLoadBetweenTicks(
                        previousCpuTicks
                ) * 100;

        previousCpuTicks =
                processor.getSystemCpuLoadTicks();

        long totalMemory =
                memory.getTotal();

        long availableMemory =
                memory.getAvailable();

        long usedMemory =
                totalMemory - availableMemory;

        double memoryUsage =
                ((double) usedMemory / totalMemory) * 100;

        int cpuCores =
                processor.getLogicalProcessorCount();

        return new WorkerMetrics(
                cpuUsage,
                memoryUsage,
                cpuCores
        );
    }
}