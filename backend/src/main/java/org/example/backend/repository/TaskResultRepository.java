package org.example.backend.repository;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface TaskResultRepository extends JpaRepository<TaskResult, Long> {

    List<TaskResult> findByTask(Task task);

    void deleteByTask(Task task);

    List<TaskResult> findByStatus(String status);

    @Modifying
    @Transactional
    @Query("UPDATE TaskResult tr SET tr.worker = null WHERE tr.worker.id = :workerId")
    void disassociateWorkerById(@Param("workerId") Long workerId);
}