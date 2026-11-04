package org.example.core.processor;

import org.example.core.model.Task;

import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;

public class WorkerTaskQueue {
    private final BlockingQueue<Task> queue;

    public WorkerTaskQueue() {
        queue = new LinkedBlockingQueue<>();

    }

    public void submit(Task task) {
        queue.offer(task);
        System.out.println(
                "[WORKER QUEUE] đã thêm task: "
                        + task.getId()
        );
    }
    public Task take()
            throws InterruptedException {

        return queue.take();
    }


    public int size() {

        return queue.size();
    }
}
