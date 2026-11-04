package org.example.backend;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskResult;
import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskResultRepository;
import org.example.backend.repository.WorkerRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
class TaskResultPersistenceTest {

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

        // 3. Tạo TaskResult
        TaskResult result =
                new TaskResult();

        result.setTask(savedTask);
        result.setWorker(savedWorker);
        result.setStatus("COMPLETED");
        result.setResult("Task executed successfully");
        result.setErrorMessage(null);

        // 4. Lưu vào database
        TaskResult savedResult =
                taskResultRepository.save(result);

        // 5. Kiểm tra ID
        assertNotNull(savedResult.getId());

        System.out.println("[TEST] TaskResult saved successfully");
        System.out.println("[TEST] ID = " + savedResult.getId());
        System.out.println("[TEST] TASK = " + savedResult.getTask().getTaskId());
        System.out.println("[TEST] WORKER = " + savedResult.getWorker().getWorkerId());
        System.out.println("[TEST] STATUS = " + savedResult.getStatus());
        System.out.println("[TEST] RESULT = " + savedResult.getResult());
    }
}