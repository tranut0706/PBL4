import apiClient from './axios';
import type { TaskMetrics } from '@/types';

export const metricsApi = {
  getTaskMetrics: async (): Promise<TaskMetrics> => {
    const { data } = await apiClient.get<TaskMetrics>('/metrics/tasks');
    return data;
  }
};
