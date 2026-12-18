import { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card, CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { formatDate } from '../../utils/formatters';

export default function SettingsIntegrationsPage() {
  const { hasPermission, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [integrations, setIntegrations] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [resetting, setResetting] = useState(false);

  const load = async () => {
    try {
      const [intRes, audRes] = await Promise.all([
        api.get('/integrations'),
        api.get('/audit-logs').catch(() => ({ data: { data: [] } })),
      ]);
      setIntegrations(intRes.data.data || []);
      setAuditLogs(audRes.data.data || []);
    } catch {
      // Handled by global 401/toast
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/integrations'),
      api.get('/audit-logs').catch(() => ({ data: { data: [] } })),
    ])
      .then(([intRes, audRes]) => {
        if (!cancelled) {
          setIntegrations(intRes.data.data || []);
          setAuditLogs(audRes.data.data || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const { data } = await api.post('/system/reset-demo');
      if (data?.data?.token) {
        localStorage.setItem('homevilla-token', data.data.token);
        await refreshUser();
      }
      showToast('Demo database reset to fresh seed state', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Demo reset failed', { type: 'error' });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Settings</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Integrations &amp; audit trail</p>
        </div>
        {hasPermission('settings:manage') && (
          <Button variant="secondary" size="sm" disabled={resetting} onClick={handleResetDemo}>
            <RefreshCw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
            Reset Demo Data
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {integrations.map((cfg) => (
          <Card key={cfg.id}>
            <CardHeader
              title={cfg.name}
              subtitle={cfg.category}
              action={<Badge status={cfg.status}>{cfg.status}</Badge>}
            />
            <p className="text-xs text-[var(--hv-text-muted)]">{cfg.notes}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Audit Trail"
          action={<ShieldAlert className="h-4 w-4 text-[var(--hv-text-muted)]" />}
        />
        <div className="divide-y divide-[var(--hv-border)] max-h-80 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
              <div>
                <p className="font-medium">{log.summary}</p>
                <p className="text-[11px] text-[var(--hv-text-muted)]">
                  {log.action} • {log.entityType} • By {log.actorName} ({log.actorRole})
                </p>
              </div>
              <span className="text-[11px] text-[var(--hv-text-muted)] shrink-0">
                {formatDate(log.createdAt, true)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
