import api from './client';

export const getDashboard = () => api.get('/analytics/dashboard');
export const getSummary = (projectId, days = 30) =>
  api.get(`/analytics/${projectId}/summary`, { params: { days } });
export const getFlakyTests = (projectId, days = 30) =>
  api.get(`/analytics/${projectId}/flaky-tests`, { params: { days } });
export const getCost = (projectId, days = 30) =>
  api.get(`/analytics/${projectId}/cost`, { params: { days } });
export const getDurationTrend = (projectId, params) =>
  api.get(`/analytics/${projectId}/duration-trend`, { params });
export const getStepBreakdown = (projectId, days = 7) =>
  api.get(`/analytics/${projectId}/step-breakdown`, { params: { days } });
export const getFailureAnalysis = (projectId, days = 30) =>
  api.get(`/analytics/${projectId}/failure-analysis`, { params: { days } });
