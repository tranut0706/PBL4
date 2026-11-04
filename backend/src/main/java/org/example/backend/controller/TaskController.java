package org.example.backend.controller;

import org.example.backend.dto.TaskRequest;
import org.example.backend.entity.Task;
import org.example.backend.service.TaskService;
import org.example.backend.service.WebSocketNotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskService taskService;
    private final WebSocketNotificationService notificationService;

    public TaskController(TaskService taskService, WebSocketNotificationService notificationService) {
        this.taskService = taskService;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Task> getAllTasks() {
        return taskService.getAllTasks();
    }

    @GetMapping("/{taskId}")
    public Task getTaskById(@PathVariable String taskId) {
        return taskService.getTaskByTaskId(taskId);
    }

    @GetMapping("/status/{status}")
    public List<Task> getTasksByStatus(
            @PathVariable String status
    ) {
        return taskService.getTasksByStatus(status);
    }

    @PostMapping
    public Task createTask(@RequestBody TaskRequest request) {
        if (!"CPU".equalsIgnoreCase(request.getType()) && !"IO".equalsIgnoreCase(request.getType()) && !"FAIL".equalsIgnoreCase(request.getType())) {
            throw new IllegalArgumentException("Invalid task type. Only CPU, IO, and FAIL are supported.");
        }
        Task task = taskService.createTask(request);
        notificationService.notifyTaskUpdate();
        notificationService.notifyDashboardUpdate();
        return task;
    }

    @PostMapping("/{taskId}/cancel")
    public org.springframework.http.ResponseEntity<String> cancelTask(@PathVariable String taskId) {
        boolean cancelled = taskService.cancelTask(taskId);
        notificationService.notifyTaskUpdate();
        notificationService.notifyDashboardUpdate();
        if (cancelled) {
            return org.springframework.http.ResponseEntity.ok("Task cancelled successfully");
        } else {
            return org.springframework.http.ResponseEntity.badRequest().body("Could not cancel task or task already finished");
        }
    }

    @DeleteMapping("/{id}")
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
        notificationService.notifyTaskUpdate();
        notificationService.notifyDashboardUpdate();
    }
}