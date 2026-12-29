import type { TaskRequest, JobRequest } from "@/types";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboardApi';
import { workerApi } from '@/api/workerApi';
import { taskApi } from '@/api/taskApi';
import { jobApi } from '@/api/jobApi';
import { logApi } from '@/api/logApi';
import { taskAttemptApi } from '@/api/taskAttemptApi';
import { taskResultApi } from '@/api/taskResultApi';
import { configApi } from '@/api/configApi';
import { monitoringApi } from '@/api/monitoringApi';
import { metricsApi } from '@/api/metricsApi';

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getDashboard,
    refetchInterval: 3000,
  });
}

export function useWorkers() {
  return useQuery({
    queryKey: ['workers'],
    queryFn: workerApi.getAllWorkers,
    refetchInterval: 3000,
  });
}

export function useWorker(workerId?: string) {
  return useQuery({
    queryKey: ['worker', workerId],
    queryFn: () => workerId ? workerApi.getWorkerById(workerId) : Promise.reject('No worker ID'),
    enabled: !!workerId,
    refetchInterval: 3000,
  });
}

export function useTasks() {
  return useQuery({
    queryKey: ['tasks'],
    queryFn: taskApi.getAllTasks,
    refetchInterval: 3000,
  });
}

export function useJobs() {
  return useQuery({
    queryKey: ['jobs'],
    queryFn: jobApi.getAllJobs,
    refetchInterval: 5000,
  });
}

export function useJob(jobId?: string) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: () => jobId ? jobApi.getJobById(jobId) : Promise.reject('No job ID'),
    enabled: !!jobId,
    refetchInterval: 3000,
  });
}

export function useChartData() {
  return useQuery({
    queryKey: ['chartData'],
    queryFn: dashboardApi.getChartData,
    refetchInterval: 10000,
  });
}

export function useLogs() {
  return useQuery({
    queryKey: ['logs'],
    queryFn: logApi.getLogs,
    refetchInterval: 3000,
  });
}

export function useClearLogs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logApi.clearLogs,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}

export function useTaskAttempts(taskId?: string) {
  return useQuery({
    queryKey: ['taskAttempts', taskId],
    queryFn: () => taskId ? taskAttemptApi.getAttemptsByTaskId(taskId) : taskAttemptApi.getAllAttempts(),
  });
}

export function useTaskResults(taskId?: string) {
  return useQuery({
    queryKey: ['taskResults', taskId],
    queryFn: () => taskId ? taskResultApi.getResultsByTaskId(taskId) : taskResultApi.getAllResults(),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: TaskRequest) => taskApi.createTask(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskApi.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCancelTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) => taskApi.cancelTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: JobRequest) => jobApi.createJob(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => jobApi.deleteJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useStartJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => jobApi.startJob(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useTask(taskId?: string) {
  return useQuery({
    queryKey: ['task', taskId],
    queryFn: () => taskId ? taskApi.getTaskById(taskId) : Promise.reject('No ID'),
    enabled: !!taskId,
  });
}

export function useStrategy() {
  return useQuery({
    queryKey: ['strategy'],
    queryFn: configApi.getStrategy,
  });
}

export function useUpdateStrategy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (strategy: string) => configApi.updateStrategy(strategy),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['strategy'] });
    },
  });
}

export function useSystemMetrics() {
  return useQuery({
    queryKey: ['systemMetrics'],
    queryFn: monitoringApi.getSystemMetrics,
    refetchInterval: 3000,
  });
}

export function useTaskMetrics() {
  return useQuery({
    queryKey: ['taskMetrics'],
    queryFn: metricsApi.getTaskMetrics,
    refetchInterval: 5000,
  });
}

export function useWorkerAttempts(workerId?: string) {
  return useQuery({
    queryKey: ['workerAttempts', workerId],
    queryFn: () => workerId ? taskAttemptApi.getAttemptsByWorkerId(workerId) : Promise.reject('No worker ID'),
    enabled: !!workerId,
    refetchInterval: 3000,
  });
}
