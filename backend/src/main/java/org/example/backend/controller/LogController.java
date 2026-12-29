package org.example.backend.controller;

import org.example.backend.entity.SystemLog;
import org.example.backend.service.SystemLogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/logs")
@CrossOrigin(origins = "*")
public class LogController {

    private final SystemLogService systemLogService;

    public LogController(SystemLogService systemLogService) {
        this.systemLogService = systemLogService;
    }

    @GetMapping
    public ResponseEntity<List<SystemLog>> getLogs(@RequestParam(required = false) String level) {
        if (level != null && !level.isEmpty()) {
            return ResponseEntity.ok(systemLogService.getLogsByLevel(level));
        }
        return ResponseEntity.ok(systemLogService.getRecentLogs());
    }

    @DeleteMapping
    public ResponseEntity<Void> clearLogs() {
        systemLogService.clearLogs();
        return ResponseEntity.noContent().build();
    }
}
