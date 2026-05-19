import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import * as analyticsApi from '../api/analytics';
import CostTrendChart from '../components/Charts/CostTrendChart';
import Table from '../components/Shared/Table';

export default function CostReport() {
  const { id } = useParams();
  const [cost, setCost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.getCost(id, 30)
      .then((r) => setCost(r.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="skeleton" style={{ height: '300px' }} />;
  }

  if (!cost) return <p>Failed to load cost data.</p>;

  return (
    <div>
      <div className="page-header">
        <h1>Cost Report</h1>
        <p>Real dollar cost of developer time waiting for CI</p>
      </div>

      <div style={{
        background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(6,182,212,0.1))',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '2rem',
        marginBottom: '1.5rem',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          You've spent on slow CI this month
        </div>
        <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--accent2)' }}>
          ${cost.total_cost_mtd?.toFixed(2)}
        </div>
        <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Baseline (P10): {cost.baseline_duration}s · Avg: {cost.avg_duration}s ·
          Team: {cost.team_size} devs @ ${cost.hourly_rate}/hr
        </div>
        <div style={{ marginTop: '0.75rem', fontSize: '1rem' }}>
          If CI ran at peak speed, you'd save{' '}
          <strong style={{ color: 'var(--green)' }}>${cost.projected_annual?.toFixed(0)}/year</strong>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        {[
          { label: 'Cost per Run (avg)', value: `$${cost.cost_per_run_avg?.toFixed(2)}` },
          { label: 'Wasted Hours MTD', value: `${cost.wasted_hours_mtd}h` },
          { label: 'Baseline Duration', value: `${cost.baseline_duration}s` },
          { label: 'Avg Duration', value: `${cost.avg_duration}s` },
        ].map((s) => (
          <div key={s.label} style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1rem',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.label}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '0.25rem' }}>{s.value}</div>
          </div>
        ))}
      </div>

      <CostTrendChart data={cost.weekly_trend} loading={false} />

      <div className="chart-card">
        <h3>Cost by Step</h3>
        <Table
          columns={[
            { key: 'step_name', label: 'Step' },
            { key: 'wasted_secs', label: 'Wasted Time', render: (r) => `${Math.round(r.wasted_secs / 60)} min` },
            { key: 'cost', label: 'Cost', render: (r) => `$${r.cost?.toFixed(2)}` },
          ]}
          rows={cost.cost_by_step || []}
          emptyMessage="No step cost data yet."
        />
      </div>
    </div>
  );
}
