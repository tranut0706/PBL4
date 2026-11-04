package org.example.backend.service;

import org.example.backend.dto.DashboardResponse;
import org.example.backend.repository.JobRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.WorkerRepository;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private final WorkerRepository workerRepository;
    private final JobRepository jobRepository;
    private final TaskRepository taskRepository;
    private final TaskMetricsService taskMetricsService;

    public DashboardService(
            WorkerRepository workerRepository,
            JobRepository jobRepository,
            TaskRepository taskRepository,
            TaskMetricsService taskMetricsService
    ) {
        this.workerRepository = workerRepository;
        this.jobRepository = jobRepository;
        this.taskRepository = taskRepository;
        this.taskMetricsService = taskMetricsService;
    }

    public DashboardResponse getDashboard() {

        DashboardResponse response = new DashboardResponse();

        response.setTotalWorkers(
                workerRepository.count()
        );

        response.setStartingWorkers(
                workerRepository.countByStatus("STARTING")
        );

        response.setIdleWorkers(
                workerRepository.countByStatus("IDLE")
        );

        response.setBusyWorkers(
                workerRepository.countByStatus("BUSY")
        );

        response.setOfflineWorkers(
                workerRepository.countByStatus("OFFLINE")
        );

        response.setTotalJobs(
                jobRepository.count()
        );

        response.setPendingJobs(
                jobRepository.countByStatus("PENDING")
        );

        response.setRunningJobs(
                jobRepository.countByStatus("RUNNING")
        );

        response.setCompletedJobs(
                jobRepository.countByStatus("COMPLETED")
        );

        response.setFailedJobs(
                jobRepository.countByStatus("FAILED")
        );

        response.setTotalTasks(
                taskRepository.count()
        );

        response.setPendingTasks(
                taskRepository.countByStatus("PENDING")
        );

        response.setRunningTasks(
                taskRepository.countByStatus("RUNNING")
        );

        response.setCompletedTasks(
                taskRepository.countByStatus("COMPLETED")
        );

        response.setFailedTasks(
                taskRepository.countByStatus("FAILED")
        );

        java.util.Map<String, Object> metrics = taskMetricsService.getTaskMetrics();
        response.setQueueSize(((Number) metrics.get("queueSize")).longValue());
        response.setThroughputPerMinute(((Number) metrics.get("throughputPerMinute")).doubleValue());
        response.setAvgExecutionTimeMs(((Number) metrics.get("avgExecutionTimeMs")).doubleValue());
        response.setRetryRate(((Number) metrics.get("retryRate")).doubleValue());

        return response;
    }
}