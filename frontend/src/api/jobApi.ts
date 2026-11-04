import type { Job, JobRequest } from '@/types';
import apiClient from './axios';

export const jobApi = {
  getAllJobs: async (): Promise<Job[]> => {
    const { data } = await apiClient.get<Job[]>('/jobs');
    return data;
  },
  getJobById: async (jobId: string): Promise<Job> => {
    const { data } = await apiClient.get<Job>(`/jobs/${jobId}`);
    return data;
  },
  getJobsByStatus: async (status: string): Promise<Job[]> => {
    const { data } = await apiClient.get<Job[]>(`/jobs/status/${status}`);
    return data;
  },
  createJob: async (request: JobRequest): Promise<Job> => {
    const { data } = await apiClient.post<Job>('/jobs', request);
    return data;
  },
  startJob: async (id: number): Promise<void> => {
    await apiClient.post(`/jobs/${id}/start`);
  },
  deleteJob: async (id: number): Promise<void> => {
    await apiClient.delete(`/jobs/${id}`);
  },
};
