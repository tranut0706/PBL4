package org.example.backend.controller;

import org.example.backend.entity.Worker;
import org.example.backend.service.WorkerService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @GetMapping("/status/{status}")
    public List<Worker> getWorkersByStatus(
            @PathVariable String status
    ) {
        return workerService.getWorkersByStatus(status);
    }
}