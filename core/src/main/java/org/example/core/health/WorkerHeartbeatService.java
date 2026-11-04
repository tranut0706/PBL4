package org.example.core.health;

import org.example.core.metrics.SystemMetricsCollector;
import org.example.core.metrics.WorkerMetrics;
import org.example.network.protocol.Message;
import org.example.network.protocol.MessageType;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

public class WorkerHeartbeatService {

    private final String workerId;
    private final Consumer<Message> sender;

    private final ScheduledExecutorService scheduler;

    private final SystemMetricsCollector metricsCollector;
    private final long intervalMillis;

    public WorkerHeartbeatService(
            String workerId,
            Consumer<Message> sender,
            long intervalMillis
    ) {

        this.workerId = workerId;
        this.sender = sender;
        if (intervalMillis <= 0) {
            throw new IllegalArgumentException("Heartbeat interval must be positive");
        }
        this.intervalMillis = intervalMillis;

        this.scheduler =
                Executors.newSingleThreadScheduledExecutor();

        this.metricsCollector =
                new SystemMetricsCollector();
    }

    public void start() {

        scheduler.scheduleAtFixedRate(
                this::sendHeartbeat,
                0,
                intervalMillis,
                TimeUnit.MILLISECONDS
        );
    }

    private void sendHeartbeat() {

        WorkerMetrics metrics =
                metricsCollector.collect();

        Message message =
                new Message(
                        MessageType.HEARTBEAT,
                        workerId,
                        String.valueOf(metrics.getCpuUsage()),
                        String.valueOf(metrics.getMemoryUsage()),
                        String.valueOf(metrics.getCpuCores())
                );

        sender.accept(message);

        System.out.println(
                "[METRICS] Worker="
                        + workerId
                        + " CPU="
                        + String.format(
                        "%.2f",
                        metrics.getCpuUsage()
                )
                        + "% RAM="
                        + String.format(
                        "%.2f",
                        metrics.getMemoryUsage()
                )
                        + "% CORES="
                        + metrics.getCpuCores()
        );
    }

    public void stop() {

        scheduler.shutdownNow();
    }
}