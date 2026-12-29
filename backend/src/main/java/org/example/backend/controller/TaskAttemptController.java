package org.example.backend.controller;

import org.example.backend.entity.TaskAttempt;
import org.example.backend.service.TaskAttemptService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/task-attempts")
public class TaskAttemptController {

    private final TaskAttemptService taskAttemptService;

    public TaskAttemptController(TaskAttemptService taskAttemptService) {
        this.taskAttemptService = taskAttemptService;
    }

    @GetMapping
    public List<TaskAttempt> getAllAttempts() {
        return taskAttemptService.getAllAttempts();
    }

    @GetMapping("/status/{status}")
    public List<TaskAttempt> getAttemptsByStatus(
            @PathVariable String status
    ) {
        return taskAttemptService.getAttemptsByStatus(status);
    }

    @GetMapping("/task/{taskId}")
    public List<TaskAttempt> getAttemptsByTask(
            @PathVariable String taskId
    ) {
        return taskAttemptService.getAttemptsByTaskId(taskId);
    }

    @GetMapping("/worker/{workerId}")
    public List<TaskAttempt> getAttemptsByWorker(
            @PathVariable String workerId
    ) {
        return taskAttemptService.getAttemptsByWorkerId(workerId);
    }
}