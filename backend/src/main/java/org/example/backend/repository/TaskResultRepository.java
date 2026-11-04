package org.example.backend.repository;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaskResultRepository extends JpaRepository<TaskResult, Long> {

    List<TaskResult> findByTask(Task task);

    void deleteByTask(Task task);

    List<TaskResult> findByStatus(String status);
}