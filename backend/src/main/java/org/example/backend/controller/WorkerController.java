package org.example.backend.controller;

import org.example.backend.entity.Worker;
import org.example.backend.service.WorkerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workers")
public class WorkerController {

    private final WorkerService workerService;

    public WorkerController(WorkerService workerService) {
        this.workerService = workerService;
    }

    @GetMapping
    public List<Worker> getAllWorkers() {
        return workerService.getAllWorkers();
    }

    @GetMapping("/{workerId}")
    public Worker getWorkerByWorkerId(
            @PathVariable String workerId
    ) {
        return workerService.getWorkerByWorkerId(workerId);
    }

    @GetMapping("/{workerId}/logs")
    public ResponseEntity<List<Map<String, Object>>> getWorkerLogs(
            @PathVariable String workerId
    ) {
        return ResponseEntity.ok(workerService.getWorkerActivityLogs(workerId));
    }

    @GetMapping("/status/{status}")
    public List<Worker> getWorkersByStatus(
            @PathVariable String status
    ) {
        return workerService.getWorkersByStatus(status);
    }

    @PutMapping("/{workerId}/approve")
    public Worker approveWorker(
            @PathVariable String workerId
    ) {
        return workerService.approveWorker(workerId);
    }

    @PutMapping("/{workerId}/reject")
    public Worker rejectWorker(
            @PathVariable String workerId
    ) {
        return workerService.rejectWorker(workerId);
    }

    @PutMapping("/{workerId}/unapprove")
    public Worker unapproveWorker(@PathVariable String workerId) {
        return workerService.unapproveWorker(workerId);
    }

    @DeleteMapping("/cleanup/offline")
    public ResponseEntity<Map<String, Object>> deleteOfflineWorkers() {
        int count = workerService.deleteOfflineWorkers();
        return ResponseEntity.ok(Map.of("success", true, "deletedCount", count));
    }

    @DeleteMapping("/{workerId}")
    public ResponseEntity<Map<String, Object>> deleteWorker(
            @PathVariable String workerId
    ) {
        workerService.deleteWorkerByWorkerId(workerId);
        return ResponseEntity.ok(Map.of("success", true, "deletedWorkerId", workerId));
    }
}
