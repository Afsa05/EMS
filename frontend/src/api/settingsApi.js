import api from './axios';

export const getSettingsApi = async () => {
  const { data } = await api.get('/settings');
  return data;
};

export const updateSettingsApi = async (payload) => {
  const { data } = await api.put('/settings', payload);
  return data;
};
