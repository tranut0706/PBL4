package org.example.backend.controller;

import org.example.backend.entity.TaskResult;
import org.example.backend.service.TaskResultService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/task-results")
public class TaskResultController {

    private final TaskResultService taskResultService;

    public TaskResultController(TaskResultService taskResultService) {
        this.taskResultService = taskResultService;
    }

    @GetMapping
    public List<TaskResult> getAllResults() {
        return taskResultService.getAllResults();
    }

    @GetMapping("/status/{status}")
    public List<TaskResult> getResultsByStatus(
            @PathVariable String status
    ) {
        return taskResultService.getResultsByStatus(status);
    }

    @GetMapping("/task/{taskId}")
    public List<TaskResult> getResultsByTask(
            @PathVariable String taskId
    ) {
        return taskResultService.getResultsByTaskId(taskId);
    }
}