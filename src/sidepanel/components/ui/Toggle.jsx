export default function Toggle({
  checked = false,
  onChange,
  label,
  disabled = false,
  className = '',
}) {
  return (
    <label
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        userSelect: 'none',
      }}
    >
      <button
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        style={{
          position: 'relative',
          width: 36,
          height: 20,
          borderRadius: 100,
          background: checked ? 'var(--accent)' : 'var(--border)',
          border: 'none',
          cursor: 'inherit',
          padding: 0,
          transition: 'background var(--transition)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
            transition: 'left var(--transition) cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />
      </button>
      {label && (
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {label}
        </span>
      )}
    </label>
  );
}
