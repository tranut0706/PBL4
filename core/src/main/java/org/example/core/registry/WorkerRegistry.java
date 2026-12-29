package org.example.core.registry;

import org.example.core.model.WorkerInfo;
import org.example.network.connection.WorkerConnection;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class WorkerRegistry {

    private final Map<String, WorkerInfo> workers;
    private final long workerTimeoutMillis;

    public WorkerRegistry() {
        this(WorkerInfo.DEFAULT_HEALTH_TIMEOUT_MS);
    }

    public WorkerRegistry(long workerTimeoutMillis) {
        this.workers = new ConcurrentHashMap<>();
        this.workerTimeoutMillis = workerTimeoutMillis > 0
                ? workerTimeoutMillis
                : WorkerInfo.DEFAULT_HEALTH_TIMEOUT_MS;
    }

    public void register(
            String workerId,
            WorkerConnection connection,
            int weight
    ) {
        WorkerInfo worker =
                new WorkerInfo(
                        workerId,
                        connection,
                        weight
                );
        worker.setHealthTimeoutMillis(workerTimeoutMillis);

        workers.put(
                workerId,
                worker
        );

        System.out.println(
                "[REGISTRY] Worker registered: "
                        + workerId
                        + " weight="
                        + weight
        );
    }

    public void remove(
            String workerId
    ) {
        workers.remove(workerId);

        System.out.println(
                "[REGISTRY] Worker removed: "
                        + workerId
        );
    }

    public WorkerInfo getWorker(String workerId) {
        return workers.get(workerId);
    }

    public boolean contains(String workerId) {
        return workers.containsKey(workerId);
    }

    public Map<String, WorkerInfo> getWorkers() {
        return workers;
    }
}