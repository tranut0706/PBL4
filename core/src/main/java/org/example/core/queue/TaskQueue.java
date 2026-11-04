package org.example.core.queue;

import org.example.core.model.Task;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.PriorityBlockingQueue;

@Component
public class TaskQueue {

    private static final Logger log = LoggerFactory.getLogger(TaskQueue.class);

    private final BlockingQueue<Task> queue;
    private final Set<String> queuedTaskIds;

    public TaskQueue() {
        this.queue = new PriorityBlockingQueue<>();
        this.queuedTaskIds = ConcurrentHashMap.newKeySet();
    }

    public void submit(Task task) {
        if (!queuedTaskIds.add(task.getId())) {
            return;
        }

        if (!queue.offer(task)) {
            queuedTaskIds.remove(task.getId());
            return;
        }

        log.info("[QUEUE] Task đã được thêm vào hàng đợi: {}", task.getId());
    }

    public Task take() throws InterruptedException {
        Task task = queue.take();
        queuedTaskIds.remove(task.getId());
        return task;
    }

    public boolean remove(String taskId) {
        if (taskId == null) {
            return false;
        }
        queuedTaskIds.remove(taskId);
        boolean removedFromQueue = queue.removeIf(task -> taskId.equals(task.getId()));
        if (removedFromQueue) {
            log.info("[QUEUE] Task đã được xóa khỏi hàng đợi: {}", taskId);
        }
        return removedFromQueue;
    }

    public int size() {
        return queue.size();
    }

    public boolean containsTask(String taskId) {
        if (taskId == null) {
            return false;
        }
        return queuedTaskIds.contains(taskId) || queue.stream().anyMatch(task -> taskId.equals(task.getId()));
    }

    public List<Task> drainTasks() {
        List<Task> tasks = new ArrayList<>();
        queue.drainTo(tasks);
        tasks.forEach(task -> queuedTaskIds.remove(task.getId()));
        return tasks;
    }
}
