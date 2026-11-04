package org.example.backend;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskAttempt;
import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.WorkerRepository;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotNull;

class TaskAttemptPersistenceTest extends AbstractIntegrationTest {

    private static final Logger log = LoggerFactory.getLogger(TaskAttemptPersistenceTest.class);

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private WorkerRepository workerRepository;

    @Autowired
    private TaskAttemptRepository taskAttemptRepository;

    @Test
    void saveTaskAttempt() {
        String suffix = UUID.randomUUID().toString();

        Task task = new Task();
        task.setTaskId("TASK-TEST-" + suffix);
        task.setType("CPU");
        task.setStatus("PENDING");
        Task savedTask = taskRepository.saveAndFlush(task);

        Worker worker = new Worker();
        worker.setWorkerId("worker-test-" + suffix);
        worker.setWeight(1);
        worker.setStatus("IDLE");
        worker.setCpuUsage(0.0);
        worker.setMemoryUsage(0.0);
        worker.setCpuCores(1);
        Worker savedWorker = workerRepository.saveAndFlush(worker);

        TaskAttempt attempt = new TaskAttempt();
        attempt.setTask(savedTask);
        attempt.setWorker(savedWorker);
        attempt.setAttemptNumber(2);
        attempt.setStatus("ASSIGNED");

        TaskAttempt savedAttempt = taskAttemptRepository.save(attempt);

        assertNotNull(savedAttempt.getId());
        log.info("[TEST] TaskAttempt saved successfully with id: {}", savedAttempt.getId());
    }
}
