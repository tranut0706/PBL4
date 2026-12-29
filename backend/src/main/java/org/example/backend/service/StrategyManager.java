package org.example.backend.service;

import org.example.core.scheduler.strategy.WorkerSelectionStrategy;
import org.example.core.scheduler.strategy.DynamicScoreStrategy;
import org.example.core.scheduler.strategy.LeastConnectionStrategy;
import org.example.core.scheduler.strategy.NetworkRoundRobinStrategy;
import org.example.core.scheduler.strategy.WeightedRoundRobinStrategy;
import org.springframework.stereotype.Service;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class StrategyManager {
    private final AtomicReference<WorkerSelectionStrategy> strategy = new AtomicReference<>(new DynamicScoreStrategy());
    private final AtomicReference<String> strategyName = new AtomicReference<>("Dynamic Score");

    public WorkerSelectionStrategy getStrategy() {
        return strategy.get();
    }

    public String getStrategyName() {
        return strategyName.get();
    }

    public void setStrategy(String name) {
        if ("Round Robin".equals(name) || "Network Round Robin".equals(name)) {
            strategy.set(new NetworkRoundRobinStrategy());
            name = "Round Robin";
        } else if ("Least Connection".equals(name)) {
            strategy.set(new LeastConnectionStrategy());
        } else if ("Weighted Round Robin".equals(name)) {
            strategy.set(new WeightedRoundRobinStrategy());
        } else {
            strategy.set(new DynamicScoreStrategy());
            name = "Dynamic Score";
        }
        strategyName.set(name);
    }
}
