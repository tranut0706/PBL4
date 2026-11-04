package org.example.core.recovery;

import org.example.core.model.Task;

public interface RecoveryListener {
    void onTaskRecovered(Task task, boolean willRetry);
}
