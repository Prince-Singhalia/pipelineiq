export default function EmptyState({ title, message, action }) {
  return (
    <div style={{
      textAlign: 'center',
      padding: '3rem 2rem',
      color: 'var(--text-muted)',
    }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.4 }}>📊</div>
      <h3 style={{ color: 'var(--text)', marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>{message}</p>
      {action}
    </div>
  );
}
