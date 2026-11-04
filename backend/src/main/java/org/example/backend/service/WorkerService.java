package org.example.backend.service;

import org.example.backend.entity.Worker;
import org.example.backend.repository.WorkerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;

    public WorkerService(WorkerRepository workerRepository) {
        this.workerRepository = workerRepository;
    }

    public List<Worker> getAllWorkers() {
        return workerRepository.findAll();
    }

    public Worker getWorkerByWorkerId(String workerId) {
        return workerRepository.findByWorkerId(workerId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker not found: " + workerId
                        )
                );
    }

    public Worker saveWorker(Worker worker) {
        return workerRepository.save(worker);
    }

    public void deleteWorker(Long id) {
        workerRepository.deleteById(id);
    }

    public Worker updateWorker(
            String workerId,
            int weight,
            String status,
            double cpuUsage,
            double memoryUsage,
            int cpuCores
    ) {
        Worker worker = workerRepository.findByWorkerId(workerId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker not found: " + workerId
                        )
                );

        worker.setWeight(weight);
        worker.setStatus(status);
        worker.setCpuUsage(cpuUsage);
        worker.setMemoryUsage(memoryUsage);
        worker.setCpuCores(cpuCores);

        return workerRepository.save(worker);
    }
    public Worker createIfNotExists(
            String workerId,
            int weight,
            String status
    ) {
        return workerRepository.findByWorkerId(workerId)
                .orElseGet(() -> {
                    Worker worker = new Worker();

                    worker.setWorkerId(workerId);
                    worker.setWeight(weight);
                    worker.setStatus(status);
                    worker.setCpuUsage(0.0);
                    worker.setMemoryUsage(0.0);
                    worker.setCpuCores(0);

                    return workerRepository.save(worker);
                });
    }

    public List<Worker> getWorkersByStatus(String status) {
        return workerRepository.findByStatus(status);
    }
}