package org.example;

import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.backend.repository.WorkerProcessLogRepository;
import org.example.backend.service.JobStatusService;
import org.example.core.health.WorkerHealthChecker;
import org.example.core.recovery.RecoveryManager;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.registry.WorkerRegistry;
import org.example.core.retry.RetryService;
import org.example.core.scheduler.SchedulerTaskDispatcher;
import org.example.core.queue.TaskQueue;
import org.example.network.server.SchedulerServer;
import org.example.backend.service.StrategyManager;
import org.example.backend.service.WebSocketNotificationService;
import org.example.backend.service.SystemLogService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.beans.factory.annotation.Value;
import org.example.backend.service.TaskService;

import java.io.IOException;

@SpringBootApplication
@EnableScheduling
public class BackendApplication implements CommandLineRunner {

    private final WorkerRepository workerRepository;
    private final WorkerProcessLogRepository workerProcessLogRepository;
    private final TaskRepository taskRepository;
    private final TaskQueue taskQueue;
    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskResultRepository taskResultRepository;
    private final JobStatusService jobStatusService;
    private final StrategyManager strategyManager;
    private final WebSocketNotificationService webSocketNotificationService;
    private final SystemLogService systemLogService;
    private final TaskService taskService;
    private final WorkerRegistry workerRegistry;
    private final TaskAssignmentRegistry assignmentRegistry;
    private final TaskAttemptRegistry attemptRegistry;

    @Value("${scheduler.port:9000}")
    private int schedulerPort;

    @Value("${scheduler.worker-timeout-ms:5000}")
    private long workerTimeoutMillis;

    public BackendApplication(
            WorkerRepository workerRepository,
            TaskRepository taskRepository,
            TaskQueue taskQueue,
            TaskAttemptRepository taskAttemptRepository,
            TaskResultRepository taskResultRepository,
            JobStatusService jobStatusService,
            StrategyManager strategyManager,
            WebSocketNotificationService webSocketNotificationService,
            SystemLogService systemLogService,
            TaskService taskService,
            WorkerRegistry workerRegistry,
            TaskAssignmentRegistry assignmentRegistry,
            TaskAttemptRegistry attemptRegistry,
            WorkerProcessLogRepository workerProcessLogRepository
    ) {
        this.workerRepository = workerRepository;
        this.workerProcessLogRepository = workerProcessLogRepository;
        this.taskRepository = taskRepository;
        this.taskQueue = taskQueue;
        this.taskAttemptRepository = taskAttemptRepository;
        this.taskResultRepository = taskResultRepository;
        this.jobStatusService = jobStatusService;
        this.strategyManager = strategyManager;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
        this.taskService = taskService;
        this.workerRegistry = workerRegistry;
        this.assignmentRegistry = assignmentRegistry;
        this.attemptRegistry = attemptRegistry;
    }

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }

    @Override
    public void run(String... args) {

        System.out.println("=================================");
        System.out.println("[BACKEND] Starting PBL4 System");
        System.out.println("=================================");
        systemLogService.log("INFO", "System", "PBL4 System started", "SYSTEM_STARTED");

        workerRepository.findAll().forEach(worker -> {
            if (!"OFFLINE".equals(worker.getStatus())) {
                worker.setStatus("OFFLINE");
                workerRepository.save(worker);
                System.out.println("[DB] Reset worker " + worker.getWorkerId() + " status to OFFLINE");
            }
        });

        java.util.List<org.example.backend.entity.Task> orphanedTasks = new java.util.ArrayList<>();
        orphanedTasks.addAll(taskRepository.findByStatus("ASSIGNED"));
        orphanedTasks.addAll(taskRepository.findByStatus("RUNNING"));

        for (org.example.backend.entity.Task task : orphanedTasks) {
            task.setStatus("PENDING");
            taskRepository.save(task);

            taskAttemptRepository.findTopByTaskOrderByAttemptNumberDesc(task).ifPresent(attempt -> {
                if ("ASSIGNED".equals(attempt.getStatus()) || "RUNNING".equals(attempt.getStatus())) {
                    attempt.setStatus("FAILED");
                    attempt.setCompletedAt(java.time.LocalDateTime.now());
                    attempt.setErrorMessage("Server crashed. Recovered by RecoveryManager.");
                    taskAttemptRepository.save(attempt);
                    System.out.println("[DB] Closed stale TaskAttempt for task " + task.getTaskId() + " as FAILED.");
                }
            });

            org.example.core.model.Task coreTask = org.example.backend.mapper.TaskMapper.toCoreTask(task);
            taskQueue.submit(coreTask);

            System.out.println("[DB] Reset task " + task.getTaskId() + " status to PENDING and re-queued");
            systemLogService.log("WARN", "Recovery", "Reset task " + task.getTaskId() + " to PENDING and re-queued after server crash", "RECOVERY_STARTED");
        }

        for (org.example.backend.entity.Task task : taskRepository.findAll()) {
            if ("COMPLETED".equals(task.getStatus()) || "FAILED".equals(task.getStatus())) {
                taskAttemptRepository.findByTask(task).stream()
                        .filter(attempt ->
                                "ASSIGNED".equals(attempt.getStatus())
                                        || "RUNNING".equals(attempt.getStatus()))
                        .forEach(attempt -> {
                            attempt.setStatus("FAILED");
                            attempt.setCompletedAt(java.time.LocalDateTime.now());
                            attempt.setErrorMessage(
                                    "Attempt superseded by a later execution attempt."
                            );
                            taskAttemptRepository.save(attempt);
                        });
            }
        }

        for (org.example.backend.entity.Task pendingTask : taskRepository.findByStatus("PENDING")) {
            if (!taskQueue.containsTask(pendingTask.getTaskId())) {
                org.example.core.model.Task coreTask = org.example.backend.mapper.TaskMapper.toCoreTask(pendingTask);
                taskQueue.submit(coreTask);
                System.out.println("[DB] Re-queued PENDING task: " + pendingTask.getTaskId());
            }
        }

        SchedulerTaskDispatcher dispatcher =
                new SchedulerTaskDispatcher(
                        strategyManager,
                        webSocketNotificationService,
                        systemLogService,
                        taskQueue,
                        workerRegistry,
                        assignmentRegistry,
                        attemptRegistry,
                        taskRepository,
                        workerRepository,
                        taskAttemptRepository
                );

        dispatcher.start();

        RetryService retryService =
                new RetryService(taskQueue);

        RecoveryManager recoveryManager =
                new RecoveryManager(
                        assignmentRegistry,
                        retryService,
                        attemptRegistry
                );

        recoveryManager.setListener((task, willRetry) -> {
            taskRepository.findByTaskId(task.getId()).ifPresent(dbTask -> {
                dbTask.setStatus(willRetry ? "RETRYING" : "FAILED");
                dbTask.setRetryCount(task.getRetryCount());
                taskRepository.save(dbTask);
                System.out.println("[DB] Task " + task.getId() + " status -> " + dbTask.getStatus() + ", retryCount -> " + dbTask.getRetryCount());
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
                if (!willRetry) {
                    jobStatusService.updateJobStatusByTaskId(task.getId());
                }
            });
            taskAttemptRepository.findTopByTaskOrderByAttemptNumberDesc(
                    taskRepository.findByTaskId(task.getId()).orElse(null)
            ).ifPresent(attempt -> {
                attempt.setStatus("FAILED");
                if (attempt.getCompletedAt() == null) {
                    attempt.setCompletedAt(java.time.LocalDateTime.now());
                }
                attempt.setErrorMessage("Worker died or disconnected. Recovered by RecoveryManager.");
                taskAttemptRepository.save(attempt);
            });
        });

        WorkerHealthChecker healthChecker =
                new WorkerHealthChecker(
                        workerRegistry,
                        workerTimeoutMillis,
                        recoveryManager,
                        webSocketNotificationService,
                        systemLogService,
                        workerRepository
                );

        healthChecker.start();

        SchedulerServer server =
                new SchedulerServer(
                        schedulerPort,
                        workerRegistry,
                        assignmentRegistry,
                        recoveryManager,
                        attemptRegistry,
                        workerRepository,
                        taskRepository,
                        taskAttemptRepository,
                        taskResultRepository,
                        jobStatusService,
                        retryService,
                        webSocketNotificationService,
                        systemLogService,
                        workerProcessLogRepository,
                        taskQueue
                );

        taskService.setSchedulerServer(server);

        Thread serverThread =
                new Thread(
                        () -> {
                            try {
                                server.start();
                            } catch (IOException e) {
                                System.out.println(
                                        "[BACKEND] Failed to start Scheduler Server: "
                                                + e.getMessage()
                                );
                            }
                        },
                        "scheduler-server"
                );

        serverThread.start();

        System.out.println("[BACKEND] Scheduler started on port " + schedulerPort);
        System.out.println("[BACKEND] REST API will run on port 8080");
    }
}
