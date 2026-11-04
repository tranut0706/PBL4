package org.example.core.queue;

import org.example.core.model.Task;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.PriorityBlockingQueue;

@Component
public class TaskQueue {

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

        System.out.println(
                "[QUEUE] Task đã được thêm vào hàng đợi: "
                        + task.getId()
        );
    }

    public Task take() throws InterruptedException {
        Task task = queue.take();
        queuedTaskIds.remove(task.getId());
        return task;
    }

    public int size() {
        return queue.size();
    }

    public boolean containsTask(String taskId) {
        return queue.stream().anyMatch(task -> task.getId().equals(taskId));
    }

    public List<Task> drainTasks() {

        List<Task> tasks = new ArrayList<>();

        queue.drainTo(tasks);
        tasks.forEach(task -> queuedTaskIds.remove(task.getId()));

        return tasks;
    }
}