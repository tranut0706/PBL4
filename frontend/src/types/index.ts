export type WorkerStatus = 'STARTING' | 'IDLE' | 'BUSY' | 'OFFLINE';
export type TaskStatus = 'PENDING' | 'ASSIGNED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'RETRYING' | 'SCHEDULED' | 'CANCELLED';
export type JobStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SCHEDULED';

export interface Worker {
  id: number;
  workerId: string;
  weight: number;
  status: WorkerStatus;
  cpuUsage: number;
  memoryUsage: number;
  cpuCores: number;
  createdAt: string;
  updatedAt: string;
  approved?: boolean;
  rejected?: boolean;
}

export interface Job {
  id: number;
  jobId: string;
  type: string;
  status: JobStatus;
  createdAt: string;
  completedAt: string | null;
  name?: string;
  taskCount?: number;
  priority?: string;
  scheduledAt?: string | null;
  cronExpression?: string | null;
}

export interface Task {
  id: number;
  taskId: string;
  job: Job | null;
  type: string;
  payload: string;
  status: TaskStatus;
  retryCount: number;
  maxRetries: number;
  timeoutSeconds?: number;
  scheduledAt?: string | null;
  priority?: string;
  workerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskAttempt {
  id: number;
  task: Task;
  worker: Worker | null;
  attemptNumber: number;
  status: TaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface TaskResult {
  id: number;
  task: Task;
  worker: Worker | null;
  status: TaskStatus;
  result: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface DashboardResponse {
  totalWorkers: number;
  startingWorkers: number;
  idleWorkers: number;
  busyWorkers: number;
  offlineWorkers: number;
  
  totalJobs: number;
  pendingJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
  
  totalTasks: number;
  pendingTasks: number;
  runningTasks: number;
  completedTasks: number;
  failedTasks: number;
  
  queueSize: number;
  throughputPerMinute: number;
  avgExecutionTimeMs: number;
  retryRate: number;
}

export interface TaskRequest {
  taskId?: string;
  jobId?: string;
  type: string;
  payload: string;
  maxRetries?: number;
  priority?: string;
  timeoutSeconds?: number;
  scheduledTime?: string;
  delaySeconds?: number;
}

export interface JobRequest {
  jobId?: string;
  type: string;
  name?: string;
  taskCount?: number;
  priority?: string;
  autoStart?: boolean;
  scheduledTime?: string;
  delaySeconds?: number;
  cronExpression?: string;
  payload?: string;
}

export interface ChartDataPoint {
  time: string;
  running: number;
  completed: number;
  failed: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  source: string;
  message: string;
  eventType?: string;
}

export interface WorkerMetric {
  workerId: string;
  cpuUsage: number;
  memoryUsage: number;
  cpuCores: number;
  status: WorkerStatus;
}

export interface TaskMetrics {
  queueSize: number;
  throughputPerMinute: number;
  avgExecutionTimeMs: number;
  retryRate: number;
  totalCompleted: number;
  totalFailed: number;
  totalRetried: number;
}

export interface SystemMetrics {
  cpuAverage: number;
  memoryAverage: number;
  totalCpuCores: number;
  workerCount: number;
  workers: WorkerMetric[];
}
