package org.example.core.processor;

import org.example.core.model.Task;
import org.example.core.model.TaskStatus;

import java.util.concurrent.*;

public class TaskProcessor {

    private final TaskResultListener listener;
    private final JobExecutor cpuJobExecutor;
    private final JobExecutor ioJobExecutor;
    private final ExecutorService taskRunners;

    public TaskProcessor(
            TaskResultListener listener
    ) {
        this.listener = listener;
        this.cpuJobExecutor = new CpuJobExecutor();
        this.ioJobExecutor = new IoJobExecutor();
        this.taskRunners = Executors.newCachedThreadPool();
    }

    public void process(Task task) {

        System.out.println(
                "[PROCESSOR] Bắt đầu xử lý task: "
                        + task.getId()
                        + " (timeout=" + task.getTimeoutSeconds() + "s)"
        );

        task.setStatus(
                TaskStatus.RUNNING
        );

        long timeoutSeconds = task.getTimeoutSeconds() > 0 ? task.getTimeoutSeconds() : 60;

        Future<String> future = taskRunners.submit(() -> {
            if ("CPU".equalsIgnoreCase(task.getType())) {
                return cpuJobExecutor.execute(task);
            } else if ("IO".equalsIgnoreCase(task.getType())) {
                return ioJobExecutor.execute(task);
            } else if ("FAIL".equalsIgnoreCase(task.getType())) {
                throw new RuntimeException("FORCED_TEST_FAILURE");
            } else {
                Thread.sleep(3000);
                return "{\"result\": \"không biết loại task\"}";
            }
        });

        try {
            String executionResult = future.get(timeoutSeconds, TimeUnit.SECONDS);

            task.setStatus(
                    TaskStatus.COMPLETED
            );

            System.out.println(
                    "[PROCESSOR] hoàn thành task: "
                            + task.getId()
            );

            listener.onCompleted(task, executionResult);

        } catch (TimeoutException e) {
            future.cancel(true);
            task.setStatus(TaskStatus.FAILED);
            System.out.println("[PROCESSOR] Task " + task.getId() + " bị TIMEOUT sau " + timeoutSeconds + "s");
            listener.onFailed(task, "EXECUTION_TIMEOUT: Quá thời gian quy định (" + timeoutSeconds + "s)");

        } catch (InterruptedException e) {
            future.cancel(true);
            Thread.currentThread().interrupt();
            task.setStatus(TaskStatus.FAILED);
            System.out.println("[PROCESSOR] Task " + task.getId() + " bị HỦY/INTERRUPTED");
            listener.onFailed(task, "TASK_CANCELLED_BY_USER");

        } catch (ExecutionException e) {
            task.setStatus(TaskStatus.FAILED);
            Throwable cause = e.getCause() != null ? e.getCause() : e;
            String errorMsg = cause.getMessage() != null ? cause.getMessage() : cause.toString();
            System.out.println("[PROCESSOR] Task " + task.getId() + " thất bại: " + errorMsg);
            listener.onFailed(task, "EXECUTION_ERROR: " + errorMsg);

        } catch (Exception e) {
            task.setStatus(TaskStatus.FAILED);
            listener.onFailed(task, "EXECUTION_ERROR: " + e.getMessage());
        }
    }

    public void shutdown() {
        taskRunners.shutdownNow();
    }
}
