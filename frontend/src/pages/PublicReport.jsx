import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getPublicReport } from '../api/reports';
import PipelineDurationChart from '../components/Charts/PipelineDurationChart';
import FlakyTestCard from '../components/Cards/FlakyTestCard';
import Badge from '../components/Shared/Badge';

export default function PublicReport() {
  const { slug } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getPublicReport(slug)
      .then((r) => setReport(r.data))
      .catch(() => setError('Report not found or has been disabled'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="public-report">
        <div className="skeleton" style={{ height: '40px', marginBottom: '2rem' }} />
        <div className="skeleton" style={{ height: '200px' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="public-report" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <h2>{error}</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
          <Link to="/">Go to PipelineIQ</Link>
        </p>
      </div>
    );
  }

  const { project, summary, flaky_tests, cost, duration_trend } = report;

  return (
    <div className="public-report">
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Pipeline Report</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h1>{project.name}</h1>
          <Badge label={project.provider} variant={project.provider} />
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {[
          { label: 'Success Rate', value: `${summary.success_rate}%` },
          { label: 'Avg Duration', value: `${summary.avg_duration_secs}s` },
          { label: 'Flaky Tests', value: summary.flaky_test_count },
          { label: 'CI Cost MTD', value: `$${cost.total_cost_mtd?.toFixed(0)}` },
        ].map((s) => (
          <div key={s.label} style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '1.25rem',
          }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{s.label}</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <PipelineDurationChart data={duration_trend} loading={false} />

      {flaky_tests?.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>Top Flaky Tests</h2>
          <div className="grid-2">
            {flaky_tests.map((t, i) => (
              <FlakyTestCard key={i} test={t} />
            ))}
          </div>
        </div>
      )}

      <div className="public-footer">
        Powered by <strong>PipelineIQ</strong> — Self-host yours free ·{' '}
        <Link to="/register">Get started</Link>
      </div>
    </div>
  );
}
