import type { TaskAttempt } from '@/types';
import apiClient from './axios';

export const taskAttemptApi = {
  getAllAttempts: async (): Promise<TaskAttempt[]> => {
    const { data } = await apiClient.get<TaskAttempt[]>('/task-attempts');
    return data;
  },
  getAttemptsByStatus: async (status: string): Promise<TaskAttempt[]> => {
    const { data } = await apiClient.get<TaskAttempt[]>(`/task-attempts/status/${status}`);
    return data;
  },
  getAttemptsByTaskId: async (taskId: string): Promise<TaskAttempt[]> => {
    const { data } = await apiClient.get<TaskAttempt[]>(`/task-attempts/task/${taskId}`);
    return data;
  },
  getAttemptsByWorkerId: async (workerId: string): Promise<TaskAttempt[]> => {
    const { data } = await apiClient.get<TaskAttempt[]>(`/task-attempts/worker/${workerId}`);
    return data;
  },
};
