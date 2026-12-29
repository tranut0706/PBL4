package org.example.backend.service;

import org.example.backend.dto.JobRequest;
import org.example.backend.entity.Job;
import org.example.backend.repository.JobRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import org.example.backend.dto.TaskRequest;
import java.util.UUID;

import org.example.backend.repository.TaskRepository;
import org.example.backend.entity.Task;

@Service
public class JobService {

    private final JobRepository jobRepository;
    private final TaskService taskService;
    private final TaskRepository taskRepository;

    public JobService(JobRepository jobRepository, TaskService taskService, TaskRepository taskRepository) {
        this.jobRepository = jobRepository;
        this.taskService = taskService;
        this.taskRepository = taskRepository;
    }

    public List<Job> getAllJobs() {
        return jobRepository.findAll();
    }

    public Job getJobByJobId(String jobId) {
        return jobRepository.findByJobId(jobId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Job not found: " + jobId
                        )
                );
    }

    public Job saveJob(Job job) {
        return jobRepository.save(job);
    }

    public Job createJob(JobRequest request) {

        Job job = new Job();

        job.setJobId(generateJobId());
        job.setType(request.getType());
        job.setName(request.getName());
        job.setPriority(request.getPriority() != null ? request.getPriority() : "MEDIUM");
        job.setTaskCount(request.getTaskCount() != null ? request.getTaskCount() : 0);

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

        job.setCronExpression(request.getCronExpression());

        boolean isScheduled = scheduledAt != null && scheduledAt.isAfter(java.time.LocalDateTime.now());
        if (isScheduled) {
            job.setScheduledAt(scheduledAt);
            job.setStatus("SCHEDULED");
        } else {
            job.setStatus("PENDING");
        }

        Job savedJob = jobRepository.save(job);

        boolean shouldStart = !isScheduled && (request.getAutoStart() != null ? request.getAutoStart() : true);
        if (shouldStart) {
            savedJob.setStatus("RUNNING");
            savedJob = jobRepository.save(savedJob);
        }

        if (savedJob.getTaskCount() > 0) {
            String defaultPayload = "{}";
            if (request.getPayload() != null && !request.getPayload().trim().isEmpty()) {
                defaultPayload = request.getPayload().trim();
            } else if ("CPU".equalsIgnoreCase(savedJob.getType())) {
                defaultPayload = "{\"limit\": 10000000}";
            } else if ("IO".equalsIgnoreCase(savedJob.getType())) {
                defaultPayload = "{\"fileSizeKB\": 1024}";
            } else if ("FAIL".equalsIgnoreCase(savedJob.getType())) {
                defaultPayload = "{\"mock\": \"fail\"}";
            }

            for (int i = 1; i <= savedJob.getTaskCount(); i++) {
                TaskRequest taskReq = new TaskRequest();
                taskReq.setTaskId(savedJob.getJobId() + "-T" + i);
                taskReq.setJobId(savedJob.getJobId());
                taskReq.setType(savedJob.getType());
                taskReq.setPayload(defaultPayload);
                taskReq.setMaxRetries(3);
                taskReq.setPriority(savedJob.getPriority());
                taskReq.setTimeoutSeconds("CPU".equalsIgnoreCase(savedJob.getType()) ? 300 : 60);
                if (isScheduled) {
                    taskReq.setScheduledTime(scheduledAt.toString());
                }

                taskService.createTask(taskReq, shouldStart);
            }
        }

        return savedJob;
    }

    private String generateJobId() {
        long index = jobRepository.count() + 1;
        String jobId;
        do {
            jobId = "JOB-" + index;
            index++;
        } while (jobRepository.existsByJobId(jobId));
        return jobId;
    }

    public void startJob(Long id) {
        Job job = jobRepository.findById(id).orElseThrow(() -> new RuntimeException("Job not found: " + id));
        if (!"PENDING".equals(job.getStatus()) && !"SCHEDULED".equals(job.getStatus())) {
            throw new RuntimeException("Only PENDING or SCHEDULED jobs can be started");
        }

        job.setStatus("RUNNING");
        job.setScheduledAt(null);
        jobRepository.save(job);

        List<Task> tasks = taskRepository.findByJob(job);
        for (Task task : tasks) {
            if ("PENDING".equals(task.getStatus()) || "SCHEDULED".equals(task.getStatus())) {
                task.setStatus("PENDING");
                task.setScheduledAt(null);
                taskRepository.save(task);
                taskService.queueTask(task);
            }
        }
    }

    @Transactional
    public void deleteJob(Long id) {
        jobRepository.findById(id).ifPresent(job -> {
            List<Task> tasks = taskRepository.findByJob(job);
            for (Task task : tasks) {
                taskService.deleteTask(task.getId());
            }
            jobRepository.delete(job);
            System.out.println("[JOB SERVICE] Deleted job and all its tasks: " + job.getJobId());
        });
    }

    public List<Job> getJobsByStatus(String status) {
        return jobRepository.findByStatus(status);
    }
}