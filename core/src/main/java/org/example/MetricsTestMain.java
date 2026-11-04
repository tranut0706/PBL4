package org.example;

import org.example.core.metrics.SystemMetricsCollector;
import org.example.core.metrics.WorkerMetrics;

public class MetricsTestMain {

    public static void main(String[] args)
            throws InterruptedException {

        SystemMetricsCollector collector =
                new SystemMetricsCollector();

        while (true) {

            WorkerMetrics metrics =
                    collector.collect();

            System.out.println(
                    "[METRICS] " + metrics
            );

            Thread.sleep(2000);
        }
    }
}