package org.example.worker;

import org.example.network.client.WorkerClient;

public class WorkerMain {

    public static void main(String[] args) throws Exception {

        String workerId = System.getenv().getOrDefault(
                "WORKER_ID",
                "worker-" + java.net.InetAddress.getLocalHost().getHostName()
        );
        int weight = 1;
        String schedulerHost = "localhost";
        int schedulerPort = 9000;
        int concurrency = Math.max(2, Runtime.getRuntime().availableProcessors());

        if (args.length >= 1) {
            workerId = args[0];
        }

        if (args.length >= 2) {
            weight = Integer.parseInt(args[1]);
        }

        if (args.length >= 3) {
            schedulerHost = args[2];
        }

        if (args.length >= 4) {
            schedulerPort = Integer.parseInt(args[3]);
        }

        if (args.length >= 5) {
            concurrency = Integer.parseInt(args[4]);
        }

        System.out.println("======================================");
        System.out.println("        WORKER STARTING");
        System.out.println("======================================");

        System.out.println("[WORKER] ID: " + workerId);
        System.out.println("[WORKER] Weight: " + weight);
        System.out.println("[WORKER] Scheduler Host: " + schedulerHost);
        System.out.println("[WORKER] Scheduler Port: " + schedulerPort);
        System.out.println("[WORKER] Concurrency (CPU Cores): " + concurrency);
        int retryInterval = 3000;
        final int MAX_RETRY_INTERVAL = 10000;

        while (true) {
            System.out.println("[WORKER] Kết nối đến Scheduler tại " + schedulerHost + ":" + schedulerPort + "...");
            WorkerClient worker = null;
            try {
                worker = new WorkerClient(
                                workerId,
                                schedulerHost,
                                schedulerPort,
                                weight,
                                concurrency
                        );

                worker.start();

                System.out.println("[WORKER] Đang chạy...");
                retryInterval = 3000;
            } catch (Exception e) {
                System.out.println("[WORKER] Lỗi khi kết nối đến Scheduler: " + e.getMessage());
            } finally {
                if (worker != null) {
                    worker.shutdown();
                }
            }

            System.out.println("[WORKER] Đang chờ " + (retryInterval / 1000) + " giây trước khi thử kết nối lại...");
            Thread.sleep(retryInterval);

            retryInterval = Math.min(retryInterval + 2000, MAX_RETRY_INTERVAL);
        }
    }
}