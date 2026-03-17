import { useState, useCallback } from 'react';
import { Scan, Search, ChevronRight, ChevronDown, FileCode2, Zap } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import StatusMessage from '../ui/StatusMessage';

function TreeNode({ node, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div>
      <div
        onClick={() => hasChildren && setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 0',
          paddingLeft: depth * 16,
          cursor: hasChildren ? 'pointer' : 'default',
          fontSize: 12,
          fontFamily: 'monospace',
          transition: 'background var(--transition-fast)',
          borderRadius: 'var(--radius-sm)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--bg-tertiary)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'transparent';
        }}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          ) : (
            <ChevronRight size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          )
        ) : (
          <span style={{ width: 12, flexShrink: 0 }} />
        )}

        <span style={{ color: 'var(--accent)' }}>&lt;{node.tag}</span>
        {node.id && (
          <span style={{ color: 'var(--warning)' }}>#{node.id}</span>
        )}
        {node.classes && node.classes.length > 0 && (
          <span style={{ color: 'var(--success)', opacity: 0.8 }}>
            .{node.classes.slice(0, 2).join('.')}
            {node.classes.length > 2 ? `+${node.classes.length - 2}` : ''}
          </span>
        )}
        <span style={{ color: 'var(--accent)' }}>&gt;</span>

        {!hasChildren && node.textContent && (
          <span
            style={{
              color: 'var(--text-muted)',
              fontSize: 11,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 120,
            }}
          >
            {node.textContent}
          </span>
        )}
      </div>

      {expanded &&
        hasChildren &&
        node.children.map((child, i) => (
          <TreeNode key={`${child.tag}-${i}`} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}

export default function DOMTab({ tabInfo = {}, domData, onScanPage }) {
  const [scanning, setScanning] = useState(false);
  const [selectorInput, setSelectorInput] = useState('');
  const [selectorResult, setSelectorResult] = useState(null);
  const [mutations, setMutations] = useState([]);
  const [message, setMessage] = useState(null);

  const handleScan = useCallback(async () => {
    if (!tabInfo.tabId) {
      setMessage({ type: 'warning', text: 'No active tab found.' });
      return;
    }

    setScanning(true);
    setMessage(null);

    try {
      if (onScanPage) {
        await onScanPage();
        setMessage({ type: 'success', text: 'Page scanned successfully.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: `Scan failed: ${err.message}` });
    } finally {
      setScanning(false);
    }
  }, [tabInfo.tabId, onScanPage]);

  const handleTestSelector = useCallback(async () => {
    if (!selectorInput.trim() || !tabInfo.tabId) return;

    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tabInfo.tabId },
        func: (sel) => {
          try {
            const els = document.querySelectorAll(sel);
            return { count: els.length, valid: true };
          } catch {
            return { count: 0, valid: false };
          }
        },
        args: [selectorInput],
      });

      const result = results?.[0]?.result;
      setSelectorResult(result);
    } catch (err) {
      setSelectorResult({ count: 0, valid: false, error: err.message });
    }
  }, [selectorInput, tabInfo.tabId]);

  // Accept mutations from useMessages in App.jsx (pushed via props or context)
  // For demo, mutations come from the parent

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} className="animate-slide-up">
      {/* Scan button */}
      <div style={{ display: 'flex', gap: 8 }}>
        <Button
          variant="primary"
          size="md"
          icon={Scan}
          loading={scanning}
          onClick={handleScan}
          fullWidth
        >
          Scan Page
        </Button>
      </div>

      {message && (
        <StatusMessage type={message.type} dismissible onDismiss={() => setMessage(null)}>
          {message.text}
        </StatusMessage>
      )}

      {/* Element Tree */}
      {domData && (
        <Card title="Element Tree" badge={domData.children?.length || 0} collapsible>
          <div
            style={{
              maxHeight: 260,
              overflow: 'auto',
              padding: '4px 0',
            }}
          >
            <TreeNode node={domData} />
          </div>
        </Card>
      )}

      {/* Selector Tester */}
      <Card title="Selector Tester" subtitle="Test CSS selectors against the active page">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '0 10px',
                height: 32,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
              }}
            >
              <Search size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="div.my-class, #my-id..."
                value={selectorInput}
                onChange={(e) => setSelectorInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleTestSelector()}
                style={{
                  flex: 1,
                  border: 'none',
                  background: 'transparent',
                  fontSize: 12,
                  fontFamily: 'monospace',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
              />
            </div>
            <Button variant="secondary" size="md" icon={Zap} onClick={handleTestSelector}>
              Test
            </Button>
          </div>

          {selectorResult && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 12,
              }}
            >
              {selectorResult.valid ? (
                <>
                  <Badge variant={selectorResult.count > 0 ? 'success' : 'default'} size="sm">
                    {selectorResult.count}
                  </Badge>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    element{selectorResult.count !== 1 ? 's' : ''} found
                  </span>
                </>
              ) : (
                <span style={{ color: 'var(--error)', fontSize: 12 }}>
                  Invalid selector{selectorResult.error ? `: ${selectorResult.error}` : ''}
                </span>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Mutation Log */}
      <Card title="Mutation Log" badge={mutations.length || undefined} collapsible>
        {mutations.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
              padding: 20,
              color: 'var(--text-muted)',
            }}
          >
            <FileCode2 size={24} style={{ opacity: 0.3 }} />
            <p style={{ fontSize: 12 }}>No mutations recorded yet</p>
          </div>
        ) : (
          <div
            style={{
              maxHeight: 200,
              overflow: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {mutations.slice(-20).reverse().map((m, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 0',
                  fontSize: 11,
                }}
              >
                <Badge
                  variant={m.action === 'added' ? 'success' : m.action === 'removed' ? 'error' : 'info'}
                  size="sm"
                >
                  {m.action}
                </Badge>
                <span style={{ color: 'var(--text-secondary)' }}>{m.count} element(s)</span>
                <span style={{ color: 'var(--text-muted)', marginLeft: 'auto', fontSize: 10 }}>
                  {m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
