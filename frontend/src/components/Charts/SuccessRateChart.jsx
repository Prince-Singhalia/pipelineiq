import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import EmptyState from '../Shared/EmptyState';

export default function SuccessRateChart({ data, loading }) {
  if (loading) {
    return <div className="chart-card"><div className="skeleton" style={{ height: '240px' }} /></div>;
  }

  if (!data?.length) {
    return (
      <div className="chart-card">
        <h3>Success / Failure by Week</h3>
        <EmptyState title="No run data" message="Pipeline runs will appear here once webhooks are connected." />
      </div>
    );
  }

  return (
    <div className="chart-card">
      <h3>Success / Failure by Week</h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="week" tick={{ fill: '#6b7280', fontSize: 11 }} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} />
          <Tooltip contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
          <Legend />
          <Bar dataKey="success" name="Success" fill="#10b981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
