import { metricsApi } from '@/api/metricsApi';
import { configApi } from '@/api/configApi';
import { monitoringApi } from '@/api/monitoringApi';
import { logApi } from '@/api/logApi';
import { dashboardApi } from '@/api/dashboardApi';
import { workerApi } from '@/api/workerApi';
import { taskApi } from '@/api/taskApi';
import { jobApi } from '@/api/jobApi';
import { taskAttemptApi } from '@/api/taskAttemptApi';
import { taskResultApi } from '@/api/taskResultApi';
import { mockDashboard, mockWorkers, mockTasks, mockJobs, mockTaskAttempts, mockTaskResults, mockChartData, mockLogs } from './mockData';
import type { DashboardResponse, SystemMetrics, TaskMetrics, Worker, Task, Job, TaskAttempt, TaskResult, TaskRequest, JobRequest, ChartDataPoint, LogEntry } from '@/types';

const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

// Add a small delay to simulate network latency in demo mode
const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

export const dataService = {
  // Dashboard
  getStrategy: async (): Promise<string> => {
    if (isDemoMode) { await delay(); return "Dynamic Score"; }
    return configApi.getStrategy();
  },
  updateStrategy: async (strategy: string): Promise<void> => {
    if (isDemoMode) { await delay(); return; }
    return configApi.updateStrategy(strategy);
  },
  getSystemMetrics: async (): Promise<SystemMetrics> => {
    if (isDemoMode) { await delay(); return { cpuAverage: 30.5, memoryAverage: 40.2, totalCpuCores: 16, workerCount: 4, workers: [] }; }
    return monitoringApi.getSystemMetrics();
  },
  getTaskMetrics: async (): Promise<TaskMetrics> => {
    if (isDemoMode) { await delay(); return { queueSize: 5, throughputPerMinute: 2.5, avgExecutionTimeMs: 10000, retryRate: 10.0, totalCompleted: 50, totalFailed: 3, totalRetried: 6 }; }
    return metricsApi.getTaskMetrics();
  },
  getDashboard: async (): Promise<DashboardResponse> => {
    if (isDemoMode) { await delay(); return mockDashboard; }
    return dashboardApi.getDashboard();
  },
  // Workers
  getAllWorkers: async (): Promise<Worker[]> => {
    if (isDemoMode) { await delay(); return mockWorkers; }
    return workerApi.getAllWorkers();
  },
  getWorkerById: async (workerId: string): Promise<Worker> => {
    if (isDemoMode) { await delay(); const w = mockWorkers.find(w => w.workerId === workerId); if (!w) throw new Error('Worker not found'); return w; }
    return workerApi.getWorkerById(workerId);
  },
  getWorkersByStatus: async (status: string): Promise<Worker[]> => {
    if (isDemoMode) { await delay(); return mockWorkers.filter(w => w.status === status); }
    return workerApi.getWorkersByStatus(status);
  },
  // Tasks
  getAllTasks: async (): Promise<Task[]> => {
    if (isDemoMode) { await delay(); return mockTasks; }
    return taskApi.getAllTasks();
  },
  getTaskById: async (taskId: string): Promise<Task> => {
    if (isDemoMode) { await delay(); const t = mockTasks.find(t => t.taskId === taskId); if (!t) throw new Error('Task not found'); return t; }
    return taskApi.getTaskById(taskId);
  },
  getTasksByStatus: async (status: string): Promise<Task[]> => {
    if (isDemoMode) { await delay(); return mockTasks.filter(t => t.status === status); }
    return taskApi.getTasksByStatus(status);
  },
  createTask: async (request: TaskRequest): Promise<Task> => {
    if (isDemoMode) { await delay(500); throw new Error('Cannot create tasks in demo mode'); }
    return taskApi.createTask(request);
  },
  deleteTask: async (id: number): Promise<void> => {
    if (isDemoMode) { await delay(); return; }
    return taskApi.deleteTask(id);
  },
  // Jobs
  getAllJobs: async (): Promise<Job[]> => {
    if (isDemoMode) { await delay(); return mockJobs; }
    return jobApi.getAllJobs();
  },
  getJobById: async (jobId: string): Promise<Job> => {
    if (isDemoMode) { await delay(); const j = mockJobs.find(j => j.jobId === jobId); if (!j) throw new Error('Job not found'); return j; }
    return jobApi.getJobById(jobId);
  },
  createJob: async (request: JobRequest): Promise<Job> => {
    if (isDemoMode) { await delay(500); throw new Error('Cannot create jobs in demo mode'); }
    return jobApi.createJob(request);
  },
  deleteJob: async (id: number): Promise<void> => {
    if (isDemoMode) { await delay(); return; }
    return jobApi.deleteJob(id);
  },
  // Task Attempts
  getAllAttempts: async (): Promise<TaskAttempt[]> => {
    if (isDemoMode) { await delay(); return mockTaskAttempts; }
    return taskAttemptApi.getAllAttempts();
  },
  getAttemptsByTaskId: async (taskId: string): Promise<TaskAttempt[]> => {
    if (isDemoMode) { await delay(); return mockTaskAttempts.filter(a => a.task.taskId === taskId); }
    return taskAttemptApi.getAttemptsByTaskId(taskId);
  },
  // Task Results

  getAllResults: async (): Promise<TaskResult[]> => {
    if (isDemoMode) { await delay(); return mockTaskResults; }
    return taskResultApi.getAllResults();
  },
  getResultsByTaskId: async (taskId: string): Promise<TaskResult[]> => {
    if (isDemoMode) { await delay(); return mockTaskResults.filter(r => r.task.taskId === taskId); }
    return taskResultApi.getResultsByTaskId(taskId);
  },
  // Chart data (mock only - TODO: backend endpoint)
  getChartData: async (): Promise<ChartDataPoint[]> => {
    if (isDemoMode) { await delay(); return mockChartData; }
    return dashboardApi.getChartData();
  },
  // Logs (mock only - TODO: backend endpoint)
  getLogs: async (): Promise<LogEntry[]> => {
    if (isDemoMode) { await delay(); return mockLogs; }
    return logApi.getLogs();
  },
};
