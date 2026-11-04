package org.example.backend.service;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskAttempt;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskAttemptService {

    private final TaskAttemptRepository taskAttemptRepository;
    private final TaskRepository taskRepository;

    public TaskAttemptService(TaskAttemptRepository taskAttemptRepository,
                              TaskRepository taskRepository) {
        this.taskAttemptRepository = taskAttemptRepository;
        this.taskRepository = taskRepository;
    }

    public List<TaskAttempt> getAllAttempts() {
        return taskAttemptRepository.findAll();
    }

    public List<TaskAttempt> getAttemptsByTask(Task task) {
        return taskAttemptRepository.findByTask(task);
    }

    public List<TaskAttempt> getAttemptsByStatus(String status) {
        return taskAttemptRepository.findByStatus(status);
    }

    public TaskAttempt saveAttempt(TaskAttempt attempt) {
        return taskAttemptRepository.save(attempt);
    }

    public void deleteAttempt(Long id) {
        taskAttemptRepository.deleteById(id);
    }

    public List<TaskAttempt> getAttemptsByTaskId(String taskId) {

        Task task = taskRepository.findByTaskId(taskId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Task not found: " + taskId
                        )
                );

        return taskAttemptRepository.findByTask(task);
    }
}