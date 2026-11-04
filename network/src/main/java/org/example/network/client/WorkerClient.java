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
import java.net.Socket;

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
        System.out.println("[WORKER] Cấu hình Thread Pool: " + threadCount + " workers/threads");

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

        System.out.println(
                "[WORKER] đã kết nối đến Scheduler tại "
                        + host
                        + ":"
                        + port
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

        dispatcher.start();

        register();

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

        System.out.println(
                "[WORKER] đang lắng nghe các tin nhắn từ Scheduler..."
        );

        while (true) {

            String raw =
                    reader.readLine();


            if (raw == null) {

                System.out.println(
                        "[WORKER] Kết nối đến Scheduler đã bị đóng. Đang thử kết nối lại..."
                );

                shutdown();

                break;
            }

            Message message =
                    Message.parse(raw);


            System.out.println(
                    "[WORKER ← SCHEDULER] "
                            + message
            );

            handleMessage(message);
        }
    }

    private void handleMessage(
            Message message
    ) {

        switch (message.getType()) {

            case REGISTER_ACK -> {

                System.out.println(
                        "[WORKER] đã đăng ký thành công với ID: "
                                + workerId
                );
            }

            case TASK -> {

                handleTask(message);
            }

            case CANCEL_TASK -> {
                String taskId = message.getData(0);
                System.out.println("[WORKER] Nhận lệnh CANCEL_TASK cho task: " + taskId);
                executor.cancelTask(taskId);
            }

            case HEARTBEAT_ACK -> {

                System.out.println(
                        "[WORKER] Heartbeat ACK"
                );
            }

            default -> {

                System.out.println(
                        "[WORKER] Không biết loại tin nhắn: "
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
                "[WORKER] Task đã nhận: "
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
                "[WORKER] ACK đã gửi cho task: "
                        + taskId
        );

        taskQueue.submit(task);

        System.out.println(
                "[WORKER] Task đã được thêm vào hàng đợi: "
                        + taskId
        );
    }

    private synchronized void send(Message message) {

        if (writer == null ||
                socket == null ||
                socket.isClosed()) {

            System.out.println(
                    "[WORKER] Không thể gửi tin nhắn, kết nối đến Scheduler đã bị đóng: "
                            + message
            );

            return;
        }

        try {

            writer.println(
                    message.serialize()
            );

            writer.flush();

            System.out.println(
                    "[WORKER → SCHEDULER] "
                            + message
            );

        } catch (Exception e) {

            System.out.println(
                    "[WORKER] đã xảy ra lỗi khi gửi tin nhắn: "
                            + e.getMessage()
            );
        }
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