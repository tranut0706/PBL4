package org.example.core.processor;

import org.example.core.model.Task;

public class WorkerTaskDispatcher {

    private final WorkerTaskQueue queue;

    private final WorkerTaskExecutor executor;


    private Thread dispatcherThread;

    public WorkerTaskDispatcher(
            WorkerTaskQueue queue,
            WorkerTaskExecutor executor
    ) {
        this.queue = queue;
        this.executor = executor;
    }

    public void start() {
        dispatcherThread =
                new Thread(
                        () -> {
                            while (!Thread.currentThread().isInterrupted()) {
                                try {
                                    Task task = queue.take();
                                    System.out.println("[DISPATCHER] Picked task: " + task.getId());
                                    executor.submit(task);
                                } catch (InterruptedException e) {
                                    Thread.currentThread().interrupt();
                                    break;
                                }
                            }
                        },
                        "worker-task-dispatcher"
                );
        dispatcherThread.start();
    }

    public void stop() {
        if (dispatcherThread != null) {
            dispatcherThread.interrupt();
        }
    }
}
