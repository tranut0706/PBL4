package org.example.backend.repository;

import org.example.backend.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobRepository extends JpaRepository<Job, Long> {

    Optional<Job> findByJobId(String jobId);

    List<Job> findByStatus(String status);

    boolean existsByJobId(String jobId);

    long countByStatus(String status);
}