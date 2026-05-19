import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import EmptyState from '../Shared/EmptyState';

export default function PipelineDurationChart({ data, loading }) {
  if (loading) {
    return <div className="chart-card"><div className="skeleton" style={{ height: '280px' }} /></div>;
  }

  if (!data?.length) {
    return (
      <div className="chart-card">
        <h3>Pipeline Duration Trend</h3>
        <EmptyState title="No duration data" message="Connect a CI webhook to start tracking pipeline durations." />
      </div>
    );
  }

  const formatted = data.map((d) => ({
    ...d,
    date: d.date ? new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : d.date,
  }));

  return (
    <div className="chart-card">
      <h3>Pipeline Duration Trend</h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} unit="s" />
          <Tooltip
            contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
            labelStyle={{ color: '#e8eaf0' }}
          />
          <Legend />
          <Line type="monotone" dataKey="p50" name="P50" stroke="#6366f1" dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="p95" name="P95" stroke="#06b6d4" dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="avg_duration" name="Avg" stroke="#6b7280" dot={false} strokeWidth={1} strokeDasharray="4 4" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
