import api from './client';
import axios from 'axios';

export const enableReport = (projectId) => api.post(`/reports/${projectId}/enable`);
export const disableReport = (projectId) => api.get(`/reports/${projectId}/disable`);

export const getPublicReport = (slug) => {
  const base = import.meta.env.VITE_API_URL || '/api';
  const publicBase = base.replace(/\/api$/, '');
  return axios.get(`${publicBase}/public/report/${slug}`);
};
