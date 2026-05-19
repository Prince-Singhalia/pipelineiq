import { Link } from 'react-router-dom';
import Badge from '../Shared/Badge';

export default function ProjectCard({ project, costMtd }) {
  const statusVariant = project.last_run_status === 'success' ? 'success'
    : project.last_run_status === 'failed' ? 'failed' : 'queued';

  return (
    <Link to={`/projects/${project.id}`} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        padding: '1.25rem',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border2)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h3 style={{ fontSize: '1rem' }}>{project.name}</h3>
          <Badge label={project.provider} variant={project.provider} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
          <div>
            <div style={{ color: 'var(--text-muted)' }}>Last run</div>
            {project.last_run_status
              ? <Badge label={project.last_run_status} variant={statusVariant} />
              : <span style={{ color: 'var(--text-muted)' }}>—</span>}
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)' }}>Success rate</div>
            <div style={{ fontWeight: 600 }}>{project.success_rate ?? '—'}%</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)' }}>Runs (30d)</div>
            <div style={{ fontWeight: 600 }}>{project.runs_30d ?? 0}</div>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)' }}>Cost MTD</div>
            <div style={{ fontWeight: 600, color: 'var(--accent2)' }}>
              {costMtd != null ? `$${costMtd.toFixed(0)}` : '—'}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
