package org.example.core.scheduler;

import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.core.model.Task;
import org.example.core.model.TaskAttempt;
import org.example.core.model.TaskStatus;
import org.example.core.model.WorkerInfo;
import org.example.core.queue.TaskQueue;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.registry.WorkerRegistry;
import org.example.core.scheduler.strategy.WorkerSelectionStrategy;
import org.example.backend.service.StrategyManager;
import org.example.backend.service.WebSocketNotificationService;
import org.example.backend.service.SystemLogService;
import org.example.network.connection.WorkerConnection;
import org.example.network.protocol.Message;
import org.example.network.protocol.MessageType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.ArrayList;

public class SchedulerTaskDispatcher {

    private static final Logger log = LoggerFactory.getLogger(SchedulerTaskDispatcher.class);

    private final TaskQueue taskQueue;
    private final WorkerRegistry workerRegistry;
    private final StrategyManager strategyManager;
    private final WebSocketNotificationService webSocketNotificationService;
    private final SystemLogService systemLogService;
    private final TaskAssignmentRegistry assignmentRegistry;
    private final TaskAttemptRegistry attemptRegistry;
    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskRepository taskRepository;
    private final WorkerRepository workerRepository;

    public SchedulerTaskDispatcher(
            StrategyManager strategyManager,
            WebSocketNotificationService webSocketNotificationService,
            SystemLogService systemLogService,
            TaskQueue taskQueue,
            WorkerRegistry workerRegistry,
            TaskAssignmentRegistry assignmentRegistry,
            TaskAttemptRegistry attemptRegistry,
            TaskRepository taskRepository,
            WorkerRepository workerRepository,
            TaskAttemptRepository taskAttemptRepository
    ) {
        this.strategyManager = strategyManager;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
        this.taskQueue = taskQueue;
        this.workerRegistry = workerRegistry;
        this.assignmentRegistry = assignmentRegistry;
        this.attemptRegistry = attemptRegistry;
        this.taskRepository = taskRepository;
        this.workerRepository = workerRepository;
        this.taskAttemptRepository = taskAttemptRepository;
    }

    public void start() {

        Thread dispatcherThread =
                new Thread(
                        () -> {

                            while (true) {

                                try {

                                    if (workerRegistry.getWorkers().isEmpty()) {

                                        Thread.sleep(500);

                                        continue;
                                    }

                                    Task task =
                                            taskQueue.take();

                                    var dbTaskOpt = taskRepository.findByTaskId(task.getId());
                                    if (dbTaskOpt.isPresent()) {
                                        String dbStatus = dbTaskOpt.get().getStatus();
                                        if ("CANCELLED".equals(dbStatus) || "FAILED".equals(dbStatus) || "COMPLETED".equals(dbStatus)) {
                                            log.info("[DISPATCHER] Skipping task {} because DB status is {}", task.getId(), dbStatus);
                                            continue;
                                        }
                                    }

                                    if (assignmentRegistry.contains(task.getId())) {
                                        var existingAssignment =
                                                assignmentRegistry.getAssignment(task.getId());

                                        if (task.getStatus() == org.example.core.model.TaskStatus.PENDING
                                                || task.getStatus() == org.example.core.model.TaskStatus.RETRYING) {
                                            WorkerInfo previousWorker =
                                                    workerRegistry.getWorker(existingAssignment.getWorkerId());
                                            if (previousWorker != null) {
                                                previousWorker.decrementActiveTasks();
                                            }
                                            assignmentRegistry.remove(task.getId());
                                            log.info("[DISPATCHER] Cleared stale assignment to re-dispatch task: {}", task.getId());
                                        } else {
                                            log.info("[DISPATCHER] Skipping already assigned task: {}", task.getId());
                                            continue;
                                        }
                                    }

                                    WorkerInfo worker =
                                            strategyManager.getStrategy().selectWorker(
                                                    new ArrayList<>(
                                                            workerRegistry
                                                                    .getWorkers()
                                                                    .values()
                                                    )
                                            );

                                    if (worker == null) {
                                        log.warn("[DISPATCHER] No worker available for task: {}", task.getId());
                                        taskQueue.submit(task);
                                        Thread.sleep(500);
                                        continue;
                                    }

                                    if (!workerRegistry.contains(worker.getWorkerId())) {
                                        log.warn("[DISPATCHER] Worker {} no longer exists in registry", worker.getWorkerId());
                                        taskQueue.submit(task);
                                        continue;
                                    }

                                    WorkerConnection connection = worker.getConnection();

                                    var optTask = taskRepository.findByTaskId(task.getId());
                                    if (optTask.isEmpty()) {
                                        System.out.println("[DISPATCHER] Task not found in DB: " + task.getId());
                                        worker.decrementActiveTasks();
                                        assignmentRegistry.remove(task.getId());
                                        continue;
                                    }

                                    var optWorker = workerRepository.findByWorkerId(worker.getWorkerId());
                                    if (optWorker.isEmpty()) {
                                        System.out.println("[DISPATCHER] Worker not found in DB: " + worker.getWorkerId());
                                        worker.decrementActiveTasks();
                                        assignmentRegistry.remove(task.getId());
                                        taskQueue.submit(task);
                                        Thread.sleep(500);
                                        continue;
                                    }

                                    org.example.backend.entity.Task dbTask = optTask.get();
                                    org.example.backend.entity.Worker dbWorker = optWorker.get();

                                    if (Boolean.FALSE.equals(dbWorker.getApproved())) {
                                        log.warn("[DISPATCHER] Worker {} is not approved, skipping task dispatch", worker.getWorkerId());
                                        worker.decrementActiveTasks();
                                        assignmentRegistry.remove(task.getId());
                                        taskQueue.submit(task);
                                        Thread.sleep(500);
                                        continue;
                                    }
                                    int attemptNumber =
                                            taskAttemptRepository
                                                    .findTopByTaskOrderByAttemptNumberDesc(dbTask)
                                                    .map(attempt -> attempt.getAttemptNumber() + 1)
                                                    .orElse(1);

                                    org.example.backend.entity.TaskAttempt dbAttempt =
                                            new org.example.backend.entity.TaskAttempt();

                                    dbAttempt.setTask(dbTask);
                                    dbAttempt.setWorker(dbWorker);
                                    dbAttempt.setAttemptNumber(attemptNumber);
                                    dbAttempt.setStatus("ASSIGNED");

                                    taskAttemptRepository.save(dbAttempt);

                                    dbTask.setStatus("ASSIGNED");
                                    taskRepository.save(dbTask);

                                    attemptRegistry.addAttempt(
                                            task.getId(),
                                            new TaskAttempt(
                                                    attemptNumber,
                                                    worker.getWorkerId(),
                                                    TaskStatus.ASSIGNED
                                            )
                                    );

                                    System.out.println(
                                            "[DB] TaskAttempt saved: "
                                                    + task.getId()
                                                    + " attempt="
                                                    + attemptNumber
                                                    + " worker="
                                                    + worker.getWorkerId()
                                                    + " status=ASSIGNED"
                                    );

                                    assignmentRegistry.assign(
                                            task,
                                            worker.getWorkerId()
                                    );
                                    worker.incrementActiveTasks();

                                    Message message =
                                            new Message(
                                                    MessageType.TASK,
                                                    task.getId(),
                                                    task.getType(),
                                                    task.getPayload(),
                                                    String.valueOf(task.getTimeoutSeconds())
                                            );

                                    try {

                                        connection.send(message);

                                        System.out.println(
                                                "[DISPATCHER] Dispatched task "
                                                        + task.getId()
                                                        + " -> "
                                                        + worker.getWorkerId()
                                        );
                                        webSocketNotificationService.notifyTaskUpdate();
                                        webSocketNotificationService.notifyDashboardUpdate();

                                    } catch (Exception e) {

                                        String workerId =
                                                worker.getWorkerId();

                                        System.out.println(
                                                "[DISPATCHER] Failed to send task "
                                                        + task.getId()
                                                        + " to "
                                                        + workerId
                                        );

                                        System.out.println(
                                                "[DISPATCHER] Error: "
                                                        + e.getMessage()
                                        );
                                        systemLogService.log("ERROR", "Scheduler", "Failed to send task " + task.getId() + " to " + workerId + ": " + e.getMessage(), "TASK_FAILED");
                                        webSocketNotificationService.notifyTaskUpdate();

                                        workerRegistry.remove(workerId);
                                        worker.decrementActiveTasks();

                                        assignmentRegistry.remove(
                                                task.getId()
                                        );

                                        task.setStatus(
                                                TaskStatus.RETRYING
                                        );

                                        taskQueue.submit(task);
                                        attemptRegistry.updateLatestAttemptStatus(
                                                task.getId(),
                                                TaskStatus.FAILED
                                        );
                                        dbAttempt.setStatus("FAILED");
                                        taskAttemptRepository.save(dbAttempt);
                                    }

                                } catch (
                                        InterruptedException e
                                ) {

                                    Thread.currentThread()
                                            .interrupt();

                                    break;
                                } catch (Exception e) {
                                    System.out.println("[DISPATCHER] Unhandled loop exception: " + e.getMessage());
                                    try {
                                        Thread.sleep(1000);
                                    } catch (InterruptedException ie) {
                                        Thread.currentThread().interrupt();
                                        break;
                                    }
                                }
                            }

                        },
                        "scheduler-task-dispatcher"
                );

        dispatcherThread.start();
    }
}