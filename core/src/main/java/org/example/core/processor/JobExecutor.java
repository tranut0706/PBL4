package org.example.core.processor;

import org.example.core.model.Task;

public interface JobExecutor {
    String execute(Task task) throws Exception;
}
