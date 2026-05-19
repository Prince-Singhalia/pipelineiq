import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import * as analyticsApi from '../api/analytics';
import Table from '../components/Shared/Table';
import Badge from '../components/Shared/Badge';
import FlakyTestCard from '../components/Cards/FlakyTestCard';

export default function FlakyTests() {
  const { id } = useParams();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.getFlakyTests(id, 30)
      .then((r) => setTests(r.data.data || []))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: '32px', width: '200px', marginBottom: '2rem' }} />
        <div className="grid-2">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: '100px' }} />)}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Flaky Tests</h1>
        <p>Tests with both passes and failures in the last 30 days</p>
      </div>

      {tests.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No flaky tests detected.</p>
      ) : (
        <>
          <div className="grid-2" style={{ marginBottom: '2rem' }}>
            {tests.slice(0, 4).map((t, i) => (
              <FlakyTestCard key={i} test={t} />
            ))}
          </div>
          <div className="chart-card">
            <Table
              columns={[
                { key: 'test_name', label: 'Test', render: (r) => <code style={{ fontSize: '0.8rem' }}>{r.test_name}</code> },
                { key: 'suite', label: 'Suite' },
                { key: 'flake_rate', label: 'Flake Rate', render: (r) => `${r.flake_rate}%` },
                { key: 'severity', label: 'Severity', render: (r) => <Badge label={r.severity} variant={r.severity} /> },
                { key: 'total_runs', label: 'Runs' },
                { key: 'confidence', label: 'Confidence', render: (r) => `${r.confidence}%` },
                { key: 'last_seen', label: 'Last Seen', render: (r) => new Date(r.last_seen).toLocaleDateString() },
              ]}
              rows={tests}
            />
          </div>
        </>
      )}
    </div>
  );
}
