import api from './axios';

export const getUsersApi = async ({ page = 1, limit = 10, search = '', role = '' } = {}) => {
  const params = { page, limit };
  if (search) params.search = search;
  if (role) params.role = role;
  const { data } = await api.get('/users', { params });
  return data;
};

export const getUserRoleOptionsApi = async () => {
  const { data } = await api.get('/users/roles-options');
  return data;
};

export const createUserApi = async (payload) => {
  const { data } = await api.post('/users', payload);
  return data;
};

export const updateUserApi = async (id, payload) => {
  const { data } = await api.put(`/users/${id}`, payload);
  return data;
};

export const deleteUserApi = async (id) => {
  const { data } = await api.delete(`/users/${id}`);
  return data;
};
