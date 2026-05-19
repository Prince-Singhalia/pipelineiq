import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import EmptyState from '../Shared/EmptyState';

export default function CostTrendChart({ data, loading }) {
  if (loading) {
    return <div className="chart-card"><div className="skeleton" style={{ height: '240px' }} /></div>;
  }

  if (!data?.length) {
    return (
      <div className="chart-card">
        <h3>Weekly CI Cost Trend</h3>
        <EmptyState title="No cost data" message="Cost tracking begins once pipeline runs are recorded." />
      </div>
    );
  }

  const formatted = data.map((d) => ({
    ...d,
    week: d.week ? new Date(d.week).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : d.week,
    cost: Math.round((d.cost || 0) * 100) / 100,
  }));

  return (
    <div className="chart-card">
      <h3>Weekly CI Cost Trend</h3>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={formatted}>
          <defs>
            <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="week" tick={{ fill: '#6b7280', fontSize: 11 }} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} unit="$" />
          <Tooltip
            contentStyle={{ background: '#1a1a24', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
            formatter={(v) => [`$${v.toFixed(2)}`, 'Cost']}
          />
          <Area type="monotone" dataKey="cost" stroke="#06b6d4" fill="url(#costGrad)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
