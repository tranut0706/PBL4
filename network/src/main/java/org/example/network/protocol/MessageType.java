package org.example.network.protocol;

public enum MessageType {
    REGISTER,
    REGISTER_ACK,

    HEARTBEAT,
    HEARTBEAT_ACK,

    TASK,
    ACK,

    RESULT,
    TASK_FAILED,

    CANCEL_TASK,

    DISCONNECT,
    APPROVAL_STATUS,
    WORKER_LOG

}
