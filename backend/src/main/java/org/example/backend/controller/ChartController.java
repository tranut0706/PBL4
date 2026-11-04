package org.example.backend.controller;

import org.example.backend.repository.TaskRepository;
import org.example.backend.repository.TaskAttemptRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard/chart")
@CrossOrigin(origins = "*")
public class ChartController {

    private final TaskRepository taskRepository;
    private final TaskAttemptRepository taskAttemptRepository;

    public ChartController(TaskRepository taskRepository, TaskAttemptRepository taskAttemptRepository) {
        this.taskRepository = taskRepository;
        this.taskAttemptRepository = taskAttemptRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getChartData(
            @RequestParam(defaultValue = "1H") String range
    ) {
        int intervals;
        int intervalMinutes;

        switch (range) {
            case "6H":
                intervals = 12;
                intervalMinutes = 30;
                break;
            case "24H":
                intervals = 12;
                intervalMinutes = 120;
                break;
            case "7D":
                intervals = 7;
                intervalMinutes = 24 * 60;
                break;
            case "1H":
            default:
                intervals = 12;
                intervalMinutes = 5;
                break;
        }

        List<Map<String, Object>> data = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("HH:mm");
        if (range.equals("7D")) {
            formatter = DateTimeFormatter.ofPattern("MM-dd");
        }

        for (int i = intervals - 1; i >= 0; i--) {
            LocalDateTime start = now.minusMinutes(
                    (long) (i + 1) * intervalMinutes
            );
            LocalDateTime end = now.minusMinutes(
                    (long) i * intervalMinutes
            );

            long running = taskRepository.countByStatusAndUpdatedAtBetween(
                    "RUNNING", start, end
            ) + taskRepository.countByStatusAndUpdatedAtBetween(
                    "ASSIGNED", start, end
            );

            long completed = taskRepository.countByStatusAndUpdatedAtBetween(
                    "COMPLETED", start, end
            );

            long failed = taskRepository.countByStatusAndUpdatedAtBetween(
                    "FAILED", start, end
            );

            Map<String, Object> point = new HashMap<>();
            point.put("time", end.format(formatter));
            point.put("running", running);
            point.put("completed", completed);
            point.put("failed", failed);

            data.add(point);
        }

        return ResponseEntity.ok(data);
    }
}
