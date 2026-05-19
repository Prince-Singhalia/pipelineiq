export default function StatCard({ label, value, sub, trend, loading }) {
  if (loading) {
    return (
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '1.25rem',
        minHeight: '100px',
      }}>
        <div className="skeleton" style={{ height: '14px', width: '60%', marginBottom: '12px' }} />
        <div className="skeleton" style={{ height: '28px', width: '40%' }} />
      </div>
    );
  }

  const trendColor = trend > 0 ? 'var(--red)' : trend < 0 ? 'var(--green)' : 'var(--text-muted)';
  const trendArrow = trend > 0 ? '↑' : trend < 0 ? '↓' : '→';

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      padding: '1.25rem',
    }}>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{label}</div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1 }}>{value}</div>
      {(sub || trend !== undefined) && (
        <div style={{ fontSize: '0.8rem', marginTop: '0.4rem', color: trend !== undefined ? trendColor : 'var(--text-muted)' }}>
          {trend !== undefined && <span>{trendArrow} {Math.abs(trend)}% </span>}
          {sub}
        </div>
      )}
    </div>
  );
}
