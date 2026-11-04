import type { Task, TaskRequest } from '@/types';
import apiClient from './axios';

export const taskApi = {
  getAllTasks: async (): Promise<Task[]> => {
    const { data } = await apiClient.get<Task[]>('/tasks');
    return data;
  },
  getTaskById: async (taskId: string): Promise<Task> => {
    const { data } = await apiClient.get<Task>(`/tasks/${taskId}`);
    return data;
  },
  getTasksByStatus: async (status: string): Promise<Task[]> => {
    const { data } = await apiClient.get<Task[]>(`/tasks/status/${status}`);
    return data;
  },
  createTask: async (request: TaskRequest): Promise<Task> => {
    const { data } = await apiClient.post<Task>('/tasks', request);
    return data;
  },
  deleteTask: async (id: number): Promise<void> => {
    await apiClient.delete(`/tasks/${id}`);
  },
  cancelTask: async (taskId: string): Promise<string> => {
    const { data } = await apiClient.post<string>(`/tasks/${taskId}/cancel`);
    return data;
  },
};
