package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;
import java.util.Comparator;
import java.util.List;

public class LeastConnectionStrategy
        implements WorkerSelectionStrategy {

    @Override
    public WorkerInfo selectWorker(
            List<WorkerInfo> workers
    ) {

        System.out.println("[LEAST-CONNECTION] Worker loads:");

        for (WorkerInfo worker : workers) {

            System.out.println(
                    "    "
                            + worker.getWorkerId()
                            + " -> "
                            + worker.getActiveTasks()
                            + " active tasks"
            );
        }

        WorkerInfo selected =
                workers.stream()
                        .filter(WorkerInfo::isSelectable)
                        .min(
                                Comparator.comparingInt(WorkerInfo::getActiveTasks)
                                        .thenComparing(WorkerInfo::getWorkerId)
                        )
                        .orElse(null);

        if (selected != null) {

            System.out.println(
                    "[LEAST-CONNECTION] Selected: "
                            + selected.getWorkerId()
                            + " ("
                            + selected.getActiveTasks()
                            + " active tasks)"
            );
        }

        return selected;
    }
}