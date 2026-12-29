package org.example.backend.repository;

import org.example.backend.entity.Task;
import org.example.backend.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<Task, Long> {

    Optional<Task> findByTaskId(String taskId);

    boolean existsByTaskId(String taskId);

    List<Task> findAllByOrderByCreatedAtDesc();

    List<Task> findByJob(Job job);

    List<Task> findByJob_Id(Long jobId);

    List<Task> findByStatus(String status);

    long countByStatus(String status);

    long countByRetryCountGreaterThan(int count);

    long countByStatusAndUpdatedAtAfter(String status, java.time.LocalDateTime after);

    long countByStatusAndUpdatedAtBetween(String status, java.time.LocalDateTime start, java.time.LocalDateTime end);
}