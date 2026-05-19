const COLORS = {
  success: { bg: 'rgba(16,185,129,0.15)', color: 'var(--green)' },
  failed:  { bg: 'rgba(239,68,68,0.15)', color: 'var(--red)' },
  running: { bg: 'rgba(99,102,241,0.15)', color: 'var(--accent)' },
  queued:  { bg: 'rgba(107,114,128,0.15)', color: 'var(--text-muted)' },
  github:  { bg: 'rgba(255,255,255,0.08)', color: 'var(--text)' },
  gitlab:  { bg: 'rgba(252,109,38,0.15)', color: 'var(--orange)' },
  jenkins: { bg: 'rgba(217,68,55,0.15)', color: 'var(--red)' },
  critical:{ bg: 'rgba(239,68,68,0.2)', color: 'var(--red)' },
  high:    { bg: 'rgba(249,115,22,0.2)', color: 'var(--orange)' },
  medium:  { bg: 'rgba(245,158,11,0.2)', color: 'var(--yellow)' },
  low:     { bg: 'rgba(107,114,128,0.2)', color: 'var(--text-muted)' },
};

export default function Badge({ label, variant = 'default' }) {
  const style = COLORS[variant] || COLORS.queued;
  return (
    <span style={{
      display: 'inline-block',
      padding: '0.2rem 0.55rem',
      borderRadius: '6px',
      fontSize: '0.75rem',
      fontWeight: 500,
      background: style.bg,
      color: style.color,
      textTransform: 'capitalize',
    }}>
      {label}
    </span>
  );
}
