import api from './axios';

export const getLeaveSummaryApi = async () => {
  const { data } = await api.get('/leaves/summary');
  return data;
};

export const getMyLeavesApi = async ({ page = 1, limit = 10, status = '' } = {}) => {
  const params = { page, limit };
  if (status) params.status = status;
  const { data } = await api.get('/leaves/my', { params });
  return data;
};

export const getTeamLeavesApi = async ({
  page = 1,
  limit = 10,
  status = '',
  search = '',
} = {}) => {
  const params = { page, limit };
  if (status) params.status = status;
  if (search) params.search = search;
  const { data } = await api.get('/leaves/team', { params });
  return data;
};

export const applyLeaveApi = async (payload) => {
  const { data } = await api.post('/leaves', payload);
  return data;
};

export const approveLeaveApi = async (id, reviewComment = '') => {
  const { data } = await api.patch(`/leaves/${id}/approve`, { reviewComment });
  return data;
};

export const rejectLeaveApi = async (id, reviewComment) => {
  const { data } = await api.patch(`/leaves/${id}/reject`, { reviewComment });
  return data;
};

export const cancelLeaveApi = async (id) => {
  const { data } = await api.patch(`/leaves/${id}/cancel`);
  return data;
};
