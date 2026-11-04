package org.example.backend.service;

import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskAttemptRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
public class TaskMetricsService {
    private final TaskRepository taskRepository;
    private final TaskAttemptRepository taskAttemptRepository;

    public TaskMetricsService(TaskRepository taskRepository, TaskAttemptRepository taskAttemptRepository) {
        this.taskRepository = taskRepository;
        this.taskAttemptRepository = taskAttemptRepository;
    }

    public Map<String, Object> getTaskMetrics() {
        Map<String, Object> metrics = new HashMap<>();
        
        long pending = taskRepository.countByStatus("PENDING");
        long assigned = taskRepository.countByStatus("ASSIGNED");
        long retrying = taskRepository.countByStatus("RETRYING");
        metrics.put("queueSize", pending + assigned + retrying);
        
        LocalDateTime tenMinutesAgo = LocalDateTime.now().minusMinutes(10);
        long completedInLast10Min = taskRepository.countByStatusAndUpdatedAtAfter("COMPLETED", tenMinutesAgo);
        metrics.put("throughputPerMinute", completedInLast10Min / 10.0);
        
        Double avgEx = taskAttemptRepository.findAverageExecutionTimeSeconds();
        metrics.put("avgExecutionTimeMs", avgEx != null ? avgEx * 1000.0 : 0.0);
        
        long totalCompleted = taskRepository.countByStatus("COMPLETED");
        long totalFailed = taskRepository.countByStatus("FAILED");
        long totalTasks = taskRepository.count();
        long totalRetried = taskRepository.countByRetryCountGreaterThan(0);
        
        double retryRate = totalTasks > 0 ? (totalRetried * 100.0 / totalTasks) : 0;
        
        metrics.put("retryRate", retryRate);
        metrics.put("totalCompleted", totalCompleted);
        metrics.put("totalFailed", totalFailed);
        metrics.put("totalRetried", totalRetried);
        
        return metrics;
    }
}
