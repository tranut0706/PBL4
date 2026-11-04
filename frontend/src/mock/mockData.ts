import { DashboardResponse, Worker, Task, Job, TaskAttempt, TaskResult, ChartDataPoint, LogEntry, TaskStatus, JobStatus } from '../types';

export const mockDashboard: DashboardResponse = {
  totalWorkers: 5,
  startingWorkers: 0,
  idleWorkers: 1,
  busyWorkers: 3,
  offlineWorkers: 1,
  
  totalJobs: 12,
  pendingJobs: 2,
  runningJobs: 3,
  completedJobs: 6,
  failedJobs: 1,
  
  totalTasks: 250,
  pendingTasks: 50,
  runningTasks: 80,
  completedTasks: 110,
  failedTasks: 10,
  
  queueSize: 50,
  throughputPerMinute: 45.2,
  avgExecutionTimeMs: 1200,
  retryRate: 5.2,
};

export const mockWorkers: Worker[] = [
  { id: 1, workerId: 'worker-01', weight: 3, status: 'IDLE', cpuUsage: 42.5, memoryUsage: 61.3, cpuCores: 8, createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 2, workerId: 'worker-02', weight: 2, status: 'BUSY', cpuUsage: 67.8, memoryUsage: 73.1, cpuCores: 4, createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 3, workerId: 'worker-03', weight: 3, status: 'BUSY', cpuUsage: 55.2, memoryUsage: 48.7, cpuCores: 8, createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 4, workerId: 'worker-04', weight: 2, status: 'BUSY', cpuUsage: 78.1, memoryUsage: 82.4, cpuCores: 4, createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 5, workerId: 'worker-05', weight: 1, status: 'OFFLINE', cpuUsage: 0, memoryUsage: 0, cpuCores: 2, createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date(Date.now() - 3600000).toISOString() },
];

export const mockJobs: Job[] = Array.from({ length: 12 }, (_, i) => {
  const statuses: JobStatus[] = ['COMPLETED', 'RUNNING', 'PENDING', 'FAILED'];
  return {
    id: i + 1,
    jobId: `JOB-2026-${(i + 1).toString().padStart(3, '0')}`,
    type: i % 2 === 0 ? 'DATA_PROCESSING' : 'IMAGE_RENDERING',
    status: statuses[i % 4],
    createdAt: new Date(Date.now() - 86400000 + (i * 3600000)).toISOString(),
    completedAt: i % 4 === 0 ? new Date().toISOString() : null,
    name: `Batch Process ${i + 1}`,
    totalTasks: (i + 1) * 20,
  };
});

export const mockTasks: Task[] = Array.from({ length: 50 }, (_, i) => {
  const statuses: TaskStatus[] = ['COMPLETED', 'RUNNING', 'PENDING', 'FAILED', 'RETRYING'];
  const types = ['DATA_PROCESSING', 'IMAGE_RENDERING', 'DATA_EXTRACTION'];
  const status = statuses[i % 5];
  
  return {
    id: i + 1,
    taskId: `task-10${i.toString().padStart(2, '0')}`,
    job: mockJobs[i % 5],
    type: types[i % types.length],
    payload: `{"data_chunk": ${i * 100}, "process_type": "${types[i % types.length]}"}`,
    status: status,
    retryCount: i % 5 === 4 ? 1 : 0,
    maxRetries: 3,
    createdAt: new Date(Date.now() - (50 - i) * 60000).toISOString(),
    updatedAt: new Date(Date.now() - (50 - i) * 30000).toISOString(),
  };
});

export const mockTaskAttempts: TaskAttempt[] = Array.from({ length: 15 }, (_, i) => {
  const statuses: TaskStatus[] = ['COMPLETED', 'FAILED', 'RUNNING'];
  return {
    id: i + 1,
    task: mockTasks[i],
    worker: mockWorkers[i % 4],
    status: statuses[i % 3],
    attemptNumber: i % 4 === 0 ? 2 : 1,
    startedAt: new Date(Date.now() - (15 - i) * 120000).toISOString(),
    completedAt: i % 3 !== 2 ? new Date(Date.now() - (15 - i) * 60000).toISOString() : null,
    errorMessage: i % 3 === 1 ? 'Connection timeout' : null,
    createdAt: new Date(Date.now() - (15 - i) * 120000).toISOString(),
  };
});

export const mockTaskResults: TaskResult[] = Array.from({ length: 10 }, (_, i) => {
  return {
    id: i + 1,
    task: mockTasks[i],
    worker: mockWorkers[i % 4],
    status: i % 5 === 0 ? 'FAILED' : 'COMPLETED',
    result: `{"status": "ok", "processed_bytes": ${1024 * (i + 1)}}`,
    errorMessage: i % 5 === 0 ? 'Worker disconnected during processing' : null,
    createdAt: new Date(Date.now() - (10 - i) * 60000).toISOString(),
  };
});

export const mockChartData: ChartDataPoint[] = Array.from({ length: 12 }, (_, i) => {
  const time = new Date(Date.now() - (11 - i) * 5 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return {
    time,
    running: 20 + Math.floor(Math.random() * 30),
    completed: i === 0 ? 100 : 100 + (i * 15) + Math.floor(Math.random() * 20),
    failed: Math.floor(Math.random() * 5),
  };
});

export const mockLogs: LogEntry[] = Array.from({ length: 20 }, (_, i) => {
  const levels: ('INFO' | 'WARN' | 'ERROR')[] = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR'];
  const sources = ['Scheduler', 'Worker-01', 'Worker-02', 'Worker-03', 'LoadBalancer'];
  return {
    id: `log-${i}`,
    timestamp: new Date(Date.now() - (20 - i) * 10000).toISOString(),
    level: levels[i % 5],
    source: sources[i % 5],
    message: i % 5 === 4 ? `Failed to connect to worker` : `Processing task chunk ${i}`,
  };
});
