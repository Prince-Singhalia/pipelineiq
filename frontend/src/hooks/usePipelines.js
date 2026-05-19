import { useState, useEffect, useCallback } from 'react';
import * as pipelinesApi from '../api/pipelines';

export function usePipelines(projectId, params = {}) {
  const [runs, setRuns] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRuns = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await pipelinesApi.getRuns(projectId, params);
      setRuns(data.data || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to load runs');
    } finally {
      setLoading(false);
    }
  }, [projectId, JSON.stringify(params)]);

  useEffect(() => { fetchRuns(); }, [fetchRuns]);

  return { runs, pagination, loading, error, refetch: fetchRuns };
}
