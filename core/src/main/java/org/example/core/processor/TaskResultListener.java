package org.example.core.processor;

import org.example.core.model.Task;

public interface TaskResultListener {

    void onCompleted(Task task, String result);

    void onFailed(
            Task task,
            String error
    );
}
