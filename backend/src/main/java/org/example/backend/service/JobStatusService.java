package org.example.backend.service;

import org.example.backend.entity.Job;
import org.example.backend.entity.Task;
import org.example.backend.repository.JobRepository;
import org.example.backend.repository.TaskRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class JobStatusService {

    private static final Logger log = LoggerFactory.getLogger(JobStatusService.class);

    private final JobRepository jobRepository;
    private final TaskRepository taskRepository;
    private final WebSocketNotificationService webSocketNotificationService;

    public JobStatusService(
            JobRepository jobRepository,
            TaskRepository taskRepository,
            WebSocketNotificationService webSocketNotificationService
    ) {
        this.jobRepository = jobRepository;
        this.taskRepository = taskRepository;
        this.webSocketNotificationService = webSocketNotificationService;
    }

    @Transactional
    public void updateJobStatusByTaskId(String taskId) {

        Task task = taskRepository.findByTaskId(taskId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Task not found: " + taskId
                        )
                );

        Job job = task.getJob();

        if (job == null) {
            log.info("[DB] Task {} has no Job", taskId);
            return;
        }

        List<Task> tasks =
                taskRepository.findByJob(job);

        if (tasks.isEmpty()) {
            return;
        }

        boolean allTerminal = tasks.stream()
                .allMatch(t ->
                        "COMPLETED".equals(t.getStatus())
                                || "FAILED".equals(t.getStatus())
                                || "CANCELLED".equals(t.getStatus())
                );

        boolean allCompleted = tasks.stream()
                .allMatch(t -> "COMPLETED".equals(t.getStatus()));

        boolean hasFailed = tasks.stream()
                .anyMatch(t -> "FAILED".equals(t.getStatus()) || "CANCELLED".equals(t.getStatus()));

        if (allCompleted) {

            job.setStatus("COMPLETED");

            job.setCompletedAt(
                    LocalDateTime.now()
            );

        } else if (allTerminal && hasFailed) {

            job.setStatus("FAILED");

            job.setCompletedAt(
                    LocalDateTime.now()
            );

        } else {

            // Giữ nguyên trạng thái PENDING hoặc SCHEDULED nếu Job chưa từng được kích hoạt chạy
            if ("PENDING".equals(job.getStatus()) || "SCHEDULED".equals(job.getStatus())) {
                // Giữ nguyên PENDING / SCHEDULED, không tự ý chuyển thành RUNNING
            } else {
                job.setStatus("RUNNING");
                job.setCompletedAt(null);
            }
        }

        jobRepository.save(job);

        log.info("[DB] Job {} status -> {}", job.getJobId(), job.getStatus());
        
        webSocketNotificationService.notifyJobUpdate();
        webSocketNotificationService.notifyDashboardUpdate();
    }

    public void reconcileRunningJobs() {
        for (Job job : jobRepository.findAll()) {
            List<Task> tasks = taskRepository.findByJob(job);
            if (!tasks.isEmpty()
                    && (!"COMPLETED".equals(job.getStatus())
                    || tasks.stream().anyMatch(task ->
                    !"COMPLETED".equals(task.getStatus())
                            && !"FAILED".equals(task.getStatus())))) {
                updateJobStatusByTaskId(tasks.get(0).getTaskId());
            }
        }
    }
}