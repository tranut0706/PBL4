package org.example;

import org.example.core.model.WorkerInfo;
import org.example.core.scheduler.strategy.DynamicScoreStrategy;

import java.util.List;

public class DynamicTaskLoadTestMain {

    public static void main(String[] args) {

        // Worker 1
        WorkerInfo worker1 =
                new WorkerInfo(
                        "worker-1",
                        null,
                        1
                );

        // Worker 2
        WorkerInfo worker2 =
                new WorkerInfo(
                        "worker-2",
                        null,
                        1
                );

        // ==========================================
        // CPU và RAM giống nhau
        // ==========================================

        worker1.updateMetrics(
                20.0,
                50.0,
                8
        );

        worker2.updateMetrics(
                20.0,
                50.0,
                8
        );

        // ==========================================
        // Tạo sự khác biệt về số task
        // ==========================================

        worker1.incrementActiveTasks();

        worker1.incrementActiveTasks();

        worker1.incrementActiveTasks();

        // Worker 1 có 3 task
        // Worker 2 có 0 task

        // ==========================================
        // In thông tin
        // ==========================================

        System.out.println(
                "======================================"
        );

        System.out.println(
                "[TEST] Dynamic Score - Active Tasks"
        );

        System.out.println(
                "======================================"
        );

        System.out.println(
                "Worker 1:"
        );

        System.out.println(
                "CPU = "
                        + worker1.getCpuUsage()
                        + "%"
        );

        System.out.println(
                "RAM = "
                        + worker1.getMemoryUsage()
                        + "%"
        );

        System.out.println(
                "Active Tasks = "
                        + worker1.getActiveTasks()
        );

        System.out.println(
                "Score = "
                        + String.format(
                        "%.2f",
                        worker1.calculateScore()
                )
        );

        System.out.println(
                "--------------------------------------"
        );

        System.out.println(
                "Worker 2:"
        );

        System.out.println(
                "CPU = "
                        + worker2.getCpuUsage()
                        + "%"
        );

        System.out.println(
                "RAM = "
                        + worker2.getMemoryUsage()
                        + "%"
        );

        System.out.println(
                "Active Tasks = "
                        + worker2.getActiveTasks()
        );

        System.out.println(
                "Score = "
                        + String.format(
                        "%.2f",
                        worker2.calculateScore()
                )
        );

        System.out.println(
                "--------------------------------------"
        );

        // ==========================================
        // Dynamic Score Strategy
        // ==========================================

        DynamicScoreStrategy strategy =
                new DynamicScoreStrategy();

        List<WorkerInfo> workers =
                List.of(
                        worker1,
                        worker2
                );

        WorkerInfo selected =
                strategy.selectWorker(workers);

        System.out.println(
                "Selected Worker = "
                        + selected.getWorkerId()
        );
    }
}