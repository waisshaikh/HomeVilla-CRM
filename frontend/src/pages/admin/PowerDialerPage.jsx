import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Pause,
  PhoneForwarded,
  Play,
  Plus,
  Square,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import CallWorkflowModal from '../../components/calling/CallWorkflowModal';
import { Card, CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Textarea } from '../../components/ui/FormControls';

export default function PowerDialerPage() {
  const { user, hasPermission } = useAuth();
  const { showToast } = useToast();

  const [campaigns, setCampaigns] = useState([]);
  const [telephonyStatus, setTelephonyStatus] = useState(null);
  const [eligibleLeads, setEligibleLeads] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [activeDial, setActiveDial] = useState({
    open: false,
    lead: null,
    callSession: null,
    campaignId: null,
    scriptText: '',
  });

  const [form, setForm] = useState({
    name: '',
    dailyCallingLimit: '120',
    leadAttemptLimit: '5',
    retryIntervalMinutes: '180',
    callingHoursStart: '09:30',
    callingHoursEnd: '19:30',
    callerIdNumber: '+91 22 4001 9900',
    language: 'English / Hindi',
    budgetLimitINR: '5000',
    scriptText:
      'Hello, this is {agentName} from Homevilla Realty following up on your property search. Are you available for a quick 2-minute call?',
  });

  const load = async () => {
    const [cRes, sRes] = await Promise.all([
      api.get('/dialer/campaigns'),
      api.get('/calls/status').catch(() => ({ data: { data: null } })),
    ]);
    setCampaigns(cRes.data.data || []);
    setTelephonyStatus(sRes.data?.data?.telephony || null);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/dialer/campaigns'),
      api.get('/calls/status').catch(() => ({ data: { data: null } })),
    ])
      .then(([cRes, sRes]) => {
        if (!cancelled) {
          setCampaigns(cRes.data.data || []);
          setTelephonyStatus(sRes.data?.data?.telephony || null);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePreviewEligible = async () => {
    try {
      const { data } = await api.get('/dialer/eligible-leads');
      setEligibleLeads(data.data || []);
      setPreviewOpen(true);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load eligible leads', { type: 'error' });
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      await api.post('/dialer/campaigns', form);
      showToast('Power Dialer campaign created', { type: 'success' });
      setCreateOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to create campaign', { type: 'error' });
    }
  };

  const handleTransition = async (id, action) => {
    try {
      await api.post(`/dialer/campaigns/${id}/transition`, { action });
      showToast(`Campaign ${action.toLowerCase()}ed`, { type: 'info' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Transition failed', { type: 'error' });
    }
  };

  const handleAvailability = async (campaign, currentlyAvailable) => {
    try {
      await api.post(`/dialer/campaigns/${campaign.id}/availability`, {
        available: !currentlyAvailable,
      });
      showToast(!currentlyAvailable ? 'Agent marked Available' : 'Agent marked Unavailable', {
        type: 'info',
      });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not update availability', { type: 'error' });
    }
  };

  const handleDialNext = async (campaign) => {
    try {
      const { data } = await api.post(`/dialer/campaigns/${campaign.id}/dial-next`);
      if (data.data.completed) {
        showToast(data.data.message, { type: 'info' });
        load();
        return;
      }
      setActiveDial({
        open: true,
        lead: data.data.lead,
        callSession: data.data.callSession.callLog,
        campaignId: campaign.id,
        scriptText: data.data.scriptText,
      });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not dial next lead', { type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Power / Auto Dialer</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">
            Sequential queue dialing with DNC, duplicate, retry interval, calling hours, and simultaneous-call lock protection
          </p>
        </div>

        <div className="flex gap-2">
          {hasPermission('dialer:manage') && (
            <>
              <Button size="sm" variant="secondary" onClick={handlePreviewEligible}>
                <Users className="h-3.5 w-3.5" /> Preview Eligible Leads
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> New Dialer Campaign
              </Button>
            </>
          )}
        </div>
      </div>

      {!telephonyStatus?.isConfigured && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-500">Cloud Telephony Provider: NOT CONFIGURED</p>
            <p className="text-[var(--hv-text-muted)] mt-0.5">
              Power Dialer queue controls, guardrails, and sequential dispatch are active in CRM mode. Calls remain <strong>Manual / Unverified</strong> until cloud telephony credentials & webhooks are connected.
            </p>
          </div>
        </div>
      )}

      {campaigns.length === 0 ? (
        <EmptyState title="No dialer campaigns created" description="Create an admin-controlled dialer campaign to manage calling queues." />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {campaigns.map((camp) => {
            const isAvailable = (camp.availableAgents || []).some(
              (a) => String(a.id || a) === String(user?.id)
            );
            return (
              <Card key={camp.id} className="space-y-4">
                <CardHeader
                  title={camp.name}
                  subtitle={`${camp.campaignCode} • Caller ID: ${camp.callerIdNumber} • ${camp.language}`}
                  action={<Badge status={camp.status} />}
                />

                <div className="grid grid-cols-3 gap-2 text-xs rounded-lg border border-[var(--hv-border)] p-3">
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Queue Progress</p>
                    <p className="font-semibold">{camp.currentIndex} / {camp.queueLeadIds?.length || 0}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Limits (Day / Lead)</p>
                    <p className="font-semibold">{camp.dailyCallingLimit} / {camp.leadAttemptLimit}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Budget Used</p>
                    <p className="font-semibold">₹{camp.budgetUsedINR} / ₹{camp.budgetLimitINR}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Calling Hours</p>
                    <p className="font-semibold">{camp.callingHoursStart}–{camp.callingHoursEnd}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Retry Interval</p>
                    <p className="font-semibold">{camp.retryIntervalMinutes} mins</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">Dialed / Connected</p>
                    <p className="font-semibold">{camp.totalDialed} / {camp.totalConnected}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hv-border)]">
                  <div className="flex flex-wrap gap-1.5">
                    {hasPermission('dialer:manage') && (
                      <>
                        {camp.status === 'DRAFT' || camp.status === 'STOPPED' ? (
                          <Button size="xs" onClick={() => handleTransition(camp.id, 'START')}>
                            <Play className="h-3 w-3" /> Start
                          </Button>
                        ) : camp.status === 'PAUSED' ? (
                          <Button size="xs" onClick={() => handleTransition(camp.id, 'RESUME')}>
                            <Play className="h-3 w-3" /> Resume
                          </Button>
                        ) : camp.status === 'RUNNING' ? (
                          <Button size="xs" variant="secondary" onClick={() => handleTransition(camp.id, 'PAUSE')}>
                            <Pause className="h-3 w-3" /> Pause
                          </Button>
                        ) : null}

                        {camp.status !== 'STOPPED' && camp.status !== 'COMPLETED' && (
                          <Button size="xs" variant="danger" onClick={() => handleTransition(camp.id, 'STOP')}>
                            <Square className="h-3 w-3" /> Stop
                          </Button>
                        )}
                      </>
                    )}

                    <Button
                      size="xs"
                      variant={isAvailable ? 'outlineAccent' : 'secondary'}
                      onClick={() => handleAvailability(camp, isAvailable)}
                    >
                      {isAvailable ? 'Agent: Available' : 'Agent: Paused'}
                    </Button>
                  </div>

                  {camp.status === 'RUNNING' && (
                    <Button size="sm" onClick={() => handleDialNext(camp)}>
                      <PhoneForwarded className="h-3.5 w-3.5" /> Dial Next Lead
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Preview Eligible Leads */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Eligible Dialer Queue (${eligibleLeads.length})`} maxWidth="max-w-xl">
        <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
          {eligibleLeads.length === 0 ? (
            <p className="text-[var(--hv-text-muted)]">No leads currently meet dialer eligibility rules.</p>
          ) : (
            eligibleLeads.map((l) => (
              <div key={l.id} className="rounded-lg border border-[var(--hv-border)] p-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{l.customerName} ({l.leadCode})</p>
                  <p className="text-[11px] text-[var(--hv-text-muted)]">
                    Attempts: {l.callAttemptsCount || 0} • {l.preferredLocation || 'Any'}
                  </p>
                </div>
                <Badge status={l.status} />
              </div>
            ))
          )}
        </div>
      </Dialog>

      {/* Create Campaign */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Power Dialer Campaign" maxWidth="max-w-xl">
        <form onSubmit={handleCreateCampaign} className="space-y-3.5">
          <Input label="Campaign Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Bandra West Hot Enquiries" />
          <div className="grid grid-cols-3 gap-3">
            <Input label="Daily Limit" type="number" value={form.dailyCallingLimit} onChange={(e) => setForm({ ...form, dailyCallingLimit: e.target.value })} />
            <Input label="Attempt Limit" type="number" value={form.leadAttemptLimit} onChange={(e) => setForm({ ...form, leadAttemptLimit: e.target.value })} />
            <Input label="Retry (mins)" type="number" value={form.retryIntervalMinutes} onChange={(e) => setForm({ ...form, retryIntervalMinutes: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Start Hour" type="time" value={form.callingHoursStart} onChange={(e) => setForm({ ...form, callingHoursStart: e.target.value })} />
            <Input label="End Hour" type="time" value={form.callingHoursEnd} onChange={(e) => setForm({ ...form, callingHoursEnd: e.target.value })} />
            <Input label="Budget Cap (INR)" type="number" value={form.budgetLimitINR} onChange={(e) => setForm({ ...form, budgetLimitINR: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Business Caller ID" value={form.callerIdNumber} onChange={(e) => setForm({ ...form, callerIdNumber: e.target.value })} />
            <Input label="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
          </div>
          <Textarea label="Calling Script" rows={3} value={form.scriptText} onChange={(e) => setForm({ ...form, scriptText: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Campaign</Button>
          </div>
        </form>
      </Dialog>

      <CallWorkflowModal
        open={activeDial.open}
        onClose={() => setActiveDial((prev) => ({ ...prev, open: false }))}
        lead={activeDial.lead}
        initialCallSession={activeDial.callSession}
        campaignId={activeDial.campaignId}
        scriptText={activeDial.scriptText}
        onSaved={load}
      />
    </div>
  );
}
