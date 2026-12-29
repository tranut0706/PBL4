package org.example.backend.repository;

import org.example.backend.entity.WorkerProcessLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkerProcessLogRepository extends JpaRepository<WorkerProcessLog, Long> {
    List<WorkerProcessLog> findTop500ByWorkerIdOrderByTimestampDesc(String workerId);
}
