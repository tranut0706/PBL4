import apiClient from './axios';
import type { LogEntry } from '@/types';

export const logApi = {
  getLogs: async (): Promise<LogEntry[]> => {
    const { data } = await apiClient.get<LogEntry[]>('/logs');
    return data;
  },
  clearLogs: async (): Promise<void> => {
    await apiClient.delete('/logs');
  }
};
