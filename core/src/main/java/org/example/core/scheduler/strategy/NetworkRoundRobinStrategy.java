package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;
import org.example.core.model.WorkerStatus;

import java.util.List;
import java.util.Comparator;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

public class NetworkRoundRobinStrategy
        implements WorkerSelectionStrategy {

    private final AtomicInteger index =
            new AtomicInteger(0);

    @Override
    public WorkerInfo selectWorker(
            List<WorkerInfo> workers
    ) {

        List<WorkerInfo> availableWorkers =
                workers.stream()
                        .filter(WorkerInfo::isSelectable)
                        .sorted(Comparator.comparing(WorkerInfo::getWorkerId))
                        .collect(Collectors.toList());

        if (availableWorkers.isEmpty()) {
            return null;
        }

        int currentIndex = Math.floorMod(
                index.getAndIncrement(),
                availableWorkers.size()
        );

        return availableWorkers.get(
                currentIndex
        );
    }
}