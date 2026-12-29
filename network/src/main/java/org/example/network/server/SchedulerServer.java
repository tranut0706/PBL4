package org.example.network.server;

import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.backend.repository.WorkerProcessLogRepository;
import org.example.backend.entity.WorkerProcessLog;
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
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.ArrayList;
import java.util.List;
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
    private final WorkerProcessLogRepository workerProcessLogRepository;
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
            WorkerProcessLogRepository workerProcessLogRepository,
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
        this.workerProcessLogRepository = workerProcessLogRepository;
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
            WorkerConnection activeConnection = new WorkerConnection(socket, "unknown");
            workerConnection = activeConnection;
            activeConnection.setMessageObservers(
                    message -> logWorkerProtocolMessage("RX", activeConnection.getWorkerId(), message),
                    message -> logWorkerProtocolMessage("TX", activeConnection.getWorkerId(), message)
            );
            List<String[]> pendingWorkerLogs = new ArrayList<>();
            Message message = workerConnection.receive();

            while (message != null && message.getType() == MessageType.WORKER_LOG) {
                if (message.getData().length >= 2) {
                    pendingWorkerLogs.add(new String[]{message.getData(0), message.getData(1)});
                }
                message = workerConnection.receive();
            }

            if (message == null) {
                socket.close();
                return;
            }

            if (message.getType()
                    != MessageType.REGISTER) {

                System.out.println(
                        "[SERVER] Received non-REGISTER message: "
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

            workerConnection.setWorkerId(workerId);

            for (String[] pendingLog : pendingWorkerLogs) {
                if (workerId.equals(pendingLog[0])) {
                    saveWorkerProcessLog(workerId, pendingLog[1]);
                }
            }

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

                                newWorker.setApproved(
                                        false
                                );

                                newWorker.setCreatedAt(
                                        java.time.LocalDateTime.now()
                                );

                                newWorker.setUpdatedAt(
                                        java.time.LocalDateTime.now()
                                );

                                return newWorker;
                            });

            worker.setWeight(weight);
            worker.setStatus("STARTING");
            if (worker.getCpuUsage() == null) worker.setCpuUsage(0.0);
            if (worker.getMemoryUsage() == null) worker.setMemoryUsage(0.0);
            if (worker.getCpuCores() == null) worker.setCpuCores(0);
            if (worker.getApproved() == null) worker.setApproved(false);
            if (worker.getCreatedAt() == null) worker.setCreatedAt(java.time.LocalDateTime.now());
            worker.setUpdatedAt(java.time.LocalDateTime.now());

            workerRepository.save(worker);

            WorkerInfo regWorker = workerRegistry.getWorker(workerId);
            if (regWorker != null) {
                regWorker.setApproved(Boolean.TRUE.equals(worker.getApproved()));
            }

            workerConnection.send(new Message(
                    MessageType.REGISTER_ACK,
                    workerId,
                    String.valueOf(Boolean.TRUE.equals(worker.getApproved())),
                    String.valueOf(Boolean.TRUE.equals(worker.getRejected()))
            ));

            try {
                requeuePendingTasks();
            } catch (Exception ex) {
                System.out.println("[RECOVERY] Error requeuing pending tasks: " + ex.getMessage());
                ex.printStackTrace();
            }

            System.out.println(
                    "[DB] Worker saved: "
                            + workerId
                            + " (Approved="
                            + worker.getApproved()
                            + ")"
            );

            webSocketNotificationService.notifyWorkerUpdate();
            webSocketNotificationService.notifyDashboardUpdate();
            if (Boolean.TRUE.equals(worker.getApproved())) {
                systemLogService.log("INFO", "System", "Worker " + workerId + " connected (Approved)", "WORKER_CONNECTED");
            } else if (Boolean.TRUE.equals(worker.getRejected())) {
                systemLogService.log("WARNING", "System", "Worker " + workerId + " connected (Rejected)", "WORKER_REJECTED");
            } else {
                systemLogService.log("WARNING", "System", "Worker " + workerId + " connected (Pending Admin Approval)", "WORKER_PENDING_APPROVAL");
            }

            listenToWorker(
                    workerConnection
            );

        } catch (Exception e) {

            System.out.println(
                    "[SERVER] Worker connection error: "
                            + e.getMessage()
            );
            e.printStackTrace();
            if (workerConnection != null && workerConnection.getWorkerId() != null) {
                workerRegistry.remove(workerConnection.getWorkerId());
                systemLogService.log("ERROR", "System", "Error handling Worker " + workerConnection.getWorkerId() + " connection: " + e.getMessage(), "WORKER_ERROR");
            }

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
                                                "[RECOVERY] Re-queued PENDING task: "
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
                "[SERVER] Worker disconnected: "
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

            case WORKER_LOG -> {
                if (message.getData().length < 2) return;
                try {
                    saveWorkerProcessLog(workerConnection.getWorkerId(), message.getData(1));
                } catch (IllegalArgumentException e) {
                    System.out.println("[SERVER] Invalid Worker log payload from " + workerConnection.getWorkerId());
                }
            }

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
                                    "[DB] Worker updated: "
                                            + workerId
                            );

                            webSocketNotificationService.notifyWorkerUpdate();
                            webSocketNotificationService.notifyMonitoringUpdate();
                        }

                    }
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
                        "[SERVER] ACK received from "
                                + workerId
                                + " for task "
                                + taskId
                );

                TaskAssignment assignment =
                        assignmentRegistry.getAssignment(taskId);

                if (assignment == null) {

                    System.out.println(
                            "[SERVER] Assignment not found for task "
                                    + taskId
                    );

                    return;
                }

                if (!assignment.getWorkerId().equals(workerId)) {

                    System.out.println(
                            "[SERVER] Warning: Task "
                                    + taskId
                                    + " was assigned to "
                                    + assignment.getWorkerId()
                                    + " but ACK came from "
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

    private void saveWorkerProcessLog(String workerId, String encodedLine) {
        String line = new String(Base64.getDecoder().decode(encodedLine), StandardCharsets.UTF_8);
        if (isHeartbeatLogLine(line)) return;
        WorkerProcessLog log = new WorkerProcessLog();
        log.setWorkerId(workerId);
        log.setLine(line);
        workerProcessLogRepository.save(log);
    }

    private boolean isHeartbeatLogLine(String line) {
        return line.startsWith("[METRICS]")
                || line.startsWith("[WORKER] Heartbeat ACK")
                || line.startsWith("[WORKER → SCHEDULER] HEARTBEAT|")
                || line.startsWith("[WORKER ← SCHEDULER] HEARTBEAT_ACK");
    }

    private void logWorkerProtocolMessage(String direction, String workerId, Message message) {
        if (message.getType() == MessageType.WORKER_LOG
                || message.getType() == MessageType.HEARTBEAT
                || message.getType() == MessageType.HEARTBEAT_ACK) return;

        String[] data = message.getData();
        String resolvedWorkerId = workerId;
        if ("unknown".equals(workerId)
                && (message.getType() == MessageType.REGISTER || message.getType() == MessageType.REGISTER_ACK)) {
            resolvedWorkerId = valueAt(data, 0);
        }
        String details = switch (message.getType()) {
            case REGISTER -> String.format("%s|weight=%s", valueAt(data, 0), valueAt(data, 1));
            case REGISTER_ACK -> String.format("%s|approved=%s|rejected=%s",
                    valueAt(data, 0), valueAt(data, 1), valueAt(data, 2));
            case APPROVAL_STATUS -> String.format("approved=%s|rejected=%s",
                    valueAt(data, 0), valueAt(data, 1));
            case HEARTBEAT -> String.format("%s|CPU=%s%%|RAM=%s%%|CORES=%s",
                    valueAt(data, 0), valueAt(data, 1), valueAt(data, 2), valueAt(data, 3));
            case TASK -> String.format("%s|type=%s|timeout=%ss",
                    valueAt(data, 0), valueAt(data, 1), valueAt(data, data.length - 1));
            case ACK -> valueAt(data, 0);
            case RESULT -> String.format("%s|%s", valueAt(data, 0), valueAt(data, 1));
            case TASK_FAILED -> valueAt(data, 0);
            case CANCEL_TASK -> valueAt(data, 0);
            default -> "";
        };
        String messageText = String.format("TCP %s %s: %s%s",
                direction.equals("RX") ? "received from" : "sent to",
                resolvedWorkerId,
                message.getType(),
                details.isEmpty() ? "" : "|" + details);
        String level = "INFO";
        if (message.getType() == MessageType.TASK_FAILED
                || (message.getType() == MessageType.RESULT && "FAILED".equalsIgnoreCase(valueAt(data, 1)))) {
            level = "ERROR";
        } else if (message.getType() == MessageType.CANCEL_TASK) {
            level = "WARNING";
        }
        systemLogService.log(level, "Scheduler", messageText,
                direction.equals("RX") ? "WORKER_MESSAGE_RECEIVED" : "WORKER_MESSAGE_SENT");
    }

    private String valueAt(String[] values, int index) {
        return values.length > index ? values[index] : "";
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
                        "FAILED",
                        task.getRetryCount()
                );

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
                    "FAILED",
                    task.getRetryCount()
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
        updateTaskStatusInDatabase(taskId, status, null);
    }

    private void updateTaskStatusInDatabase(
            String taskId,
            String status,
            Integer retryCount
    ) {
        taskRepository.findByTaskId(taskId)
                .ifPresent(task -> {
                    task.setStatus(status);
                    if (retryCount != null) {
                        task.setRetryCount(retryCount);
                    }
                    taskRepository.save(task);

                    System.out.println(
                            "[DB] Task "
                                    + taskId
                                    + " status -> "
                                    + status
                                    + (retryCount != null ? ", retryCount -> " + retryCount : "")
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
                    webSocketNotificationService.notifyTaskUpdate();
                    webSocketNotificationService.notifyDashboardUpdate();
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
                    System.out.println("[SERVER] Sending CANCEL_TASK for " + taskId + " to " + workerId);
                    worker.getConnection().send(new Message(MessageType.CANCEL_TASK, taskId));
                    return true;
                } catch (Exception e) {
                    System.out.println("[SERVER] Failed to send CANCEL_TASK: " + e.getMessage());
                }
            }
        }
        return false;
    }
}
