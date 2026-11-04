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
                                            log.info("[DISPATCHER] Bỏ qua task {} vì trạng thái DB hiện tại là {}", task.getId(), dbStatus);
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
                                            log.info("[DISPATCHER] Đã dọn assignment cũ để giao lại task: {}", task.getId());
                                        } else {
                                            log.info("[DISPATCHER] Bỏ qua task đã được gán: {}", task.getId());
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
                                        log.warn("[DISPATCHER] không tìm thấy worker cho task: {}", task.getId());
                                        taskQueue.submit(task);
                                        Thread.sleep(500);
                                        continue;
                                    }

                                    if (!workerRegistry.contains(worker.getWorkerId())) {

                                        System.out.println(
                                                "[DISPATCHER] Worker "
                                                        + worker.getWorkerId()
                                                        + " không còn tồn tại trong registry"
                                        );

                                        taskQueue.submit(task);

                                        continue;
                                    }

                                    WorkerConnection connection =
                                            worker.getConnection();

                                    assignmentRegistry.assign(
                                            task,
                                            worker.getWorkerId()
                                    );
                                    worker.incrementActiveTasks();

                                    task.setStatus(TaskStatus.ASSIGNED);

                                    int attemptNumber =
                                            attemptRegistry.getAttemptCount(task.getId()) + 1;

                                    TaskAttempt attempt =
                                            new TaskAttempt(
                                                    attemptNumber,
                                                    worker.getWorkerId(),
                                                    TaskStatus.ASSIGNED
                                            );

                                    attemptRegistry.addAttempt(
                                            task.getId(),
                                            attempt
                                    );

                                    var optTask = taskRepository.findByTaskId(task.getId());
                                    if (optTask.isEmpty()) {
                                        System.out.println("[DISPATCHER] Không tìm thấy task trong DB: " + task.getId());
                                        worker.decrementActiveTasks();
                                        assignmentRegistry.remove(task.getId());
                                        continue;
                                    }

                                    var optWorker = workerRepository.findByWorkerId(worker.getWorkerId());
                                    if (optWorker.isEmpty()) {
                                        System.out.println("[DISPATCHER] Chưa tìm thấy worker trong DB: " + worker.getWorkerId());
                                        worker.decrementActiveTasks();
                                        assignmentRegistry.remove(task.getId());
                                        taskQueue.submit(task);
                                        Thread.sleep(500);
                                        continue;
                                    }

                                    org.example.backend.entity.Task dbTask = optTask.get();
                                    org.example.backend.entity.Worker dbWorker = optWorker.get();

                                    org.example.backend.entity.TaskAttempt dbAttempt =
                                            new org.example.backend.entity.TaskAttempt();

                                    dbAttempt.setTask(dbTask);
                                    dbAttempt.setWorker(dbWorker);
                                    dbAttempt.setAttemptNumber(attemptNumber);
                                    dbAttempt.setStatus("ASSIGNED");

                                    taskAttemptRepository.save(dbAttempt);

                                    dbTask.setStatus("ASSIGNED");
                                    taskRepository.save(dbTask);

                                    System.out.println(
                                            "[DB] TaskAttempt đã được lưu: "
                                                    + task.getId()
                                                    + " attempt="
                                                    + attemptNumber
                                                    + " worker="
                                                    + worker.getWorkerId()
                                                    + " status=ASSIGNED"
                                    );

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
                                                "[DISPATCHER] Gửi task "
                                                        + task.getId()
                                                        + " -> "
                                                        + worker.getWorkerId()
                                        );
                                        webSocketNotificationService.notifyTaskUpdate();
                                        webSocketNotificationService.notifyDashboardUpdate();
                                        systemLogService.log("INFO", "Scheduler", "Task " + task.getId() + " đã được gửi đến worker: " + worker.getWorkerId(), "TASK_ASSIGNED");

                                    } catch (Exception e) {

                                        String workerId =
                                                worker.getWorkerId();

                                        System.out.println(
                                                "[DISPATCHER] Không thể gửi task "
                                                        + task.getId()
                                                        + " to "
                                                        + workerId
                                        );

                                        System.out.println(
                                                "[DISPATCHER] Lỗi: "
                                                        + e.getMessage()
                                        );
                                        systemLogService.log("ERROR", "Scheduler", "Không thể gửi task " + task.getId() + " to " + workerId + ": " + e.getMessage(), "TASK_FAILED");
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
                                    System.out.println("[DISPATCHER] Ngoại lệ ngoài vòng lặp: " + e.getMessage());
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