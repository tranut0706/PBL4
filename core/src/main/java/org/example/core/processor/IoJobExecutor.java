package org.example.core.processor;

import org.example.core.model.Task;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.core.JsonProcessingException;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Random;

public class IoJobExecutor implements JobExecutor {

    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    public String execute(Task task) throws Exception {
        System.out.println("[EXECUTOR] IO job bắt đầu: " + task.getId());
        long startTime = System.currentTimeMillis();

        long fileSizeKB = 1024;
        if (task.getPayload() != null && !task.getPayload().isEmpty()) {
            try {
                JsonNode node = mapper.readTree(task.getPayload());
                if (node.has("fileSizeKB")) {
                    fileSizeKB = node.get("fileSizeKB").asLong();
                }
            } catch (JsonProcessingException e) {
                System.out.println("[EXECUTOR] Lỗi khi phân tích payload: " + e.getMessage());
            }
        }

        System.out.println("[EXECUTOR] Đang viết " + fileSizeKB + " KB");

        long bytesWritten = 0;
        long bytesRead = 0;
        File tempFile = File.createTempFile("iojob_", ".tmp");

        try {
            // Write data
            try (BufferedOutputStream bos = new BufferedOutputStream(new FileOutputStream(tempFile))) {
                byte[] chunk = new byte[1024]; // 1KB chunk
                Random random = new Random();
                for (long i = 0; i < fileSizeKB; i++) {
                    if (Thread.currentThread().isInterrupted()) {
                        throw new InterruptedException("IO write interrupted or cancelled");
                    }
                    random.nextBytes(chunk);
                    bos.write(chunk);
                    bytesWritten += chunk.length;
                }
            }

            System.out.println("[EXECUTOR] Đang đọc file");

            // Read data
            try (BufferedInputStream bis = new BufferedInputStream(new FileInputStream(tempFile))) {
                byte[] chunk = new byte[1024];
                int read;
                while ((read = bis.read(chunk)) != -1) {
                    if (Thread.currentThread().isInterrupted()) {
                        throw new InterruptedException("IO read interrupted or cancelled");
                    }
                    bytesRead += read;
                }
            }

        } finally {
            if (tempFile.exists()) {
                tempFile.delete();
            }
        }

        long executionTimeMs = System.currentTimeMillis() - startTime;
        System.out.println("[EXECUTOR] IO job đã hoàn thành: " + task.getId() + " trong " + executionTimeMs + " ms");
        System.out.println("[RESULT] bytesRead=" + bytesRead);

        return String.format(
            "{\"type\":\"IO\",\"fileSizeKB\":%d,\"bytesWritten\":%d,\"bytesRead\":%d,\"executionTimeMs\":%d}",
            fileSizeKB, bytesWritten, bytesRead, executionTimeMs
        );
    }
}
