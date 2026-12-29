package org.example.backend.service;

import org.example.backend.entity.SystemLog;
import org.example.backend.repository.SystemLogRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class SystemLogService {
    
    private final SystemLogRepository systemLogRepository;
    private final WebSocketNotificationService webSocketNotificationService;
    
    public SystemLogService(SystemLogRepository systemLogRepository, WebSocketNotificationService webSocketNotificationService) {
        this.systemLogRepository = systemLogRepository;
        this.webSocketNotificationService = webSocketNotificationService;
    }
    
    public void log(String level, String source, String message, String eventType) {
        SystemLog log = new SystemLog();
        log.setLevel(level);
        log.setSource(source);
        log.setMessage(message);
        log.setEventType(eventType);
        log.setTimestamp(LocalDateTime.now());
        
        systemLogRepository.save(log);
        webSocketNotificationService.notifyLogUpdate();
        
        System.out.println(String.format("[%s] [%s] %s", level, source, message));
    }
    
    public List<SystemLog> getRecentLogs() {
        return systemLogRepository.findTop200ByOrderByTimestampDesc();
    }
    
    public List<SystemLog> getLogsByLevel(String level) {
        return systemLogRepository.findByLevelOrderByTimestampDesc(level);
    }

    public void clearLogs() {
        systemLogRepository.deleteAll();
        webSocketNotificationService.notifyLogUpdate();
    }
}
