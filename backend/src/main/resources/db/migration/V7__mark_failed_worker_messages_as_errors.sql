UPDATE system_logs
SET level = 'ERROR'
WHERE event_type = 'WORKER_MESSAGE_RECEIVED'
  AND (
      message LIKE '%: TASK_FAILED|%'
      OR message LIKE '%: RESULT|%FAILED%'
  );
