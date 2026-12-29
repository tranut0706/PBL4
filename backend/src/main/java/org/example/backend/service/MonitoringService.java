package org.example.backend.service;

import org.example.backend.entity.Worker;
import org.example.backend.repository.WorkerRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class MonitoringService {
    private final WorkerRepository workerRepository;

    public MonitoringService(WorkerRepository workerRepository) {
        this.workerRepository = workerRepository;
    }

    public Map<String, Object> getSystemMetrics() {
        List<Worker> allWorkers = workerRepository.findAll();
        List<Map<String, Object>> workersList = new ArrayList<>();
        double totalCpuUsage = 0;
        double totalMemoryUsage = 0;
        int activeWorkerCount = 0;
        int totalCpuCores = 0;

        for (Worker worker : allWorkers) {
            boolean offline = "OFFLINE".equals(worker.getStatus());
            Map<String, Object> workerData = new HashMap<>();
            workerData.put("workerId", worker.getWorkerId());
            workerData.put("cpuUsage", offline ? 0 : worker.getCpuUsage());
            workerData.put("memoryUsage", offline ? 0 : worker.getMemoryUsage());
            workerData.put("cpuCores", offline ? 0 : worker.getCpuCores());
            workerData.put("status", worker.getStatus());
            workersList.add(workerData);

            if (!offline) {
                totalCpuUsage += (worker.getCpuUsage() != null ? worker.getCpuUsage() : 0);
                totalMemoryUsage += (worker.getMemoryUsage() != null ? worker.getMemoryUsage() : 0);
                totalCpuCores += (worker.getCpuCores() != null ? worker.getCpuCores() : 0);
                activeWorkerCount++;
            }
        }

        double cpuAverage = activeWorkerCount > 0 ? totalCpuUsage / activeWorkerCount : 0;
        double memoryAverage = activeWorkerCount > 0 ? totalMemoryUsage / activeWorkerCount : 0;

        // Sắp xếp danh sách: Ưu tiên worker đang hoạt động lên trước, worker ngoại tuyến xuống cuối
        workersList.sort((a, b) -> {
            boolean offlineA = "OFFLINE".equals(a.get("status"));
            boolean offlineB = "OFFLINE".equals(b.get("status"));
            if (offlineA != offlineB) {
                return offlineA ? 1 : -1;
            }
            return ((String) a.get("workerId")).compareTo((String) b.get("workerId"));
        });

        Map<String, Object> response = new HashMap<>();
        response.put("cpuAverage", cpuAverage);
        response.put("memoryAverage", memoryAverage);
        response.put("totalCpuCores", totalCpuCores);
        response.put("workerCount", activeWorkerCount);
        response.put("workers", workersList);

        return response;
    }
}
