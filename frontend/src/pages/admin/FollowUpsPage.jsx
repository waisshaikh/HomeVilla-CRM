import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Check, PhoneCall } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import CallWorkflowModal from '../../components/calling/CallWorkflowModal';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/FormControls';
import { formatDate, humanizeEnum } from '../../utils/formatters';

export default function FollowUpsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('upcoming');
  const [data, setData] = useState({ upcoming: [], overdue: [], completed: [], all: [] });
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [reason, setReason] = useState('');
  const [callingLead, setCallingLead] = useState(null);

  const load = async () => {
    const res = await api.get('/follow-ups');
    setData(res.data.data || { upcoming: [], overdue: [], completed: [], all: [] });
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/follow-ups')
      .then((res) => {
        if (!cancelled) {
          setData(res.data.data || { upcoming: [], overdue: [], completed: [], all: [] });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleComplete = async (row) => {
    try {
      await api.patch(`/follow-ups/${row.id}/complete`, {});
      showToast('Follow-up marked completed', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      await api.patch(`/follow-ups/${rescheduleTarget.id}/reschedule`, { scheduledAt, reason });
      showToast('Follow-up rescheduled and audited', { type: 'success' });
      setRescheduleTarget(null);
      setScheduledAt('');
      setReason('');
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Reschedule failed', { type: 'error' });
    }
  };

  const handleEscalateOverdue = async () => {
    try {
      const res = await api.post('/follow-ups/escalate-overdue');
      showToast(res.data.message || 'Overdue follow-ups escalated', { type: 'info' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Escalation failed', { type: 'error' });
    }
  };

  const rows = data[tab] || [];

  const columns = [
    {
      key: 'lead',
      label: 'Customer',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold">{r.lead?.customerName || 'Lead'}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">
            {r.lead?.leadCode} • {r.lead?.phone}
          </p>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Next Action',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium">{humanizeEnum(r.nextAction || r.channel)}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)] line-clamp-1">{r.outcome || '—'}</p>
        </div>
      ),
    },
    {
      key: 'scheduled',
      label: 'Due Date & Time',
      render: (r) => (
        <div className="text-xs space-y-1">
          <p>{formatDate(r.scheduledAt, true)}</p>
          {r.rescheduleHistory?.length > 0 && (
            <p className="text-[10px] text-[var(--hv-text-muted)]">
              Rescheduled {r.rescheduleHistory.length}x
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'agent',
      label: 'Responsible',
      render: (r) => <span className="text-xs">{r.assignedTo?.name || '—'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <div className="flex gap-1">
          <Badge status={r.isOverdue ? 'OVERDUE' : r.status} />
          {r.priority === 'ESCALATED' && <Badge status="ESCALATED">Escalated</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) =>
        r.status === 'PENDING' ? (
          <div className="flex items-center gap-1.5">
            {r.lead && hasPermission('calls:make') && (
              <Button size="xs" onClick={() => setCallingLead(r.lead)}>
                <PhoneCall className="h-3 w-3" /> Call
              </Button>
            )}
            {hasPermission('leads:update', 'tasks:manage') && (
              <>
                <Button size="xs" variant="secondary" onClick={() => handleComplete(r)}>
                  <Check className="h-3 w-3" /> Done
                </Button>
                <Button size="xs" variant="ghost" onClick={() => setRescheduleTarget(r)}>
                  <CalendarClock className="h-3 w-3" /> Reschedule
                </Button>
              </>
            )}
          </div>
        ) : (
          <span className="text-xs text-[var(--hv-text-muted)]">
            {formatDate(r.completedAt, true)}
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Follow-ups</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Scheduled, overdue &amp; completed calls</p>
        </div>

        {hasPermission('leads:assign', 'settings:manage') && data.overdue?.length > 0 && (
          <Button size="sm" variant="danger" onClick={handleEscalateOverdue}>
            <AlertTriangle className="h-3.5 w-3.5" />
            Escalate Overdue ({data.overdue.length})
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--hv-border)] pb-3">
        {[
          { key: 'upcoming', label: `Upcoming (${data.upcoming?.length || 0})` },
          { key: 'overdue', label: `Overdue (${data.overdue?.length || 0})` },
          { key: 'completed', label: `Completed (${data.completed?.length || 0})` },
          { key: 'all', label: `All (${data.all?.length || 0})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              tab === item.key
                ? 'bg-[var(--hv-accent)] text-white'
                : 'bg-[var(--hv-card)] border border-[var(--hv-border)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        empty={<EmptyState title={`No ${tab} follow-ups`} description="Follow-ups auto-created from post-call activity appear here." />}
      />

      <Dialog
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Follow-up"
      >
        <form onSubmit={handleReschedule} className="space-y-3.5">
          {rescheduleTarget?.rescheduleHistory?.length > 0 && (
            <div className="rounded-lg border border-[var(--hv-border)] p-3 space-y-1 text-[11px] text-[var(--hv-text-muted)]">
              <p className="font-semibold text-[var(--hv-text)]">Previous Reschedules</p>
              {rescheduleTarget.rescheduleHistory.map((h, i) => (
                <p key={i}>
                  {formatDate(h.fromDate, true)} → {formatDate(h.toDate, true)} ({h.reason || 'No reason'})
                </p>
              ))}
            </div>
          )}
          <Input
            label="New Follow-Up Date & Time"
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
          <Input
            label="Reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Client requested afternoon callback"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit">Save Reschedule</Button>
          </div>
        </form>
      </Dialog>

      <CallWorkflowModal
        open={Boolean(callingLead)}
        onClose={() => setCallingLead(null)}
        lead={callingLead}
        onSaved={load}
      />
    </div>
  );
}
