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
  approveWorker: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.put<Worker>(`/workers/${workerId}/approve`);
    return data;
  },
  rejectWorker: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.put<Worker>(`/workers/${workerId}/reject`);
    return data;
  },
  unapproveWorker: async (workerId: string): Promise<Worker> => {
    const { data } = await apiClient.put<Worker>(`/workers/${workerId}/unapprove`);
    return data;
  },
  deleteWorker: async (workerId: string): Promise<{ success: boolean; deletedWorkerId: string }> => {
    const { data } = await apiClient.delete<{ success: boolean; deletedWorkerId: string }>(`/workers/${encodeURIComponent(workerId)}`);
    return data;
  },
  cleanOfflineWorkers: async (): Promise<{ success: boolean; deletedCount: number }> => {
    const { data } = await apiClient.delete<{ success: boolean; deletedCount: number }>('/workers/cleanup/offline');
    return data;
  },
  getWorkerLogs: async (workerId: string): Promise<Array<{ id?: number; timestamp: string; level: string; tag: string; message: string }>> => {
    const { data } = await apiClient.get<Array<{ id?: number; timestamp: string; level: string; tag: string; message: string }>>(`/workers/${encodeURIComponent(workerId)}/logs`);
    return data;
  },
};
