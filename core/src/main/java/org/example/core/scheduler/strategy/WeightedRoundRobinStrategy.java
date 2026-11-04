package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.HashMap;

public class WeightedRoundRobinStrategy
        implements WorkerSelectionStrategy {

    private final Map<String, Integer> currentWeights = new HashMap<>();

    @Override
    public synchronized WorkerInfo selectWorker(
            List<WorkerInfo> workers
    ) {

        List<WorkerInfo> availableWorkers = workers.stream()
                .filter(WorkerInfo::isSelectable)
                .filter(worker -> worker.getWeight() > 0)
                .sorted(Comparator.comparing(WorkerInfo::getWorkerId))
                .toList();

        if (availableWorkers.isEmpty()) {
            return null;
        }

        currentWeights.keySet().retainAll(
                availableWorkers.stream()
                        .map(WorkerInfo::getWorkerId)
                        .toList()
        );

        WorkerInfo selected = null;
        int totalWeight = 0;
        for (WorkerInfo worker : availableWorkers) {
            int current = currentWeights.merge(
                    worker.getWorkerId(),
                    worker.getWeight(),
                    Integer::sum
            );
            totalWeight += worker.getWeight();
            if (selected == null
                    || current > currentWeights.get(selected.getWorkerId())
                    || (current == currentWeights.get(selected.getWorkerId())
                    && worker.getWorkerId().compareTo(selected.getWorkerId()) < 0)) {
                selected = worker;
            }
        }

        currentWeights.merge(
                selected.getWorkerId(),
                -totalWeight,
                Integer::sum
        );
        return selected;
    }
}