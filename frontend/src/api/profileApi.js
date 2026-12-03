import api from './axios';

export const getProfileApi = async () => {
  const { data } = await api.get('/profile');
  return data;
};

export const updateProfileApi = async (payload) => {
  const { data } = await api.put('/profile', payload);
  return data;
};
