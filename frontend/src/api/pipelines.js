import api from './client';

export const getRuns = (projectId, params) =>
  api.get(`/pipelines/${projectId}/runs`, { params });
export const getRun = (projectId, runId) =>
  api.get(`/pipelines/${projectId}/runs/${runId}`);
export const getAlerts = (projectId, params) =>
  api.get(`/pipelines/${projectId}/alerts`, { params });
