import type { Worker } from '@/types';
import apiClient from './axios';

export const workerApi = {
  getAllWorkers: async (): Promise<Worker[]> => {
    const { data } = await apiClient.get<Worker[]>('/workers');
    return data;
  },
  getWorkerById: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.get<Worker>(`/workers/${workerId}`);
    return data;
  },
  getWorkersByStatus: async (status: string): Promise<Worker[]> => {
    const { data } = await apiClient.get<Worker[]>(`/workers/status/${status}`);
    return data;
  },
};
