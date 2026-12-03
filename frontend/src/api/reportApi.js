import api from './axios';

export const getReportsApi = async (role = '') => {
  const params = role ? { role } : {};
  const { data } = await api.get('/reports', { params });
  return data;
};
