package org.example.backend.service;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskResult;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskResultService {

    private final TaskResultRepository taskResultRepository;
    private final TaskRepository taskRepository;

    public TaskResultService(TaskResultRepository taskResultRepository,
                             TaskRepository taskRepository) {
        this.taskResultRepository = taskResultRepository;
        this.taskRepository = taskRepository;
    }

    public List<TaskResult> getAllResults() {
        return taskResultRepository.findAll();
    }

    public List<TaskResult> getResultsByTask(Task task) {
        return taskResultRepository.findByTask(task);
    }

    public List<TaskResult> getResultsByStatus(String status) {
        return taskResultRepository.findByStatus(status);
    }

    public TaskResult saveResult(TaskResult result) {
        return taskResultRepository.save(result);
    }

    public void deleteResult(Long id) {
        taskResultRepository.deleteById(id);
    }

    public List<TaskResult> getResultsByTaskId(String taskId) {

        Task task = taskRepository.findByTaskId(taskId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Task not found: " + taskId
                        )
                );

        return taskResultRepository.findByTask(task);
    }
}