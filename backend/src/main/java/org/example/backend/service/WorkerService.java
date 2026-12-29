package org.example.backend.service;

import org.example.backend.entity.TaskAttempt;
import org.example.backend.entity.Worker;
import org.example.backend.entity.WorkerProcessLog;
import org.example.backend.repository.SystemLogRepository;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.backend.repository.WorkerProcessLogRepository;
import org.example.core.model.WorkerInfo;
import org.example.core.registry.WorkerRegistry;
import org.example.network.protocol.Message;
import org.example.network.protocol.MessageType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class WorkerService {

    private static final Logger log = LoggerFactory.getLogger(WorkerService.class);

    private final WorkerRepository workerRepository;
    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskResultRepository taskResultRepository;
    private final SystemLogRepository systemLogRepository;
    private final WebSocketNotificationService webSocketNotificationService;
    private final SystemLogService systemLogService;
    private final WorkerRegistry workerRegistry;
    private final WorkerProcessLogRepository workerProcessLogRepository;

    public WorkerService(
            WorkerRepository workerRepository,
            TaskAttemptRepository taskAttemptRepository,
            TaskResultRepository taskResultRepository,
            SystemLogRepository systemLogRepository,
            WebSocketNotificationService webSocketNotificationService,
            SystemLogService systemLogService,
            WorkerRegistry workerRegistry,
            WorkerProcessLogRepository workerProcessLogRepository
    ) {
        this.workerRepository = workerRepository;
        this.taskAttemptRepository = taskAttemptRepository;
        this.taskResultRepository = taskResultRepository;
        this.systemLogRepository = systemLogRepository;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
        this.workerRegistry = workerRegistry;
        this.workerProcessLogRepository = workerProcessLogRepository;
    }

    public List<Worker> getAllWorkers() {
        return workerRepository.findAll();
    }

    public Worker getWorkerByWorkerId(String workerId) {
        return workerRepository.findByWorkerId(workerId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker not found: " + workerId
                        )
                );
    }

    public Worker approveWorker(String workerId) {
        Worker worker = getWorkerByWorkerId(workerId);
        worker.setApproved(true);
        worker.setRejected(false);
        Worker saved = workerRepository.save(worker);

        // Đồng bộ trạng thái approved ngay lập tức vào WorkerRegistry trong bộ nhớ
        WorkerInfo workerInfo = workerRegistry.getWorker(workerId);
        if (workerInfo != null) {
            workerInfo.setApproved(true);
            sendApprovalStatus(workerInfo, workerId, true, false);
        }

        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("INFO", "Worker", "Admin approved Worker " + workerId, "WORKER_APPROVED");
        return saved;
    }

    public Worker rejectWorker(String workerId) {
        Worker worker = getWorkerByWorkerId(workerId);
        worker.setApproved(false);
        worker.setRejected(true);
        Worker saved = workerRepository.save(worker);

        // Đồng bộ trạng thái rejected ngay lập tức vào WorkerRegistry trong bộ nhớ
        WorkerInfo workerInfo = workerRegistry.getWorker(workerId);
        if (workerInfo != null) {
            workerInfo.setApproved(false);
            sendApprovalStatus(workerInfo, workerId, false, true);
        }

        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("WARNING", "Worker", "Admin rejected Worker " + workerId, "WORKER_REJECTED");
        return saved;
    }

    public Worker unapproveWorker(String workerId) {
        Worker worker = getWorkerByWorkerId(workerId);
        worker.setApproved(false);
        worker.setRejected(false);
        Worker saved = workerRepository.save(worker);

        WorkerInfo workerInfo = workerRegistry.getWorker(workerId);
        if (workerInfo != null) {
            workerInfo.setApproved(false);
            sendApprovalStatus(workerInfo, workerId, false, false);
        }

        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("WARNING", "Worker", "Admin unapproved Worker " + workerId, "WORKER_UNAPPROVED");
        return saved;
    }

    private void sendApprovalStatus(WorkerInfo workerInfo, String workerId, boolean approved, boolean rejected) {
        if (workerInfo.getConnection() == null) {
            return;
        }
        try {
            workerInfo.getConnection().send(new Message(
                    MessageType.APPROVAL_STATUS,
                    String.valueOf(approved),
                    String.valueOf(rejected)
            ));
        } catch (RuntimeException e) {
            log.warn("Failed to send APPROVAL_STATUS to worker {}: {}", workerId, e.getMessage());
        }
    }

    public Worker saveWorker(Worker worker) {
        return workerRepository.save(worker);
    }

    public void deleteWorker(Long id) {
        workerRepository.deleteById(id);
    }

    @Transactional
    public void deleteWorkerByWorkerId(String workerId) {
        Worker worker = workerRepository.findByWorkerId(workerId)
                .orElseThrow(() -> new RuntimeException("Worker not found: " + workerId));

        taskAttemptRepository.disassociateWorkerById(worker.getId());
        taskResultRepository.disassociateWorkerById(worker.getId());

        if (workerRegistry != null) {
            try {
                workerRegistry.remove(workerId);
            } catch (Exception ignored) {}
        }

        workerRepository.delete(worker);
        webSocketNotificationService.notifyWorkerUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
        systemLogService.log("INFO", "Admin", "Deleted Worker " + workerId, "WORKER_DELETED");
    }

    @Transactional
    public int deleteOfflineWorkers() {
        List<Worker> offlineWorkers = workerRepository.findByStatus("OFFLINE");
        int count = 0;
        for (Worker worker : offlineWorkers) {
            taskAttemptRepository.disassociateWorkerById(worker.getId());
            taskResultRepository.disassociateWorkerById(worker.getId());
            if (workerRegistry != null) {
                try {
                    workerRegistry.remove(worker.getWorkerId());
                } catch (Exception ignored) {}
            }
            workerRepository.delete(worker);
            count++;
        }
        if (count > 0) {
            webSocketNotificationService.notifyWorkerUpdate();
            webSocketNotificationService.notifyDashboardUpdate();
            systemLogService.log("INFO", "Admin", "Cleaned up " + count + " offline workers", "WORKERS_CLEANED");
        }
        return count;
    }

    public Worker updateWorker(
            String workerId,
            int weight,
            String status,
            double cpuUsage,
            double memoryUsage,
            int cpuCores
    ) {
        Worker worker = workerRepository.findByWorkerId(workerId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker not found: " + workerId
                        )
                );

        worker.setWeight(weight);
        worker.setStatus(status);
        worker.setCpuUsage(cpuUsage);
        worker.setMemoryUsage(memoryUsage);
        worker.setCpuCores(cpuCores);

        return workerRepository.save(worker);
    }
    public Worker createIfNotExists(
            String workerId,
            int weight,
            String status
    ) {
        return workerRepository.findByWorkerId(workerId)
                .orElseGet(() -> {
                    Worker worker = new Worker();

                    worker.setWorkerId(workerId);
                    worker.setWeight(weight);
                    worker.setStatus(status);
                    worker.setCpuUsage(0.0);
                    worker.setMemoryUsage(0.0);
                    worker.setCpuCores(0);

                    return workerRepository.save(worker);
                });
    }

    public List<Worker> getWorkersByStatus(String status) {
        return workerRepository.findByStatus(status);
    }

    public List<Map<String, Object>> getWorkerActivityLogs(String workerId) {
        getWorkerByWorkerId(workerId);
        List<Map<String, Object>> logs = new ArrayList<>();

        List<WorkerProcessLog> processLogs = workerProcessLogRepository.findTop500ByWorkerIdOrderByTimestampDesc(workerId);
        for (WorkerProcessLog processLog : processLogs) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", processLog.getId());
            item.put("timestamp", processLog.getTimestamp().toString());
            item.put("level", "INFO");
            item.put("tag", "WORKER_PROCESS");
            item.put("message", processLog.getLine());
            logs.add(item);
        }

        // Repository trả mới nhất trước; terminal hiển thị theo thứ tự phát sinh.
        java.util.Collections.reverse(logs);

        return logs;
    }
}
