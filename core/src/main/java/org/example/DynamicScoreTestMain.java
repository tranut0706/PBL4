package org.example;

import org.example.core.model.WorkerInfo;
import org.example.core.scheduler.strategy.DynamicScoreStrategy;

import java.util.List;

public class DynamicScoreTestMain {

    public static void main(String[] args) {

        WorkerInfo worker1 =
                new WorkerInfo(
                        "worker-1",
                        null,
                        1
                );

        WorkerInfo worker2 =
                new WorkerInfo(
                        "worker-2",
                        null,
                        1
                );

        // Worker 1: tải cao
        worker1.updateMetrics(
                80.0,
                85.0,
                8
        );

        // Worker 2: tải thấp
        worker2.updateMetrics(
                20.0,
                50.0,
                8
        );

        DynamicScoreStrategy strategy =
                new DynamicScoreStrategy();

        List<WorkerInfo> workers =
                List.of(
                        worker1,
                        worker2
                );

        System.out.println(
                "Worker 1 Score = "
                        + String.format(
                        "%.2f",
                        worker1.calculateScore()
                )
        );

        System.out.println(
                "Worker 2 Score = "
                        + String.format(
                        "%.2f",
                        worker2.calculateScore()
                )
        );

        WorkerInfo selected =
                strategy.selectWorker(workers);

        System.out.println(
                "Selected Worker = "
                        + selected.getWorkerId()
        );
    }
}