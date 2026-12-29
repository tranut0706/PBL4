package org.example.network.client;

import org.example.core.health.WorkerHeartbeatService;
import org.example.core.model.Task;
import org.example.core.processor.TaskResultListener;
import org.example.core.processor.WorkerTaskDispatcher;
import org.example.core.processor.WorkerTaskExecutor;
import org.example.core.processor.WorkerTaskQueue;
import org.example.network.protocol.Message;
import org.example.network.protocol.MessageType;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.net.Socket;
import java.util.Base64;

public class WorkerClient {

    private final String workerId;
    private final String host;
    private final int port;
    private final int weight;
    private final long heartbeatIntervalMillis;
    private Socket socket;

    private BufferedReader reader;
    private PrintWriter writer;

    private WorkerHeartbeatService heartbeatService;

    private final WorkerTaskQueue taskQueue;
    private final WorkerTaskExecutor executor;
    private final WorkerTaskDispatcher dispatcher;


    public WorkerClient(
            String workerId,
            String host,
            int port,
            int weight
    ) {
        this(workerId, host, port, weight, Math.max(2, Runtime.getRuntime().availableProcessors()));
    }

    public WorkerClient(
            String workerId,
            String host,
            int port,
            int weight,
            int concurrency
    ) {

        this.workerId = workerId;
        this.host = host;
        this.port = port;
        this.weight = weight;
        this.heartbeatIntervalMillis = readHeartbeatInterval();

        this.taskQueue =
                new WorkerTaskQueue();

        int threadCount = concurrency > 0 ? concurrency : Math.max(2, Runtime.getRuntime().availableProcessors());
        System.out.println("[WORKER] Thread Pool configured: " + threadCount + " workers/threads");

        this.executor =
                new WorkerTaskExecutor(
                        threadCount,

                        new TaskResultListener() {

                            @Override
                            public void onCompleted(
                                    Task task,
                                    String result
                            ) {

                                send(
                                        new Message(
                                                MessageType.RESULT,
                                                task.getId(),
                                                "COMPLETED",
                                                result
                                        )
                                );
                            }


                            @Override
                            public void onFailed(
                                    Task task,
                                    String error
                            ) {

                                send(
                                        new Message(
                                                MessageType.TASK_FAILED,
                                                task.getId(),
                                                error
                                        )
                                );
                            }
                        }
                );

        this.dispatcher =
                new WorkerTaskDispatcher(
                        taskQueue,
                        executor
                );
    }

    public void start()
            throws IOException {

        socket =
                new Socket(
                        host,
                        port
                );

        reader =
                new BufferedReader(
                        new InputStreamReader(
                                socket.getInputStream()
                        )
                );

        writer =
                new PrintWriter(
                        socket.getOutputStream(),
                        true
                );

        forwardLog("[WORKER] ID: " + workerId);
        forwardLog("[WORKER] Weight: " + weight);
        forwardLog("[WORKER] Scheduler Host: " + host);
        forwardLog("[WORKER] Scheduler Port: " + port);
        forwardLog("[WORKER] Concurrency (CPU Cores): " + executor.getNumberOfThreads());
        forwardLog("[WORKER] Connecting to Scheduler at " + host + ":" + port + "...");
        forwardLog("[WORKER] Thread Pool configured: " + executor.getNumberOfThreads() + " workers/threads");
        forwardLog("[WORKER] Connected to Scheduler at " + host + ":" + port);

        dispatcher.start();

        register();

        reportLog("[WORKER] Listening for messages from Scheduler...");

        heartbeatService =
                new WorkerHeartbeatService(
                        workerId,
                        this::send,
                        heartbeatIntervalMillis
                );

        heartbeatService.start();

        listen();
    }

    private static long readHeartbeatInterval() {
        String configured = System.getenv().getOrDefault(
                "WORKER_HEARTBEAT_INTERVAL_MS",
                "2000"
        );
        try {
            long interval = Long.parseLong(configured);
            if (interval <= 0) {
                throw new IllegalArgumentException(
                        "WORKER_HEARTBEAT_INTERVAL_MS must be positive"
                );
            }
            return interval;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(
                    "WORKER_HEARTBEAT_INTERVAL_MS must be a number: " + configured,
                    e
            );
        }
    }

    private void register() {

        Message message =
                new Message(
                        MessageType.REGISTER,
                        workerId,
                        String.valueOf(weight)
                );

        send(message);
    }

    private void listen()
            throws IOException {

        while (true) {

            String raw =
                    reader.readLine();


            if (raw == null) {

                System.out.println(
                        "[WORKER] Connection to Scheduler closed. Reconnecting..."
                );

                shutdown();

                break;
            }

            Message message =
                    Message.parse(raw);


            if (message.getType() != MessageType.HEARTBEAT_ACK) {
                reportLog("[WORKER ← SCHEDULER] " + message);
            }

            handleMessage(message);
        }
    }

    private void handleMessage(
            Message message
    ) {

        switch (message.getType()) {

            case REGISTER_ACK -> {
                boolean approved = message.getData().length > 1 && Boolean.parseBoolean(message.getData(1));
                boolean rejected = message.getData().length > 2 && Boolean.parseBoolean(message.getData(2));
                if (approved) {
                    reportLog("[WORKER] Registered successfully and approved by Admin: " + workerId);
                } else if (rejected) {
                    reportLog("[WORKER] Connected but rejected by Admin: " + workerId);
                } else {
                    reportLog("[WORKER] Registered successfully; waiting for Admin approval: " + workerId);
                }
            }

            case APPROVAL_STATUS -> {
                boolean approved = message.getData().length > 0 && Boolean.parseBoolean(message.getData(0));
                boolean rejected = message.getData().length > 1 && Boolean.parseBoolean(message.getData(1));
                if (approved) {
                    reportLog("[WORKER] Admin approved Worker: " + workerId);
                } else if (rejected) {
                    reportLog("[WORKER] Admin rejected Worker: " + workerId);
                } else {
                    reportLog("[WORKER] Admin unapproved Worker; waiting for approval: " + workerId);
                }
            }

            case TASK -> {

                handleTask(message);
            }

            case CANCEL_TASK -> {
                String taskId = message.getData(0);
                System.out.println("[WORKER] Received CANCEL_TASK for task: " + taskId);
                executor.cancelTask(taskId);
            }

            case HEARTBEAT_ACK -> {
                // Heartbeat ACK is still handled by the protocol, but not logged.
            }

            default -> {

                System.out.println(
                        "[WORKER] Unknown message type: "
                                + message
                );
            }
        }
    }


    private void handleTask(
            Message message
    ) {

        String taskId =
                message.getData(0);

        String taskType =
                message.getData(1);

        String payload =
                message.getData(2);

        int timeoutSeconds = 60;
        if (message.getData().length >= 4) {
            try {
                timeoutSeconds = Integer.parseInt(message.getData(3));
            } catch (Exception ignored) {}
        }

        System.out.println(
                "[WORKER] Task received: "
                        + taskId
                        + " (timeout=" + timeoutSeconds + "s)"
        );

        Task task =
                new Task(
                        taskId,
                        taskType,
                        payload
                );
        task.setTimeoutSeconds(timeoutSeconds);

        send(
                new Message(
                        MessageType.ACK,
                        taskId
                )
        );


        System.out.println(
                "[WORKER] ACK sent for task: "
                        + taskId
        );

        taskQueue.submit(task);

        System.out.println(
                "[WORKER] Task added to queue: "
                        + taskId
        );
    }

    private synchronized void send(Message message) {

        if (writer == null ||
                socket == null ||
                socket.isClosed()) {

            System.out.println(
                    "[WORKER] Cannot send message, connection to Scheduler is closed: "
                            + message
            );

            return;
        }

        try {

            writer.println(
                    message.serialize()
            );

            writer.flush();

            if (message.getType() != MessageType.WORKER_LOG && message.getType() != MessageType.HEARTBEAT) {
                reportLog("[WORKER → SCHEDULER] " + message);
            }

        } catch (Exception e) {

            System.out.println(
                    "[WORKER] Error sending message: "
                            + e.getMessage()
            );
        }
    }

    private synchronized void reportLog(String line) {
        System.out.println(line);
        forwardLog(line);
    }

    private synchronized void forwardLog(String line) {
        if (writer == null || socket == null || socket.isClosed()) return;
        String encoded = Base64.getEncoder().encodeToString(line.getBytes(StandardCharsets.UTF_8));
        writer.println(new Message(MessageType.WORKER_LOG, workerId, encoded).serialize());
        writer.flush();
    }
    public void shutdown() {

        if (heartbeatService != null) {
            heartbeatService.stop();
        }

        if (dispatcher != null) {
            dispatcher.stop();
        }

        executor.shutdown();

        try {
            if (socket != null && !socket.isClosed()) {
                socket.close();
            }
        } catch (IOException e) {
            e.printStackTrace();
        }

        System.out.println(
                "[WORKER] Worker shutdown: " + workerId
        );
    }
}
