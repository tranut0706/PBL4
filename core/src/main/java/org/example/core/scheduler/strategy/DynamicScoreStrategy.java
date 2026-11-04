package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;
import java.util.List;

public class DynamicScoreStrategy
        implements WorkerSelectionStrategy {

    @Override
    public WorkerInfo selectWorker(
            List<WorkerInfo> workers
    ) {

        return workers.stream()
                .filter(worker ->
                        worker.isSelectable()
                )
                .max(
                        (worker1, worker2) ->
                                Double.compare(worker1.calculateScore(), worker2.calculateScore()) != 0
                                        ? Double.compare(worker1.calculateScore(), worker2.calculateScore())
                                        : worker2.getWorkerId().compareTo(worker1.getWorkerId())
                )

                .orElse(null);
    }
}