const VARIANTS = {
  primary: {
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
  },
  secondary: {
    background: 'transparent',
    color: 'var(--text)',
    border: '1px solid var(--border2)',
  },
  danger: {
    background: 'rgba(239,68,68,0.15)',
    color: 'var(--red)',
    border: '1px solid rgba(239,68,68,0.3)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text-muted)',
    border: 'none',
  },
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  style,
  ...props
}) {
  const sizes = { sm: '0.4rem 0.75rem', md: '0.6rem 1.1rem', lg: '0.75rem 1.5rem' };
  const v = VARIANTS[variant] || VARIANTS.primary;

  return (
    <button
      disabled={disabled || loading}
      style={{
        ...v,
        padding: sizes[size],
        borderRadius: 'var(--radius)',
        fontWeight: 500,
        fontSize: size === 'sm' ? '0.8rem' : '0.9rem',
        opacity: disabled || loading ? 0.6 : 1,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        ...style,
      }}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  );
}
