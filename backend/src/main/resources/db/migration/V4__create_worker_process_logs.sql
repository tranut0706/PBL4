CREATE TABLE worker_process_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    worker_id VARCHAR(100) NOT NULL,
    timestamp DATETIME(6) NOT NULL,
    line TEXT NOT NULL,
    PRIMARY KEY (id),
    INDEX idx_worker_process_logs_worker_time (worker_id, timestamp)
);
