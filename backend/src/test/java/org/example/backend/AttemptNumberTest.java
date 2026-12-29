package org.example.backend;

import org.example.backend.entity.Task;
import org.example.backend.entity.TaskAttempt;
import org.example.backend.entity.Worker;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.WorkerRepository;
import org.example.backend.service.StrategyManager;
import org.example.backend.service.SystemLogService;
import org.example.backend.service.WebSocketNotificationService;
import org.example.core.queue.TaskQueue;
import org.example.core.registry.TaskAssignmentRegistry;
import org.example.core.registry.TaskAttemptRegistry;
import org.example.core.registry.WorkerRegistry;
import org.example.core.scheduler.SchedulerTaskDispatcher;
import org.example.network.connection.WorkerConnection;
import org.example.network.protocol.Message;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Socket;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class AttemptNumberTest extends AbstractIntegrationTest {

    private static final Logger log = LoggerFactory.getLogger(AttemptNumberTest.class);

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private WorkerRepository workerRepository;

    @Autowired
    private TaskAttemptRepository taskAttemptRepository;

    @Autowired
    private StrategyManager strategyManager;

    @Autowired
    private WebSocketNotificationService webSocketNotificationService;

    @Autowired
    private SystemLogService systemLogService;

    static class DummySocket extends Socket {
        @Override
        public InputStream getInputStream() {
            return new ByteArrayInputStream(new byte[0]);
        }

        @Override
        public OutputStream getOutputStream() {
            return new ByteArrayOutputStream();
        }
    }

    static class DummyWorkerConnection extends WorkerConnection {
        public DummyWorkerConnection(String workerId) throws IOException {
            super(new DummySocket(), workerId);
        }

        @Override
        public synchronized void send(Message message) {
            // no-op
        }
    }

    static class FailingWorkerConnection extends WorkerConnection {
        public FailingWorkerConnection(String workerId) throws IOException {
            super(new DummySocket(), workerId);
        }

        @Override
        public synchronized void send(Message message) {
            throw new RuntimeException("Simulated socket connection failure");
        }
    }

    @Test
    void testAttemptNumberCalculatedFromDatabaseAfterRestart() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String taskId = "TASK-" + suffix;
        String workerId = "worker-" + suffix;

        // 1. Tạo task trong DB
        Task task = new Task();
        task.setTaskId(taskId);
        task.setType("CPU");
        task.setStatus("PENDING");
        task = taskRepository.saveAndFlush(task);

        // 2. Tạo worker trong DB
        Worker worker = new Worker();
        worker.setWorkerId(workerId);
        worker.setWeight(1);
        worker.setStatus("IDLE");
        worker.setCpuUsage(0.0);
        worker.setMemoryUsage(0.0);
        worker.setCpuCores(2);
        worker.setApproved(true);
        worker = workerRepository.saveAndFlush(worker);

        // 3. Giả lập attempt 1 đã tồn tại trong DB (trước khi server restart)
        TaskAttempt attempt1 = new TaskAttempt();
        attempt1.setTask(task);
        attempt1.setWorker(worker);
        attempt1.setAttemptNumber(1);
        attempt1.setStatus("FAILED");
        taskAttemptRepository.saveAndFlush(attempt1);

        // 4. Chuẩn bị Dispatcher độc lập với queue riêng và AttemptRegistry rỗng (mô phỏng RAM bị reset sau restart)
        TaskQueue isolatedQueue = new TaskQueue();
        WorkerRegistry workerRegistry = new WorkerRegistry();
        WorkerConnection dummyConn = new DummyWorkerConnection(workerId);
        workerRegistry.register(workerId, dummyConn, 1);
        workerRegistry.getWorker(workerId).setApproved(true);
        workerRegistry.getWorker(workerId).updateHeartbeat();

        TaskAssignmentRegistry assignmentRegistry = new TaskAssignmentRegistry();
        TaskAttemptRegistry emptyAttemptRegistry = new TaskAttemptRegistry(); // RỖNG hoàn toàn sau restart!

        strategyManager.setStrategy("Round Robin");

        SchedulerTaskDispatcher dispatcher = new SchedulerTaskDispatcher(
                strategyManager,
                webSocketNotificationService,
                systemLogService,
                isolatedQueue,
                workerRegistry,
                assignmentRegistry,
                emptyAttemptRegistry,
                taskRepository,
                workerRepository,
                taskAttemptRepository
        );

        // Đưa task vào queue để dispatcher giao
        org.example.core.model.Task coreTask = org.example.backend.mapper.TaskMapper.toCoreTask(task);
        isolatedQueue.submit(coreTask);

        dispatcher.start();

        // Đợi dispatcher xử lý
        Thread.sleep(1000);

        // 5. Kiểm tra: Attempt 2 PHẢI được tạo trong DB thành công (không bị lỗi trùng attempt 1)
        List<TaskAttempt> attempts = taskAttemptRepository.findByTask(task);
        log.info("Total attempts in DB: {}", attempts.size());
        for (TaskAttempt a : attempts) {
            log.info("Found attempt in DB: number={}, status={}", a.getAttemptNumber(), a.getStatus());
        }

        assertEquals(2, attempts.size(), "Phải có đúng 2 attempts trong DB sau khi giao task");
        boolean hasAttempt2 = attempts.stream().anyMatch(a -> a.getAttemptNumber() == 2);
        assertTrue(hasAttempt2, "Phải có attempt số 2 trong DB");
    }

    @Test
    void testSocketSendFailureDoesNotIncreaseActiveTasksAndRequeues() throws Exception {
        String suffix = UUID.randomUUID().toString();
        String taskId = "TASK-FAIL-" + suffix;
        String workerId = "worker-fail-" + suffix;

        Task task = new Task();
        task.setTaskId(taskId);
        task.setType("CPU");
        task.setStatus("PENDING");
        task = taskRepository.saveAndFlush(task);

        Worker worker = new Worker();
        worker.setWorkerId(workerId);
        worker.setWeight(1);
        worker.setStatus("IDLE");
        worker.setCpuUsage(0.0);
        worker.setMemoryUsage(0.0);
        worker.setCpuCores(2);
        worker.setApproved(true);
        worker = workerRepository.saveAndFlush(worker);

        TaskQueue isolatedQueue = new TaskQueue();
        WorkerRegistry workerRegistry = new WorkerRegistry();
        WorkerConnection failingConn = new FailingWorkerConnection(workerId);
        workerRegistry.register(workerId, failingConn, 1);
        var registeredWorker = workerRegistry.getWorker(workerId);
        registeredWorker.setApproved(true);
        registeredWorker.updateHeartbeat();

        TaskAssignmentRegistry assignmentRegistry = new TaskAssignmentRegistry();
        TaskAttemptRegistry attemptRegistry = new TaskAttemptRegistry();

        strategyManager.setStrategy("Round Robin");

        SchedulerTaskDispatcher dispatcher = new SchedulerTaskDispatcher(
                strategyManager,
                webSocketNotificationService,
                systemLogService,
                isolatedQueue,
                workerRegistry,
                assignmentRegistry,
                attemptRegistry,
                taskRepository,
                workerRepository,
                taskAttemptRepository
        );

        org.example.core.model.Task coreTask = org.example.backend.mapper.TaskMapper.toCoreTask(task);
        isolatedQueue.submit(coreTask);

        dispatcher.start();
        Thread.sleep(1000);

        assertFalse(workerRegistry.contains(workerId), "Worker lỗi gửi socket phải bị xóa khỏi registry");
        assertEquals(0, registeredWorker.getActiveTasks(), "activeTasks của worker không được tăng khi gửi socket lỗi");
        assertFalse(assignmentRegistry.contains(taskId), "Task không được giữ trong assignmentRegistry khi gửi lỗi");
        assertTrue(isolatedQueue.containsTask(taskId), "Task phải được đưa lại vào hàng đợi để retry");
        List<TaskAttempt> attempts = taskAttemptRepository.findByTask(task);
        assertEquals(1, attempts.size(), "Phải ghi nhận attempt thất bại trong DB");
        assertEquals("FAILED", attempts.get(0).getStatus(), "Attempt bị lỗi gửi socket phải có trạng thái FAILED");
    }
}
