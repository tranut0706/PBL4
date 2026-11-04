package org.example.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
public class WebSocketNotificationService {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public void notifyTaskUpdate() {
        messagingTemplate.convertAndSend("/topic/tasks", "UPDATE");
    }

    public void notifyJobUpdate() {
        messagingTemplate.convertAndSend("/topic/jobs", "UPDATE");
    }

    public void notifyWorkerUpdate() {
        messagingTemplate.convertAndSend("/topic/workers", "UPDATE");
    }

    public void notifyDashboardUpdate() {
        messagingTemplate.convertAndSend("/topic/dashboard", "UPDATE");
    }

    public void notifyLogUpdate() {
        messagingTemplate.convertAndSend("/topic/logs", "UPDATE");
    }

    public void notifyMonitoringUpdate() {
        messagingTemplate.convertAndSend("/topic/monitoring", "UPDATE");
    }
}
