package org.example.backend.service;

import org.example.backend.entity.Job;
import org.example.backend.entity.Task;
import org.example.backend.repository.JobRepository;
import org.example.backend.repository.TaskRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TimeScheduledTaskManager {

    private final JobRepository jobRepository;
    private final TaskRepository taskRepository;
    private final TaskService taskService;
    private final JobStatusService jobStatusService;
    private final WebSocketNotificationService webSocketNotificationService;
    private final SystemLogService systemLogService;

    public TimeScheduledTaskManager(
            JobRepository jobRepository,
            TaskRepository taskRepository,
            TaskService taskService,
            JobStatusService jobStatusService,
            WebSocketNotificationService webSocketNotificationService,
            SystemLogService systemLogService
    ) {
        this.jobRepository = jobRepository;
        this.taskRepository = taskRepository;
        this.taskService = taskService;
        this.jobStatusService = jobStatusService;
        this.webSocketNotificationService = webSocketNotificationService;
        this.systemLogService = systemLogService;
    }

    @Scheduled(fixedRate = 1000)
    @Transactional
    public void processScheduledItems() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Check scheduled jobs
        List<Job> scheduledJobs = jobRepository.findByStatus("SCHEDULED");
        for (Job job : scheduledJobs) {
            if (job.getScheduledAt() != null && !job.getScheduledAt().isAfter(now)) {
                job.setStatus("RUNNING");
                jobRepository.save(job);

                List<Task> tasks = taskRepository.findByJob(job);
                for (Task task : tasks) {
                    if ("SCHEDULED".equals(task.getStatus()) || "PENDING".equals(task.getStatus())) {
                        task.setStatus("PENDING");
                        taskRepository.save(task);
                        taskService.queueTask(task);
                    }
                }

                System.out.println("[TIMER] Job hẹn giờ đã đến hạn kích hoạt: " + job.getJobId());
                systemLogService.log("INFO", "Scheduler", "Job hẹn giờ đã được kích hoạt: " + job.getJobId(), "SCHEDULED_JOB_TRIGGERED");
                webSocketNotificationService.notifyJobUpdate();
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
            }
        }

        // 2. Check scheduled tasks (not part of a scheduled job)
        List<Task> scheduledTasks = taskRepository.findByStatus("SCHEDULED");
        for (Task task : scheduledTasks) {
            if (task.getScheduledAt() != null && !task.getScheduledAt().isAfter(now)) {
                task.setStatus("PENDING");
                taskRepository.save(task);
                taskService.queueTask(task);

                System.out.println("[TIMER] Task hẹn giờ đã đến hạn kích hoạt: " + task.getTaskId());
                systemLogService.log("INFO", "Scheduler", "Task hẹn giờ đã được kích hoạt: " + task.getTaskId(), "SCHEDULED_TASK_TRIGGERED");
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
            }
        }

        // 3. Watchdog: Auto-recover stuck ASSIGNED tasks (không nhận được ACK sau 15 giây)
        List<Task> stuckAssigned = taskRepository.findByStatus("ASSIGNED");
        for (Task task : stuckAssigned) {
            if (task.getUpdatedAt() != null && task.getUpdatedAt().isBefore(now.minusSeconds(15))) {
                System.out.println("[WATCHDOG] Task " + task.getTaskId() + " kẹt ở ASSIGNED > 15s. Tự động đưa về PENDING...");
                task.setStatus("PENDING");
                taskRepository.save(task);
                taskService.queueTask(task);
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
            }
        }

        // 4. Watchdog: Auto-fail stuck RUNNING tasks (chạy quá timeout + 15s)
        List<Task> stuckRunning = taskRepository.findByStatus("RUNNING");
        for (Task task : stuckRunning) {
            int timeout = task.getTimeoutSeconds() != null && task.getTimeoutSeconds() > 0 ? task.getTimeoutSeconds() : 60;
            if (task.getUpdatedAt() != null && task.getUpdatedAt().isBefore(now.minusSeconds(timeout + 15))) {
                System.out.println("[WATCHDOG] Task " + task.getTaskId() + " kẹt ở RUNNING quá timeout (" + timeout + "s). Đánh dấu FAILED...");
                task.setStatus("FAILED");
                taskRepository.save(task);
                jobStatusService.updateJobStatusByTaskId(task.getTaskId());
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
            }
        }

        // 5. Do not leave queued/retrying tasks in a job forever when no
        // selectable worker is available or a retry was not dispatched.
        List<Task> waitingTasks = new java.util.ArrayList<>();
        waitingTasks.addAll(taskRepository.findByStatus("PENDING"));
        waitingTasks.addAll(taskRepository.findByStatus("RETRYING"));
        for (Task task : waitingTasks) {
            int timeout = task.getTimeoutSeconds() != null && task.getTimeoutSeconds() > 0
                    ? task.getTimeoutSeconds()
                    : 60;
            if (task.getUpdatedAt() != null
                    && task.getUpdatedAt().isBefore(now.minusSeconds(Math.max(60, timeout + 15)))) {
                System.out.println("[WATCHDOG] Task " + task.getTaskId()
                        + " chờ xử lý quá lâu. Đánh dấu FAILED...");
                task.setStatus("FAILED");
                taskRepository.save(task);
                jobStatusService.updateJobStatusByTaskId(task.getTaskId());
                webSocketNotificationService.notifyTaskUpdate();
                webSocketNotificationService.notifyDashboardUpdate();
            }
        }

        jobStatusService.reconcileRunningJobs();
    }
}
