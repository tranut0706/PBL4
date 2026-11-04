package org.example.network.server;

import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.backend.service.JobStatusService;
import org.example.core.model.Task;
import org.example.core.model.TaskStatus;
import org.example.core.model.WorkerInfo;
import org.example.core.recovery.RecoveryManager;
import org.example.core.registry.TaskAssignment;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.registry.WorkerRegistry;
import org.example.core.retry.RetryService;
import org.example.core.queue.TaskQueue;
import org.example.network.connection.WorkerConnection;
import org.example.network.protocol.Message;
import org.example.network.protocol.MessageType;
import org.example.backend.service.WebSocketNotificationService;
import org.example.backend.service.SystemLogService;
import java.util.concurrent.ConcurrentHashMap;

import java.io.IOException;
import java.net.ServerSocket;
import java.net.Socket;

public class SchedulerServer {

    private final int port;
    private final WorkerRegistry workerRegistry;
    private final TaskAssignmentRegistry assignmentRegistry;
    private final RecoveryManager recoveryManager;
    private final TaskAttemptRegistry attemptRegistry;
    private final RetryService retryService;
    private final WorkerRepository workerRepository;
    private final TaskRepository taskRepository;
    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskResultRepository taskResultRepository;
    private final JobStatusService jobStatusService;
    private final WebSocketNotificationService webSocketNotificationService;
    private final SystemLogService systemLogService;
        private final TaskQueue taskQueue;
    private final ConcurrentHashMap<String, Integer> heartbeatCounters = new ConcurrentHashMap<>();


    private ServerSocket serverSocket;

    public SchedulerServer(
            int port,
            WorkerRegistry workerRegistry,
            TaskAssignmentRegistry assignmentRegistry,
            RecoveryManager recoveryManager,
            TaskAttemptRegistry attemptRegistry,
            WorkerRepository workerRepository,
            TaskRepository taskRepository,
            TaskAttemptRepository taskAttemptRepository,
            TaskResultRepository taskResultRepository,
            JobStatusService jobStatusService,
            RetryService retryService,
            WebSocketNotificationService webSocketNotificationService,
            SystemLogService systemLogService,
            TaskQueue taskQueue
    ) {
        this.port = port;
        this.workerRegistry = workerRegistry;
        this.assignmentRegistry = assignmentRegistry;
        this.recoveryManager = recoveryManager;
        this.attemptRegistry = attemptRegistry;
        this.workerRepository = workerRepository;
        this.taskRepository = taskRepository;
        this.taskAttemptRepository = taskAttemptRepository;
        this.taskResultRepository = taskResultRepository;
        this.jobStatusService = jobStatusService;
        this.retryService = retryService;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
        this.taskQueue = taskQueue;
    }

    public void start() throws IOException {

        serverSocket =
                new ServerSocket(port);

        System.out.println(
                "[SERVER] Scheduler listening on "
                        + port
        );

        while (true) {

            Socket socket =
                    serverSocket.accept();

            System.out.println(
                    "[SERVER] New connection: "
                            + socket.getRemoteSocketAddress()
            );

            Thread clientThread =
                    new Thread(
                            () -> handleWorker(socket),
                            "worker-handler"
                    );

            clientThread.start();
        }
    }

    private void handleWorker(
            Socket socket
    ) {

        WorkerConnection workerConnection = null;

        try {
            workerConnection =
                    new WorkerConnection(
                            socket,
                            "unknown"
                    );
            Message message =
                    workerConnection.receive();

            if (message == null) {
                socket.close();
                return;
            }

            if (message.getType()
                    != MessageType.REGISTER) {

                System.out.println(
                        "[SERVER] đã nhận được message không phải REGISTER: "
                                + message
                );

                socket.close();
                return;
            }

            String workerId =
                    message.getData(0);

            int weight =
                    Integer.parseInt(
                            message.getData(1)
                    );

            workerConnection.send(
                    new Message(
                            MessageType.REGISTER_ACK,
                            workerId
                    )
            );

            workerConnection.setWorkerId(workerId);

            workerRegistry.register(
                    workerId,
                    workerConnection,
                    weight
            );

            Worker worker =
                    workerRepository
                            .findByWorkerId(workerId)
                            .orElseGet(() -> {

                                Worker newWorker =
                                        new Worker();

                                newWorker.setWorkerId(
                                        workerId
                                );

                                newWorker.setWeight(
                                        weight
                                );

                                newWorker.setStatus(
                                        "STARTING"
                                );

                                newWorker.setCpuUsage(
                                        0.0
                                );

                                newWorker.setMemoryUsage(
                                        0.0
                                );

                                newWorker.setCpuCores(
                                        0
                                );

                                return newWorker;
                            });

            worker.setWeight(weight);
            worker.setStatus("STARTING");

            workerRepository.save(worker);

            requeuePendingTasks();

            System.out.println(
                    "[DB] Worker đã được lưu: "
                            + workerId
            );

            webSocketNotificationService.notifyWorkerUpdate();
            webSocketNotificationService.notifyDashboardUpdate();
            systemLogService.log("INFO", "System", "Worker " + workerId + " connected", "WORKER_CONNECTED");

            listenToWorker(
                    workerConnection
            );

        } catch (Exception e) {

            System.out.println(
                    "[SERVER] Worker connection error: "
                            + e.getMessage()
            );

        } finally {

            if (workerConnection != null) {

                try {
                    workerConnection.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

        private void requeuePendingTasks() {
                for (org.example.backend.entity.Task dbTask : taskRepository.findByStatus("PENDING")) {
                        if (!taskQueue.containsTask(dbTask.getTaskId())) {
                                org.example.core.model.Task coreTask =
                                                org.example.backend.mapper.TaskMapper.toCoreTask(dbTask);
                                taskQueue.submit(coreTask);
                                System.out.println(
                                                "[RECOVERY] Đưa lại task PENDING vào hàng đợi: "
                                                                + dbTask.getTaskId()
                                );
                        }
                }
        }

    private void listenToWorker(
            WorkerConnection workerConnection
    ) throws IOException {

        while (true) {

            Message message =
                    workerConnection.receive();

            if (message == null) {
                break;
            }

            handleMessage(
                    workerConnection,
                    message
            );
        }

        String workerId =
                workerConnection.getWorkerId();

        System.out.println(
                "[SERVER] Worker mất kết nối: "
                        + workerId
        );

        workerRegistry.remove(workerId);

        recoveryManager.recoverWorker(
                workerId
        );

        workerRepository.findByWorkerId(workerId).ifPresent(worker -> {
            worker.setStatus("OFFLINE");
            workerRepository.save(worker);
        });

        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("ERROR", "System", "Worker " + workerId + " disconnected", "WORKER_DISCONNECTED");
    }

    private void handleMessage(
            WorkerConnection workerConnection,
            Message message
    ) {

        switch (message.getType()) {

            case HEARTBEAT -> {

                String workerId =
                        workerConnection.getWorkerId();

                WorkerInfo worker =
                        workerRegistry.getWorker(workerId);

                if (worker != null) {
                    worker.updateHeartbeat();

                    if (message.getData().length >= 4) {

                        double cpuUsage =
                                Double.parseDouble(
                                        message.getData(1)
                                );

                        double memoryUsage =
                                Double.parseDouble(
                                        message.getData(2)
                                );

                        int cpuCores =
                                Integer.parseInt(
                                        message.getData(3)
                                );

                        worker.updateMetrics(
                                cpuUsage,
                                memoryUsage,
                                cpuCores
                        );

                        Worker dbWorker =
                                workerRepository
                                        .findByWorkerId(workerId)
                                        .orElse(null);

                        if (dbWorker != null) {

                            dbWorker.setStatus(
                                    worker.getStatus().name()
                            );

                            dbWorker.setCpuUsage(
                                    cpuUsage
                            );

                            dbWorker.setMemoryUsage(
                                    memoryUsage
                            );

                            dbWorker.setCpuCores(
                                    cpuCores
                            );

                            workerRepository.save(
                                    dbWorker
                            );

                            System.out.println(
                                    "[DB] Worker đã được cập nhật: "
                                            + workerId
                            );

                            webSocketNotificationService.notifyWorkerUpdate();
                            webSocketNotificationService.notifyMonitoringUpdate();
                        }

                        System.out.println(
                                "[METRICS] "
                                        + workerId
                                        + " CPU="
                                        + String.format("%.2f", cpuUsage)
                                        + "% RAM="
                                        + String.format("%.2f", memoryUsage)
                                        + "% CORES="
                                        + cpuCores
                                        + " TASKS="
                                        + worker.getActiveTasks()
                                        + " SCORE="
                                        + String.format(
                                        "%.2f",
                                        worker.calculateScore()
                                )
                        );
                    }

                    System.out.println(
                            "[HEALTH] Heartbeat đã nhận từ "
                                    + workerId
                    );
                }

                workerConnection.send(
                        new Message(
                                MessageType.HEARTBEAT_ACK
                        )
                );
            }

            case ACK -> {

                String taskId =
                        message.getData(0);

                String workerId =
                        workerConnection.getWorkerId();

                System.out.println(
                        "[SERVER] ACK đã nhận từ "
                                + workerId
                                + " cho task "
                                + taskId
                );

                TaskAssignment assignment =
                        assignmentRegistry.getAssignment(taskId);

                if (assignment == null) {

                    System.out.println(
                            "[SERVER] không tìm thấy assignment cho task "
                                    + taskId
                    );

                    return;
                }

                if (!assignment.getWorkerId().equals(workerId)) {

                    System.out.println(
                            "[SERVER] Cảnh báo: Task "
                                    + taskId
                                    + " được gán cho "
                                    + assignment.getWorkerId()
                                    + " nhưng ACK đến từ "
                                    + workerId
                    );

                    return;
                }

                Task task =
                        assignment.getTask();

                task.setStatus(
                        TaskStatus.RUNNING
                );

                attemptRegistry.updateLatestAttemptStatus(
                        taskId,
                        TaskStatus.RUNNING
                );

                updateTaskStatusInDatabase(
                        taskId,
                        "RUNNING"
                );

                updateTaskAttemptStatusInDatabase(
                        taskId,
                        workerId,
                        "RUNNING"
                );

                System.out.println(
                        "[SERVER] Task "
                                + taskId
                                + " is now RUNNING on "
                                + workerId
                );
            }

            case RESULT -> {

                handleTaskResult(
                        workerConnection,
                        message
                );
            }

            case TASK_FAILED -> {

                handleTaskFailed(
                        workerConnection,
                        message
                );
            }

            case DISCONNECT -> {

                System.out.println(
                        "[SERVER] Worker requested disconnect: "
                                + workerConnection.getWorkerId()
                );
            }

            default -> {

                System.out.println(
                        "[SERVER] Received: "
                                + message
                );
            }
        }
    }

    private synchronized void handleTaskResult(
            WorkerConnection workerConnection,
            Message message
    ) {

        String taskId =
                message.getData(0);

        String status =
                message.getData(1);

        final String result =
                message.getData().length >= 3
                        ? message.getData(2)
                        : null;

        String workerId =
                workerConnection.getWorkerId();

        System.out.println(
                "[SERVER] Task "
                        + taskId
                        + " result = "
                        + status
                        + " from "
                        + workerId
        );

        TaskAssignment assignment =
                assignmentRegistry.getAssignment(taskId);

        if (assignment == null) {

            System.out.println(
                    "[SERVER] No assignment found for task "
                            + taskId
            );

            return;
        }

        if (!assignment.getWorkerId().equals(workerId)) {
            System.out.println(
                    "[SERVER] WARNING: Task "
                            + taskId
                            + " was assigned to "
                            + assignment.getWorkerId()
                            + " but result came from "
                            + workerId
            );

            return;
        }

        WorkerInfo worker =
                workerRegistry.getWorker(workerId);

        Task task =
                assignment.getTask();

        if (worker != null) {
            worker.decrementActiveTasks();

            System.out.println(
                    "[SERVER] "
                            + workerId
                            + " active tasks = "
                            + worker.getActiveTasks()
            );
        }

        if ("COMPLETED".equals(status)) {

            task.setStatus(TaskStatus.COMPLETED);

            attemptRegistry.updateLatestAttemptStatus(
                    taskId,
                    TaskStatus.COMPLETED
            );

            updateTaskStatusInDatabase(
                    taskId,
                    "COMPLETED"
            );

            updateTaskAttemptStatusInDatabase(
                    taskId,
                    workerId,
                    "COMPLETED"
            );

            taskRepository.findByTaskId(taskId)
                    .ifPresent(dbTask -> {

                        workerRepository.findByWorkerId(workerId)
                                .ifPresent(dbWorker -> {

                                    org.example.backend.entity.TaskResult taskResult =
                                            new org.example.backend.entity.TaskResult();

                                    taskResult.setTask(dbTask);
                                    taskResult.setWorker(dbWorker);
                                    taskResult.setStatus("COMPLETED");
                                    taskResult.setResult(result);

                                    taskResultRepository.save(taskResult);

                                    System.out.println(
                                            "[DB] TaskResult saved: "
                                                    + taskId
                                                    + " worker="
                                                    + workerId
                                                    + " status=COMPLETED"
                                    );
                                });
                    });
            jobStatusService.updateJobStatusByTaskId(taskId);

            System.out.println(
                    "[SERVER] Task "
                            + taskId
                            + " COMPLETED by "
                            + workerId
            );
        } else {

            attemptRegistry.updateLatestAttemptStatus(
                    taskId,
                    TaskStatus.FAILED
            );

            updateTaskAttemptStatusInDatabase(
                    taskId,
                    workerId,
                    "FAILED"
            );

            System.out.println(
                    "[SERVER] Task "
                            + taskId
                            + " FAILED on "
                            + workerId
            );

            boolean retried =
                    retryService.retry(task);

            if (retried) {

                updateTaskRetryState(taskId, task);
                System.out.println(
                        "[SERVER] Task "
                                + taskId
                                + " scheduled for RETRY"
                );

            } else {

                task.setStatus(
                        TaskStatus.FAILED
                );

                updateTaskStatusInDatabase(
                        taskId,
                        "FAILED"
                );

                jobStatusService.updateJobStatusByTaskId(taskId);

                jobStatusService.updateJobStatusByTaskId(taskId);

                System.out.println(
                        "[SERVER] Task "
                                + taskId
                                + " permanently FAILED"
                );
            }
        }

        assignmentRegistry.remove(taskId);
    }

    private synchronized void handleTaskFailed(
            WorkerConnection workerConnection,
            Message message
    ) {

        String taskId =
                message.getData(0);

        String error =
                message.getData(1);

        String workerId =
                workerConnection.getWorkerId();

        System.out.println(
                "[SERVER] Task "
                        + taskId
                        + " FAILED on "
                        + workerId
                        + " error="
                        + error
        );

        TaskAssignment assignment =
                assignmentRegistry.getAssignment(taskId);

        if (assignment == null) {

            System.out.println(
                    "[SERVER] No assignment found for task "
                            + taskId
            );

            return;
        }

        if (!assignment.getWorkerId().equals(workerId)) {
            System.out.println(
                    "[SERVER] WARNING: Task "
                            + taskId
                            + " was assigned to "
                            + assignment.getWorkerId()
                            + " but failure came from "
                            + workerId
            );
            return;
        }

        WorkerInfo worker =
                workerRegistry.getWorker(workerId);

        if (worker != null) {
            worker.decrementActiveTasks();

            System.out.println(
                    "[SERVER] "
                            + workerId
                            + " active tasks = "
                            + worker.getActiveTasks()
            );
        }

        Task task =
                assignment.getTask();

        attemptRegistry.updateLatestAttemptStatus(
                taskId,
                TaskStatus.FAILED
        );

        updateTaskAttemptStatusInDatabase(
                taskId,
                workerId,
                "FAILED"
        );

        taskRepository.findByTaskId(taskId)
                .ifPresent(dbTask -> {

                    workerRepository.findByWorkerId(workerId)
                            .ifPresent(dbWorker -> {

                                org.example.backend.entity.TaskResult taskResult =
                                        new org.example.backend.entity.TaskResult();

                                taskResult.setTask(dbTask);
                                taskResult.setWorker(dbWorker);
                                taskResult.setStatus("FAILED");
                                taskResult.setErrorMessage(error);

                                taskResultRepository.save(taskResult);

                                System.out.println(
                                        "[DB] TaskResult saved: "
                                                + taskId
                                                + " worker="
                                                + workerId
                                                + " status=FAILED"
                                );
                            });
                });

        jobStatusService.updateJobStatusByTaskId(taskId);

        boolean isCancellation = error != null && (error.contains("CANCELLED") || error.contains("HỦY"));
        boolean retried = false;
        if (!isCancellation) {
            retried = retryService.retry(task);
        }

        if (retried) {

            updateTaskRetryState(taskId, task);
            System.out.println(
                    "[SERVER] Task "
                            + taskId
                            + " scheduled for RETRY"
            );

        } else {

            task.setStatus(
                    TaskStatus.FAILED
            );

            updateTaskStatusInDatabase(
                    taskId,
                    "FAILED"
            );

            jobStatusService.updateJobStatusByTaskId(taskId);

            System.out.println(
                    "[SERVER] Task "
                            + taskId
                            + " permanently FAILED"
            );
        }
        assignmentRegistry.remove(
                taskId
        );
    }
    private void updateTaskStatusInDatabase(
            String taskId,
            String status
    ) {
        taskRepository.findByTaskId(taskId)
                .ifPresent(task -> {
                    task.setStatus(status);
                    taskRepository.save(task);

                    System.out.println(
                            "[DB] Task "
                                    + taskId
                                    + " status -> "
                                    + status
                    );

                    webSocketNotificationService.notifyTaskUpdate();
                    webSocketNotificationService.notifyDashboardUpdate();
                });
    }

    private void updateTaskRetryState(
                    String taskId,
                    org.example.core.model.Task task
    ) {
                taskRepository.findByTaskId(taskId).ifPresent(dbTask -> {
                    dbTask.setStatus("RETRYING");
                    dbTask.setRetryCount(task.getRetryCount());
                    taskRepository.save(dbTask);
                });
    }

    private void updateTaskAttemptStatusInDatabase(
            String taskId,
            String workerId,
            String status
    ) {

        taskRepository.findByTaskId(taskId)
                .ifPresent(task -> {

                    taskAttemptRepository
                            .findTopByTaskOrderByAttemptNumberDesc(task)
                            .ifPresent(attempt -> {
                                java.time.LocalDateTime now =
                                        java.time.LocalDateTime.now();

                                if ("RUNNING".equals(status)
                                        || "COMPLETED".equals(status)
                                        || "FAILED".equals(status)) {
                                    taskAttemptRepository.findByTask(task)
                                            .stream()
                                            .filter(previous ->
                                                    !previous.getId().equals(attempt.getId())
                                                            && ("ASSIGNED".equals(previous.getStatus())
                                                            || "RUNNING".equals(previous.getStatus())))
                                            .forEach(previous -> {
                                                previous.setStatus("FAILED");
                                                previous.setCompletedAt(now);
                                                previous.setErrorMessage(
                                                        "Attempt superseded by a later execution attempt."
                                                );
                                                taskAttemptRepository.save(previous);
                                            });
                                }

                                attempt.setStatus(status);

                                if ("RUNNING".equals(status)
                                        && attempt.getStartedAt() == null) {

                                    attempt.setStartedAt(now);
                                }

                                if ("COMPLETED".equals(status)
                                        || "FAILED".equals(status)) {

                                    attempt.setCompletedAt(now);
                                }

                                taskAttemptRepository.save(attempt);

                                System.out.println(
                                        "[DB] TaskAttempt "
                                                + taskId
                                                + " attempt="
                                                + attempt.getAttemptNumber()
                                                + " status -> "
                                                + status
                                );
                            });
                });
    }

    public boolean cancelTask(String taskId) {
        TaskAssignment assignment = assignmentRegistry.getAssignment(taskId);
        if (assignment != null) {
            String workerId = assignment.getWorkerId();
            WorkerInfo worker = workerRegistry.getWorker(workerId);
            if (worker != null && worker.getConnection() != null) {
                try {
                    System.out.println("[SERVER] Gửi lệnh CANCEL_TASK cho " + taskId + " tới " + workerId);
                    worker.getConnection().send(new Message(MessageType.CANCEL_TASK, taskId));
                    return true;
                } catch (Exception e) {
                    System.out.println("[SERVER] Lỗi khi gửi CANCEL_TASK: " + e.getMessage());
                }
            }
        }
        return false;
    }
}