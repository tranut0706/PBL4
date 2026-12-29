package org.example.core.processor;

import org.example.core.model.Task;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class WorkerTaskExecutor {

    private final ExecutorService executorService;
    private final TaskProcessor taskProcessor;
    private final int numberOfThreads;
    private final Map<String, Future<?>> activeFutures = new ConcurrentHashMap<>();

    public WorkerTaskExecutor(
            int numberOfThreads,
            TaskResultListener listener
    ) {
        this.numberOfThreads = numberOfThreads;
        this.executorService =
                Executors.newFixedThreadPool(
                        numberOfThreads
                );

        this.taskProcessor =
                new TaskProcessor(
                        listener
                );
    }

    public int getNumberOfThreads() {
        return numberOfThreads;
    }

    public void submit(Task task) {
        Future<?> future = executorService.submit(
                () -> {
                    try {
                        taskProcessor.process(task);
                    } finally {
                        activeFutures.remove(task.getId());
                    }
                }
        );
        activeFutures.put(task.getId(), future);
    }

    public boolean cancelTask(String taskId) {
        Future<?> future = activeFutures.remove(taskId);
        if (future != null) {
            System.out.println("[EXECUTOR] Cancelling running task: " + taskId);
            return future.cancel(true);
        }
        return false;
    }

    public void shutdown() {
        for (Future<?> f : activeFutures.values()) {
            f.cancel(true);
        }
        activeFutures.clear();
        taskProcessor.shutdown();
        executorService.shutdownNow();
    }
}