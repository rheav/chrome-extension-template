import { useState, useMemo } from 'react';
import { Trash2, Download, ChevronDown, Search, Wifi } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Card from '../ui/Card';

const METHOD_COLORS = {
  GET: 'info',
  POST: 'success',
  PUT: 'warning',
  PATCH: 'warning',
  DELETE: 'error',
};

const METHODS = ['ALL', 'GET', 'POST', 'PUT', 'DELETE'];

function RequestRow({ request, expanded, onToggle }) {
  const methodVariant = METHOD_COLORS[request.method] || 'default';
  const statusColor =
    request.status >= 400
      ? 'var(--error)'
      : request.status >= 300
        ? 'var(--warning)'
        : 'var(--success)';

  return (
    <div
      style={{
        borderBottom: '1px solid var(--border-subtle)',
        transition: 'background var(--transition-fast)',
      }}
    >
      {/* Row */}
      <div
        onClick={onToggle}
        style={{
          display: 'grid',
          gridTemplateColumns: '56px 1fr 48px 60px 28px',
          alignItems: 'center',
          gap: 6,
          padding: '8px 10px',
          cursor: 'pointer',
          fontSize: 12,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--bg-tertiary)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent';
        }}
      >
        <Badge variant={methodVariant} size="sm">
          {request.method}
        </Badge>
        <span
          style={{
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={request.url}
        >
          {request.url ? new URL(request.url, 'https://x').pathname : request.url}
        </span>
        <span style={{ color: statusColor, fontWeight: 600, fontSize: 11 }}>
          {request.status || '—'}
        </span>
        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
          {request.duration ? `${Math.round(request.duration)}ms` : '—'}
        </span>
        <ChevronDown
          size={13}
          style={{
            color: 'var(--text-muted)',
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform var(--transition-fast)',
          }}
        />
      </div>

      {/* Detail */}
      {expanded && (
        <div
          className="animate-slide-up"
          style={{
            padding: '8px 10px 12px',
            background: 'var(--bg-tertiary)',
            fontSize: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div>
            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>URL: </span>
            <span style={{ color: 'var(--text-primary)', wordBreak: 'break-all' }}>
              {request.url}
            </span>
          </div>
          {request.headers && Object.keys(request.headers).length > 0 && (
            <div>
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Headers:</span>
              <pre
                style={{
                  marginTop: 4,
                  padding: 8,
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-sm)',
                  overflow: 'auto',
                  maxHeight: 120,
                  fontSize: 10,
                  color: 'var(--text-primary)',
                  fontFamily: 'monospace',
                }}
              >
                {JSON.stringify(request.headers, null, 2)}
              </pre>
            </div>
          )}
          {request.body && (
            <div>
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Body:</span>
              <pre
                style={{
                  marginTop: 4,
                  padding: 8,
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-sm)',
                  overflow: 'auto',
                  maxHeight: 120,
                  fontSize: 10,
                  color: 'var(--text-primary)',
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                }}
              >
                {typeof request.body === 'string'
                  ? request.body
                  : JSON.stringify(request.body, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NetworkTab({ requests = [], onClear }) {
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    return requests.filter((req) => {
      if (methodFilter !== 'ALL' && req.method !== methodFilter) return false;
      if (searchQuery && !req.url?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [requests, methodFilter, searchQuery]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `requests-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} className="animate-slide-up">
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {/* Method filter */}
        <div style={{ display: 'flex', gap: 2 }}>
          {METHODS.map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              style={{
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: methodFilter === m ? 600 : 400,
                fontFamily: 'inherit',
                background: methodFilter === m ? 'var(--accent-subtle)' : 'transparent',
                color: methodFilter === m ? 'var(--accent)' : 'var(--text-muted)',
                border: '1px solid',
                borderColor: methodFilter === m ? 'var(--accent)' : 'var(--border)',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              {m}
            </button>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        <Button variant="ghost" size="sm" icon={Download} onClick={handleExport}>
          Export
        </Button>
        <Button variant="ghost" size="sm" icon={Trash2} onClick={onClear}>
          Clear
        </Button>
      </div>

      {/* Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 10px',
          height: 32,
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}
      >
        <Search size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Filter by URL..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            fontSize: 12,
            color: 'var(--text-primary)',
            outline: 'none',
            fontFamily: 'inherit',
          }}
        />
      </div>

      {/* Request list */}
      {filtered.length === 0 ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            padding: 40,
            color: 'var(--text-muted)',
          }}
        >
          <Wifi size={32} style={{ opacity: 0.3 }} />
          <p style={{ fontSize: 13, fontWeight: 500 }}>No requests intercepted yet</p>
          <p style={{ fontSize: 11, textAlign: 'center', maxWidth: 220 }}>
            Navigate to a page matching your content script&apos;s URL pattern to start capturing.
          </p>
        </div>
      ) : (
        <Card padding={false}>
          <div>
            {/* Table header */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '56px 1fr 48px 60px 28px',
                gap: 6,
                padding: '6px 10px',
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span>Method</span>
              <span>URL</span>
              <span>Status</span>
              <span>Time</span>
              <span />
            </div>
            {filtered.map((req, i) => (
              <RequestRow
                key={req.timestamp || i}
                request={req}
                expanded={expandedId === i}
                onToggle={() => setExpandedId(expandedId === i ? null : i)}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
