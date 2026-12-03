import api from './axios';

export const getRolesApi = async () => {
  const { data } = await api.get('/roles');
  return data;
};

export const createRoleApi = async (payload) => {
  const { data } = await api.post('/roles', payload);
  return data;
};

export const updateRoleApi = async (id, payload) => {
  const { data } = await api.put(`/roles/${id}`, payload);
  return data;
};

export const deleteRoleApi = async (id) => {
  const { data } = await api.delete(`/roles/${id}`);
  return data;
};
