package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public class DynamicScoreStrategy
        implements WorkerSelectionStrategy {

    private final Map<String, AtomicLong> totalDispatched = new ConcurrentHashMap<>();

    @Override
    public WorkerInfo selectWorker(
            List<WorkerInfo> workers
    ) {
        List<WorkerInfo> selectable = workers.stream()
                .filter(WorkerInfo::isSelectable)
                .toList();

        if (selectable.isEmpty()) return null;

        for (WorkerInfo w : selectable) {
            totalDispatched.putIfAbsent(w.getWorkerId(), new AtomicLong(0));
        }

        WorkerInfo best = null;
        double bestScore = Double.NEGATIVE_INFINITY;

        for (WorkerInfo w : selectable) {
            long dispatched = totalDispatched.get(w.getWorkerId()).get();

            long minDispatched = selectable.stream()
                    .mapToLong(x -> totalDispatched.getOrDefault(x.getWorkerId(), new AtomicLong(0)).get())
                    .min().orElse(0);
            double fairnessPenalty = (dispatched - minDispatched) * 2.0;
            double score = w.calculateScore() - fairnessPenalty;

            if (best == null || score > bestScore ||
                    (score == bestScore && w.getWorkerId().compareTo(best.getWorkerId()) < 0)) {
                best = w;
                bestScore = score;
            }
        }

        if (best != null) {
            totalDispatched.get(best.getWorkerId()).incrementAndGet();
        }

        return best;
    }
}