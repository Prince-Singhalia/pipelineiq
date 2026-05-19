import Badge from '../Shared/Badge';

export default function FlakyTestCard({ test }) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '1rem',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', wordBreak: 'break-all' }}>
          {test.test_name}
        </div>
        <Badge label={test.severity} variant={test.severity} />
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{test.suite}</div>
      <div style={{ marginTop: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
          <span>Flake rate</span>
          <span style={{ color: 'var(--yellow)', fontWeight: 600 }}>{test.flake_rate}%</span>
        </div>
        <div className="flake-bar">
          <div className="flake-bar-fill" style={{ width: `${Math.min(test.flake_rate, 100)}%` }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        <span>{test.total_runs} runs</span>
        <span>{test.confidence}% confidence</span>
      </div>
    </div>
  );
}
