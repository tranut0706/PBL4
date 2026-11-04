package org.example.core.processor;

import org.example.core.model.Task;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.core.JsonProcessingException;

public class CpuJobExecutor implements JobExecutor {

    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public String execute(Task task) throws Exception {
        System.out.println("[EXECUTOR] CPU job bắt đầu: " + task.getId());
        long startTime = System.currentTimeMillis();

        long limit = 10000000;
        if (task.getPayload() != null && !task.getPayload().isEmpty()) {
            try {
                JsonNode node = mapper.readTree(task.getPayload());
                if (node.has("limit")) {
                    limit = node.get("limit").asLong();
                }
            } catch (JsonProcessingException e) {
                System.out.println("[EXECUTOR] Lỗi khi phân tích payload: " + e.getMessage());
            }
        }

        System.out.println("[EXECUTOR] Đang tìm các số nguyên tố đến " + limit);

        int primeCount = 0;
        if (limit >= 2) primeCount++;

        for (long i = 3; i <= limit; i += 2) {
            if (Thread.currentThread().isInterrupted()) {
                throw new InterruptedException("CPU task interrupted or cancelled");
            }
            if (isPrime(i)) {
                primeCount++;
            }
        }

        long executionTimeMs = System.currentTimeMillis() - startTime;
        System.out.println("[EXECUTOR] CPU job đã hoàn thành: " + task.getId() + " trong " + executionTimeMs + " ms");
        System.out.println("[RESULT] primeCount=" + primeCount);

        return String.format(
            "{\"type\":\"CPU\",\"primeCount\":%d,\"limit\":%d,\"executionTimeMs\":%d}",
            primeCount, limit, executionTimeMs
        );
    }

    private boolean isPrime(long n) {
        if (n <= 1) return false;
        if (n == 2) return true;
        if (n % 2 == 0) return false;
        for (long i = 3; i * i <= n; i += 2) {
            if (n % i == 0) return false;
        }
        return true;
    }
}
