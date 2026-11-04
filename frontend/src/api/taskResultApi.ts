import type { TaskResult } from '@/types';
import apiClient from './axios';

export const taskResultApi = {
  getAllResults: async (): Promise<TaskResult[]> => {
    const { data } = await apiClient.get<TaskResult[]>('/task-results');
    return data;
  },
  getResultsByStatus: async (status: string): Promise<TaskResult[]> => {
    const { data } = await apiClient.get<TaskResult[]>(`/task-results/status/${status}`);
    return data;
  },
  getResultsByTaskId: async (taskId: string): Promise<TaskResult[]> => {
    const { data } = await apiClient.get<TaskResult[]>(`/task-results/task/${taskId}`);
    return data;
  },
};
