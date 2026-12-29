package org.example.backend.repository;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskAttempt;
import org.example.backend.entity.Worker;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
public interface TaskAttemptRepository
        extends JpaRepository<TaskAttempt, Long> {

    List<TaskAttempt> findByTask(Task task);

    void deleteByTask(Task task);

    Optional<TaskAttempt> findByTaskAndAttemptNumber(
            Task task,
            Integer attemptNumber
    );

    List<TaskAttempt> findByStatus(String status);

    List<TaskAttempt> findByTaskAndWorker(
            Task task,
            Worker worker
    );

    List<TaskAttempt> findByWorkerOrderByCreatedAtDesc(
            Worker worker
    );


    Optional<TaskAttempt> findTopByTaskOrderByAttemptNumberDesc(
            Task task
    );

    @Query("SELECT AVG(TIMESTAMPDIFF(SECOND, ta.startedAt, ta.completedAt)) FROM TaskAttempt ta WHERE ta.status = 'COMPLETED' AND ta.startedAt IS NOT NULL AND ta.completedAt IS NOT NULL")
    Double findAverageExecutionTimeSeconds();

    long countByStatusAndCompletedAtAfter(String status, java.time.LocalDateTime after);

    @Modifying
    @Transactional
    @Query("UPDATE TaskAttempt ta SET ta.worker = null WHERE ta.worker.id = :workerId")
    void disassociateWorkerById(@Param("workerId") Long workerId);
}