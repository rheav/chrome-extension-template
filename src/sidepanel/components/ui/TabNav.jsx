import { useRef, useState, useEffect } from 'react';

export default function TabNav({ tabs = [], active, onChange }) {
  const containerRef = useRef(null);
  const tabRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  // Calculate indicator position
  useEffect(() => {
    const activeEl = tabRefs.current[active];
    const container = containerRef.current;
    if (activeEl && container) {
      const containerRect = container.getBoundingClientRect();
      const tabRect = activeEl.getBoundingClientRect();
      setIndicator({
        left: tabRect.left - containerRect.left,
        width: tabRect.width,
      });
    }
  }, [active, tabs]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'flex',
        gap: 2,
        padding: '0 12px',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-primary)',
      }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;

        return (
          <button
            key={tab.id}
            ref={(el) => (tabRefs.current[tab.id] = el)}
            onClick={() => onChange(tab.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 12px',
              fontSize: 12,
              fontWeight: isActive ? 600 : 500,
              fontFamily: 'inherit',
              color: isActive ? 'var(--accent)' : 'var(--text-muted)',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              transition: 'color var(--transition-fast)',
              whiteSpace: 'nowrap',
              position: 'relative',
              letterSpacing: '0.01em',
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.color = 'var(--text-secondary)';
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.color = 'var(--text-muted)';
            }}
          >
            {Icon && (
              <Icon
                size={15}
                style={{
                  opacity: isActive ? 1 : 0.6,
                  transition: 'opacity var(--transition-fast)',
                }}
              />
            )}
            {tab.label}
          </button>
        );
      })}

      {/* Sliding indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: -1,
          left: indicator.left,
          width: indicator.width,
          height: 2,
          background: 'var(--accent)',
          borderRadius: '2px 2px 0 0',
          transition: 'left 250ms cubic-bezier(0.34, 1.56, 0.64, 1), width 250ms ease',
        }}
      />
    </div>
  );
}
