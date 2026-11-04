package org.example.backend.controller;

import org.example.backend.service.StrategyManager;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/config")
@CrossOrigin(origins = "*")
public class ConfigController {

    private final StrategyManager strategyManager;

    public ConfigController(StrategyManager strategyManager) {
        this.strategyManager = strategyManager;
    }

    @GetMapping("/strategy")
    public ResponseEntity<Map<String, String>> getStrategy() {
        Map<String, String> response = new HashMap<>();
        response.put("strategy", strategyManager.getStrategyName());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/strategy")
    public ResponseEntity<Void> updateStrategy(
            @RequestBody Map<String, String> payload
    ) {
        if (payload.containsKey("strategy")) {
            strategyManager.setStrategy(
                    payload.get("strategy")
            );
        }
        return ResponseEntity.ok().build();
    }
}
