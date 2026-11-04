import apiClient from './axios';

export const configApi = {
  getStrategy: async (): Promise<string> => {
    const { data } = await apiClient.get<{ strategy: string }>('/config/strategy');
    return data.strategy;
  },
  updateStrategy: async (strategy: string): Promise<void> => {
    await apiClient.put('/config/strategy', { strategy });
  }
};
