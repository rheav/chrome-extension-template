import { Globe, Network, Code2, Activity } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        padding: '14px 8px',
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        transition: 'all var(--transition)',
      }}
    >
      <Icon size={18} style={{ color: color || 'var(--accent)' }} />
      <span
        style={{
          fontSize: 20,
          fontWeight: 700,
          color: 'var(--text-primary)',
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      <span style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
        {label}
      </span>
    </div>
  );
}

export default function DashboardTab({ tabInfo = {}, networkCount = 0, domElementCount = 0 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-slide-up">
      {/* Page Info */}
      <Card title="Current Page">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          {tabInfo.favIconUrl ? (
            <img
              src={tabInfo.favIconUrl}
              alt=""
              style={{
                width: 20,
                height: 20,
                borderRadius: 4,
                flexShrink: 0,
                marginTop: 1,
              }}
            />
          ) : (
            <Globe size={20} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 1 }} />
          )}
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tabInfo.title || 'No page loaded'}
            </p>
            <p
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                marginTop: 2,
              }}
            >
              {tabInfo.url || '—'}
            </p>
          </div>
        </div>
      </Card>

      {/* Quick Stats */}
      <div style={{ display: 'flex', gap: 8 }}>
        <StatCard
          icon={Network}
          label="Requests"
          value={networkCount}
          color="var(--accent)"
        />
        <StatCard
          icon={Code2}
          label="Elements"
          value={domElementCount}
          color="var(--info)"
        />
        <StatCard
          icon={Activity}
          label="Status"
          value={<Badge variant="success" dot size="sm">Active</Badge>}
          color="var(--success)"
        />
      </div>

      {/* Extension Status */}
      <Card title="Getting Started" subtitle="Quick tips for using this template">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Network tab</strong> — shows intercepted fetch/XHR requests from the current page.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>DOM tab</strong> — scan the page to inspect elements, test selectors, and watch mutations.
          </p>
          <p>
            <strong style={{ color: 'var(--text-primary)' }}>Settings</strong> — toggle dark mode from the gear icon above.
          </p>
        </div>
      </Card>
    </div>
  );
}
