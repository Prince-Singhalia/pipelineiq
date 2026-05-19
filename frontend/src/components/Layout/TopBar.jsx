import { useAuth } from '../../contexts/AuthContext';
import Button from '../Shared/Button';

export default function TopBar({ title }) {
  const { user, logout } = useAuth();

  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1rem 2rem',
      borderBottom: '1px solid var(--border)',
      background: 'var(--surface)',
    }}>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{title}</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{user?.name}</span>
        <Button variant="secondary" size="sm" onClick={logout}>Sign out</Button>
      </div>
    </header>
  );
}
