package org.example.backend;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskResult;
import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotNull;

class TaskResultPersistenceTest extends AbstractIntegrationTest {

    private static final Logger log = LoggerFactory.getLogger(TaskResultPersistenceTest.class);

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private WorkerRepository workerRepository;

    @Autowired
    private TaskResultRepository taskResultRepository;

    @Test
    void saveTaskResult() {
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

        TaskResult result = new TaskResult();
        result.setTask(savedTask);
        result.setWorker(savedWorker);
        result.setStatus("COMPLETED");
        result.setResult("Task executed successfully");
        result.setErrorMessage(null);

        TaskResult savedResult = taskResultRepository.save(result);

        assertNotNull(savedResult.getId());
        log.info("[TEST] TaskResult saved successfully with id: {}", savedResult.getId());
        log.info("[TEST] TASK = {}", savedResult.getTask().getTaskId());
        log.info("[TEST] WORKER = {}", savedResult.getWorker().getWorkerId());
        log.info("[TEST] STATUS = {}", savedResult.getStatus());
        log.info("[TEST] RESULT = {}", savedResult.getResult());
    }
}
