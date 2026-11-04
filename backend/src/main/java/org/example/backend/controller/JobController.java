package org.example.backend.controller;

import jakarta.validation.Valid;
import org.example.backend.dto.JobRequest;
import org.example.backend.entity.Job;
import org.example.backend.service.JobService;
import org.example.backend.service.WebSocketNotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobService jobService;
    private final WebSocketNotificationService notificationService;

    public JobController(JobService jobService, WebSocketNotificationService notificationService) {
        this.jobService = jobService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Job> getAllJobs() {
        return jobService.getAllJobs();
    }

    @GetMapping("/{jobId}")
    public Job getJobByJobId(
            @PathVariable String jobId
    ) {
        return jobService.getJobByJobId(jobId);
    }

    @PostMapping
    public Job createJob(
            @Valid @RequestBody JobRequest request
    ) {
        if (!"CPU".equalsIgnoreCase(request.getType()) && !"IO".equalsIgnoreCase(request.getType()) && !"FAIL".equalsIgnoreCase(request.getType())) {
            throw new IllegalArgumentException("không hợp lệ job type: " + request.getType());
        }
        Job job = jobService.createJob(request);
        notificationService.notifyJobUpdate();
        notificationService.notifyDashboardUpdate();
        return job;
    }

    @PostMapping("/{id}/start")
    public void startJob(@PathVariable Long id) {
        jobService.startJob(id);
        notificationService.notifyJobUpdate();
        notificationService.notifyTaskUpdate();
        notificationService.notifyDashboardUpdate();
    }

    @DeleteMapping("/{id}")
    public void deleteJob(
            @PathVariable Long id
    ) {
        jobService.deleteJob(id);
        notificationService.notifyJobUpdate();
        notificationService.notifyDashboardUpdate();
    }

    @GetMapping("/status/{status}")
    public List<Job> getJobsByStatus(@PathVariable String status) {
        return jobService.getJobsByStatus(status);
    }
}