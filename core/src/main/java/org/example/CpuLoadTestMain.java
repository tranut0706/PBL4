package org.example;

public class CpuLoadTestMain {

    public static void main(String[] args)
            throws InterruptedException {

        int numberOfThreads =
                Runtime.getRuntime().availableProcessors();

        System.out.println(
                "======================================"
        );

        System.out.println(
                "[CPU TEST] Starting CPU load"
        );

        System.out.println(
                "[CPU TEST] Threads = "
                        + numberOfThreads
        );

        System.out.println(
                "======================================"
        );

        for (int i = 0; i < numberOfThreads; i++) {

            Thread thread =
                    new Thread(() -> {

                        while (true) {

                            double result = 0;

                            for (int j = 0; j < 10_000_000; j++) {
                                result += Math.sqrt(j);
                            }

                        }

                    });

            thread.start();
        }

        Thread.currentThread().join();
    }
}