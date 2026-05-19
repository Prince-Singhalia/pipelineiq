import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import EmptyState from '../Shared/EmptyState';

export default function StepWaterfallChart({ data, loading }) {
  if (loading) {
    return <div className="chart-card"><div className="skeleton" style={{ height: '240px' }} /></div>;
  }

  if (!data?.length) {
    return (
      <div className="chart-card">
        <h3>Step Duration Breakdown</h3>
        <EmptyState title="No step data" message="Pipeline steps will appear after workflow runs are processed." />
      </div>
    );
  }

  const sorted = [...data].sort((a, b) => b.avg_duration - a.avg_duration);

  return (
    <div className="chart-card">
      <h3>Step Duration Breakdown</h3>
      <ResponsiveContainer width="100%" height={Math.max(200, sorted.length * 40)}>
        <BarChart data={sorted} layout="vertical" margin={{ left: 80 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} unit="s" />
          <YAxis type="category" dataKey="step_name" tick={{ fill: '#6b7280', fontSize: 11 }} width={75} />
          <Tooltip contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
          <Bar dataKey="avg_duration" name="Avg Duration (s)" fill="#6366f1" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
