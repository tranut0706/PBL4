package org.example.core.registry;

import org.example.core.model.Task;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class TaskAssignmentRegistry {

    private final Map<String, TaskAssignment> assignments;

    public TaskAssignmentRegistry() {
        assignments = new ConcurrentHashMap<>();
    }

    public void assign(
            Task task,
            String workerId
    ) {

        assignments.put(
                task.getId(),
                new TaskAssignment(
                        task,
                        workerId
                )
        );

        System.out.println(
                "[ASSIGNMENT] "
                        + task.getId()
                        + " -> "
                        + workerId
        );
    }

    public TaskAssignment getAssignment(
            String taskId
    ) {

        return assignments.get(taskId);
    }

    public boolean contains(String taskId) {
        return assignments.containsKey(taskId);
    }

    public List<TaskAssignment> getAssignmentsByWorkerId(
            String workerId
    ) {

        List<TaskAssignment> result =
                new ArrayList<>();

        for (TaskAssignment assignment
                : assignments.values()) {

            if (assignment
                    .getWorkerId()
                    .equals(workerId)) {

                result.add(assignment);
            }
        }

        return result;
    }

    public void remove(
            String taskId
    ) {

        assignments.remove(taskId);

        System.out.println(
                "[ASSIGNMENT] Removed: "
                        + taskId
        );
    }

    public Map<String, TaskAssignment> getAssignments() {

        return assignments;
    }
}