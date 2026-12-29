package org.example.backend.repository;

import org.example.backend.entity.SystemLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SystemLogRepository extends JpaRepository<SystemLog, Long> {
    List<SystemLog> findTop200ByOrderByTimestampDesc();
    List<SystemLog> findByLevelOrderByTimestampDesc(String level);
    List<SystemLog> findBySourceOrderByTimestampDesc(String source);
    List<SystemLog> findByMessageContainingIgnoreCaseOrderByTimestampDesc(String keyword);
}
