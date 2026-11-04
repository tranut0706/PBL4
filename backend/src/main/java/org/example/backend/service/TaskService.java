package org.example.backend.service;

import org.example.backend.dto.TaskRequest;
import org.example.backend.entity.Job;
import org.example.backend.entity.Task;
import org.example.backend.mapper.TaskMapper;
import org.example.backend.repository.JobRepository;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.core.queue.TaskQueue;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final TaskQueue taskQueue;
    private final JobRepository jobRepository;
    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskResultRepository taskResultRepository;
    private org.example.network.server.SchedulerServer schedulerServer;

    public void setSchedulerServer(org.example.network.server.SchedulerServer schedulerServer) {
        this.schedulerServer = schedulerServer;
    }

    public TaskService(
            TaskRepository taskRepository,
            TaskQueue taskQueue,
            JobRepository jobRepository,
            TaskAttemptRepository taskAttemptRepository,
            TaskResultRepository taskResultRepository
    ) {
        this.taskRepository = taskRepository;
        this.taskQueue = taskQueue;
        this.jobRepository = jobRepository;
        this.taskAttemptRepository = taskAttemptRepository;
        this.taskResultRepository = taskResultRepository;
    }

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public Task getTaskByTaskId(String taskId) {
        return taskRepository.findByTaskId(taskId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Task not found: " + taskId
                        )
                );
    }

    public List<Task> getTasksByStatus(String status) {
        return taskRepository.findByStatus(status);
    }

    public Task saveTask(Task task) {

        Task savedTask =
                taskRepository.save(task);

        org.example.core.model.Task coreTask =
                TaskMapper.toCoreTask(savedTask);

        taskQueue.submit(coreTask);

        System.out.println(
                "[TASK SERVICE] Task saved and queued: "
                        + savedTask.getTaskId()
        );

        return savedTask;
    }

    @Transactional
    public void deleteTask(Long id) {
        taskRepository.findById(id).ifPresent(task -> {
            taskAttemptRepository.deleteByTask(task);
            taskResultRepository.deleteByTask(task);
            taskRepository.delete(task);
            System.out.println("[TASK SERVICE] Deleted task and its attempts/results: " + task.getTaskId());
        });
    }

    @Transactional
    public boolean cancelTask(String taskId) {
        Task task = taskRepository.findByTaskId(taskId).orElse(null);
        if (task == null) {
            return false;
        }

        if ("PENDING".equals(task.getStatus()) || "SCHEDULED".equals(task.getStatus())) {
            task.setStatus("FAILED");
            taskRepository.save(task);
            System.out.println("[TASK SERVICE] Đã hủy task chờ: " + taskId);
            return true;
        }

        if ("ASSIGNED".equals(task.getStatus()) || "RUNNING".equals(task.getStatus())) {
            if (schedulerServer != null) {
                return schedulerServer.cancelTask(taskId);
            }
        }
        return false;
    }

    public Task createTask(TaskRequest request) {
        return createTask(request, true);
    }

    public Task createTask(TaskRequest request, boolean autoStart) {

        Task task = new Task();

        task.setTaskId(generateTaskId());
        task.setType(request.getType());
        task.setPayload(request.getPayload());

        if (request.getMaxRetries() != null) {
            task.setMaxRetries(request.getMaxRetries());
        }

        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }

        if (request.getTimeoutSeconds() != null) {
            task.setTimeoutSeconds(request.getTimeoutSeconds());
        }

        java.time.LocalDateTime scheduledAt = null;
        if (request.getDelaySeconds() != null && request.getDelaySeconds() > 0) {
            scheduledAt = java.time.LocalDateTime.now().plusSeconds(request.getDelaySeconds());
        } else if (request.getScheduledTime() != null && !request.getScheduledTime().isEmpty()) {
            try {
                scheduledAt = java.time.LocalDateTime.parse(request.getScheduledTime());
            } catch (Exception e) {
                try {
                    scheduledAt = java.time.ZonedDateTime.parse(request.getScheduledTime()).toLocalDateTime();
                } catch (Exception ignored) {}
            }
        }

        if (scheduledAt != null && scheduledAt.isAfter(java.time.LocalDateTime.now())) {
            task.setStatus("SCHEDULED");
            task.setScheduledAt(scheduledAt);
            autoStart = false;
        }

        if (request.getJobId() != null) {

            Job job = jobRepository.findByJobId(request.getJobId())
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Job not found: " + request.getJobId()
                            )
                    );

            task.setJob(job);
            task.setType(job.getType());
        }

        Task savedTask = taskRepository.save(task);

        if (autoStart) {
            org.example.core.model.Task coreTask =
                    TaskMapper.toCoreTask(savedTask);
            taskQueue.submit(coreTask);
        }

        return savedTask;
    }

    private String generateTaskId() {
        String taskId;
        do {
            taskId = "TASK-" + java.time.format.DateTimeFormatter
                    .ofPattern("yyyyMMdd-HHmmss")
                    .format(java.time.LocalDateTime.now())
                    + "-" + java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (taskRepository.findByTaskId(taskId).isPresent());
        return taskId;
    }

    public void queueTask(Task savedTask) {
        if ("PENDING".equals(savedTask.getStatus())) {
            org.example.core.model.Task coreTask = TaskMapper.toCoreTask(savedTask);
            taskQueue.submit(coreTask);
            System.out.println("[TASK SERVICE] Manually queued task: " + savedTask.getTaskId());
        }
    }
}