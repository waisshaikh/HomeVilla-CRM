import { useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Check,
  MapPin,
  Phone,
  PhoneCall,
  RefreshCw,
  Shield,
  WifiOff,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { getOfflineCallQueue, syncOfflineCallQueue } from '../../utils/offlineCallQueue';
import CallWorkflowModal from '../../components/calling/CallWorkflowModal';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/FormControls';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate, humanizeEnum } from '../../utils/formatters';

const LEAD_STATUSES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'SITE_VISIT_SCHEDULED',
  'NEGOTIATION',
  'BOOKED',
  'ON_HOLD',
  'LOST',
];

export default function FieldLeadsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('leads'); // leads | followups
  const [leads, setLeads] = useState([]);
  const [followUps, setFollowUps] = useState({ upcoming: [], overdue: [], completed: [] });
  const [callingLead, setCallingLead] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleAt, setRescheduleAt] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [offlineCount, setOfflineCount] = useState(() => getOfflineCallQueue().length);
  const [syncing, setSyncing] = useState(false);

  const reloadAll = async () => {
    const [lRes, fRes] = await Promise.all([
      api.get('/leads', { params: { limit: 40 } }),
      api.get('/follow-ups').catch(() => ({ data: { data: { upcoming: [], overdue: [], completed: [] } } })),
    ]);
    setLeads(lRes.data.data || []);
    setFollowUps(fRes.data.data || { upcoming: [], overdue: [], completed: [] });
    setOfflineCount(getOfflineCallQueue().length);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/leads', { params: { limit: 40 } }),
      api.get('/follow-ups').catch(() => ({ data: { data: { upcoming: [], overdue: [], completed: [] } } })),
    ])
      .then(([lRes, fRes]) => {
        if (!cancelled) {
          setLeads(lRes.data.data || []);
          setFollowUps(fRes.data.data || { upcoming: [], overdue: [], completed: [] });
        }
      })
      .catch(() => {});

    const handleOnline = async () => {
      if (getOfflineCallQueue().length > 0) {
        try {
          const res = await syncOfflineCallQueue();
          if (res.synced > 0) {
            showToast(`Synced ${res.synced} offline call log(s)`, { type: 'success' });
            reloadAll();
          }
        } catch {
          // Will retry later
        }
      }
    };
    window.addEventListener('online', handleOnline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnline);
    };
  }, [showToast]);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await syncOfflineCallQueue();
      showToast(`Synced ${res.synced} offline call(s)`, { type: 'success' });
      reloadAll();
    } catch (err) {
      showToast(err.friendlyMessage || 'Sync failed', { type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const updateStatus = async (leadId, status) => {
    try {
      await api.patch(`/leads/${leadId}/status`, { status });
      showToast(`Status updated to ${status}`, { type: 'success' });
      reloadAll();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      await api.patch(`/follow-ups/${rescheduleTarget.id}/reschedule`, {
        scheduledAt: rescheduleAt,
        reason: rescheduleReason,
      });
      showToast('Follow-up rescheduled', { type: 'success' });
      setRescheduleTarget(null);
      setRescheduleAt('');
      setRescheduleReason('');
      reloadAll();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not reschedule', { type: 'error' });
    }
  };

  const handleCompleteFollowUp = async (id) => {
    try {
      await api.patch(`/follow-ups/${id}/complete`, {});
      showToast('Follow-up completed', { type: 'success' });
      reloadAll();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to complete follow-up', { type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold">Field Calling & Leads</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">
            Click-to-call, post-call logging & follow-up tasks
          </p>
        </div>
        {offlineCount > 0 && (
          <Button size="sm" variant="outlineAccent" onClick={handleManualSync} disabled={syncing}>
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sync ({offlineCount})
          </Button>
        )}
      </div>

      {!navigator.onLine && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-2 text-xs text-amber-500">
          <WifiOff className="h-4 w-4 shrink-0" />
          Offline mode active: call logs are saved on device and will sync automatically.
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('leads')}
          className={`rounded-xl py-2.5 text-xs font-semibold border cursor-pointer ${
            tab === 'leads'
              ? 'bg-[var(--hv-accent)] text-white border-transparent'
              : 'bg-[var(--hv-card)] text-[var(--hv-text-muted)] border-[var(--hv-border)]'
          }`}
        >
          Assigned Leads ({leads.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('followups')}
          className={`rounded-xl py-2.5 text-xs font-semibold border cursor-pointer ${
            tab === 'followups'
              ? 'bg-[var(--hv-accent)] text-white border-transparent'
              : 'bg-[var(--hv-card)] text-[var(--hv-text-muted)] border-[var(--hv-border)]'
          }`}
        >
          Follow-ups ({(followUps.overdue?.length || 0) + (followUps.upcoming?.length || 0)})
        </button>
      </div>

      {tab === 'leads' ? (
        leads.length === 0 ? (
          <EmptyState title="No leads assigned" description="Assigned leads will appear here." />
        ) : (
          <div className="space-y-3">
            {leads.map((lead) => (
              <Card key={lead.id} padding="p-4" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{lead.customerName}</p>
                    <p className="text-xs text-[var(--hv-text-muted)]">
                      {lead.leadCode} • {lead.budgetLabel || 'Budget N/A'}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Badge status={lead.temperature} />
                    <Badge status={lead.status} />
                  </div>
                </div>

                <div className="space-y-1 text-xs text-[var(--hv-text-muted)]">
                  <p className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[var(--hv-accent)] shrink-0" />
                    <span className="truncate">
                      {lead.interestedProperty?.title || lead.configuration || 'General Enquiry'}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>{lead.preferredLocation || 'Any location'}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--hv-text)]">
                    <Phone className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                    {lead.phone}
                    {lead.isPhoneMasked && (
                      <Shield className="h-3 w-3 text-[var(--hv-text-muted)]" title="Masked for privacy" />
                    )}
                  </span>
                  <span className="text-[11px] text-[var(--hv-text-muted)]">
                    Next: {formatDate(lead.nextFollowUpAt, true)}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2.5 border-t border-[var(--hv-border)]">
                  <Button
                    size="md"
                    className="flex-1"
                    disabled={lead.doNotCall}
                    onClick={() => setCallingLead(lead)}
                  >
                    <PhoneCall className="h-4 w-4" />
                    {lead.doNotCall ? 'DNC Blocked' : 'Call & Log'}
                  </Button>
                  <Select
                    value={lead.status}
                    onChange={(e) => updateStatus(lead.id, e.target.value)}
                    className="w-36"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>{humanizeEnum(s)}</option>
                    ))}
                  </Select>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {followUps.overdue?.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">
                Overdue ({followUps.overdue.length})
              </p>
              {followUps.overdue.map((f) => (
                <Card key={f.id} padding="p-3.5" className="border-rose-500/40 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{f.lead?.customerName}</p>
                      <p className="text-xs text-[var(--hv-text-muted)]">
                        {humanizeEnum(f.nextAction)} • Due {formatDate(f.scheduledAt, true)}
                      </p>
                    </div>
                    <Badge status="OVERDUE" />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => handleCompleteFollowUp(f.id)}>
                      <Check className="h-3.5 w-3.5" /> Complete
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setRescheduleTarget(f)}>
                      <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--hv-text-muted)] uppercase tracking-wider">
              Upcoming ({followUps.upcoming?.length || 0})
            </p>
            {(followUps.upcoming || []).length === 0 ? (
              <EmptyState title="No upcoming follow-ups" />
            ) : (
              followUps.upcoming.map((f) => (
                <Card key={f.id} padding="p-3.5" className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">{f.lead?.customerName}</p>
                      <p className="text-xs text-[var(--hv-text-muted)]">
                        {humanizeEnum(f.nextAction)} • {formatDate(f.scheduledAt, true)}
                      </p>
                    </div>
                    <Badge status="PENDING" />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => handleCompleteFollowUp(f.id)}>
                      <Check className="h-3.5 w-3.5" /> Mark Done
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setRescheduleTarget(f)}>
                      Reschedule
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      <CallWorkflowModal
        open={Boolean(callingLead)}
        onClose={() => setCallingLead(null)}
        lead={callingLead}
        onSaved={reloadAll}
      />

      <Dialog
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Follow-up"
      >
        <form onSubmit={handleReschedule} className="space-y-3.5">
          <Input
            label="New Date & Time"
            type="datetime-local"
            required
            value={rescheduleAt}
            onChange={(e) => setRescheduleAt(e.target.value)}
          />
          <Input
            label="Reason (Audit Trail)"
            required
            value={rescheduleReason}
            onChange={(e) => setRescheduleReason(e.target.value)}
            placeholder="Customer requested callback tomorrow morning"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit">Save Reschedule</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
