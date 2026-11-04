package org.example.core.scheduler.strategy;

import org.example.core.model.WorkerInfo;

import java.util.List;

public interface WorkerSelectionStrategy {
    WorkerInfo selectWorker(
            List<WorkerInfo> workers
    );
}
