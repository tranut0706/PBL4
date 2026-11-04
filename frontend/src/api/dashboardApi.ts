import type { DashboardResponse, ChartDataPoint } from '@/types';
import apiClient from './axios';

export const dashboardApi = {
  getDashboard: async (): Promise<DashboardResponse> => {
    const { data } = await apiClient.get<DashboardResponse>('/dashboard');
    return data;
  },
  getChartData: async (): Promise<ChartDataPoint[]> => {
    const { data } = await apiClient.get<ChartDataPoint[]>('/dashboard/chart');
    return data;
  }
};
