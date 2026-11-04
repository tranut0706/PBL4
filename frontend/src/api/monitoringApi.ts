import apiClient from './axios';
import type { SystemMetrics } from '@/types';

export const monitoringApi = {
  getSystemMetrics: async (): Promise<SystemMetrics> => {
    const { data } = await apiClient.get<SystemMetrics>('/monitoring/metrics');
    return data;
  }
};
