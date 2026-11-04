package org.example.backend.controller;

import org.example.backend.service.TaskMetricsService;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/metrics")
@CrossOrigin(origins = "*")
public class TaskMetricsController {
    
    private final TaskMetricsService taskMetricsService;
    
    public TaskMetricsController(TaskMetricsService taskMetricsService) {
        this.taskMetricsService = taskMetricsService;
    }
    
    @GetMapping("/tasks")
    public Map<String, Object> getTasks() {
        return taskMetricsService.getTaskMetrics();
    }
}
