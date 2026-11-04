package org.example.core.health;

import org.example.core.model.*;
import org.example.core.recovery.RecoveryManager;
import org.example.core.registry.WorkerRegistry;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class WorkerHealthChecker {
    private final WorkerRegistry workerRegistry;
    private final RecoveryManager recoveryManager;
    private final long timeoutMillis;
    private final ScheduledExecutorService scheduler;
    private final org.example.backend.service.WebSocketNotificationService webSocketNotificationService;
    private final org.example.backend.service.SystemLogService systemLogService;
    private final org.example.backend.repository.WorkerRepository workerRepository;

    public WorkerHealthChecker(
            WorkerRegistry workerRegistry,
            long timeoutMillis,
            RecoveryManager recoveryManager,
            org.example.backend.service.WebSocketNotificationService webSocketNotificationService,
            org.example.backend.service.SystemLogService systemLogService,
            org.example.backend.repository.WorkerRepository workerRepository
    ) {
        this.workerRegistry = workerRegistry;
        this.timeoutMillis = timeoutMillis;
        this.recoveryManager = recoveryManager;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
        this.workerRepository = workerRepository;
        this.scheduler = Executors.newSingleThreadScheduledExecutor();
    }

    public void start() {

        scheduler.scheduleAtFixedRate(

                this::checkWorkers,

                1,

                1,

                TimeUnit.SECONDS
        );
    }


    private void checkWorkers() {

        for (WorkerInfo worker : workerRegistry.getWorkers().values()) {

            if (
                    !worker.isHealthy(
                            timeoutMillis
                    )
            ) {

                markOffline(worker);
            }
        }
    }


    private void markOffline(
            WorkerInfo worker
    ) {

        if (
                worker.getStatus()
                        == WorkerStatus.OFFLINE
        ) {
            return;
        }

        worker.setStatus(
                WorkerStatus.OFFLINE
        );

        System.out.println(
                "======================================"
        );

        System.out.println(
                "[HEALTH] Worker offline: "
                        + worker.getWorkerId()
        );

        System.out.println(
                "======================================"
        );

        recoveryManager.recoverWorker(
                worker.getWorkerId()
        );

        workerRepository.findByWorkerId(worker.getWorkerId()).ifPresent(w -> {
            w.setStatus("OFFLINE");
            workerRepository.save(w);
        });

        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("ERROR", "System", "Worker " + worker.getWorkerId() + " disconnected (timeout)", "WORKER_DISCONNECTED");
    }


    public void stop() {

        scheduler.shutdownNow();
    }
}
