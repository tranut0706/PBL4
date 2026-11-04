package org.example.backend;

import org.example.backend.dto.TaskRequest;
import org.example.backend.entity.Task;
import org.example.backend.entity.TaskAttempt;
import org.example.backend.repository.TaskAttemptRepository;
import org.example.backend.repository.TaskRepository;
import org.example.backend.service.TaskService;
import org.example.core.queue.TaskQueue;
import org.junit.jupiter.api.Test;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CancelPendingTaskTest extends AbstractIntegrationTest {

    private static final Logger log = LoggerFactory.getLogger(CancelPendingTaskTest.class);

    @Autowired
    private TaskService taskService;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private TaskAttemptRepository taskAttemptRepository;

    @Autowired
    private TaskQueue taskQueue;

    @Test
    void testCancelPendingTaskRemovesFromQueueAndPreventsDispatch() {
        // 1. Tạo task mới khi chưa có worker nào kết nối
        TaskRequest request = new TaskRequest();
        request.setType("CPU");
        request.setPayload("1000");
        Task createdTask = taskService.createTask(request, true);
        String taskId = createdTask.getTaskId();

        log.info("Created pending task: {}", taskId);
        assertTrue(taskQueue.containsTask(taskId), "Task phải nằm trong taskQueue sau khi tạo");

        // 2. Hủy task khi đang PENDING
        boolean cancelled = taskService.cancelTask(taskId);
        assertTrue(cancelled, "cancelTask phải trả về true");

        // 3. Task PHẢI bị xóa khỏi TaskQueue (hiện tại BUG: vẫn nằm trong queue)
        assertFalse(taskQueue.containsTask(taskId), "Task phải bị loại khỏi TaskQueue sau khi hủy");

        // 4. Trạng thái task trong DB phải là CANCELLED (hiện tại BUG: đặt là FAILED)
        Task updatedDbTask = taskRepository.findByTaskId(taskId).orElseThrow();
        assertEquals("CANCELLED", updatedDbTask.getStatus(), "Trạng thái task trong DB phải là CANCELLED");

        // 5. Không có TaskAttempt nào được tạo
        List<TaskAttempt> attempts = taskAttemptRepository.findByTask(updatedDbTask);
        assertTrue(attempts.isEmpty(), "Không được có TaskAttempt nào được tạo cho task đã bị hủy");
    }
}
