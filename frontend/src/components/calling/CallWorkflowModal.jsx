import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  MapPin,
  Phone,
  PhoneCall,
  PhoneOff,
  Shield,
  WifiOff,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { enqueueOfflineCall } from '../../utils/offlineCallQueue';
import Dialog from '../ui/Dialog';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormControls';

const CALL_STATUS_STEPS = ['CALLING', 'RINGING', 'CONNECTED', 'COMPLETED'];

function CallWorkflowBody({
  lead,
  initialCallSession,
  campaignId,
  scriptText,
  onClose,
  onSaved,
}) {
  const { showToast } = useToast();

  const [callSession, setCallSession] = useState(initialCallSession);
  const [telephonyInfo, setTelephonyInfo] = useState(null);
  const [callStatus, setCallStatus] = useState(
    initialCallSession ? initialCallSession.status || 'CALLING' : 'IDLE'
  );
  const [initiating, setInitiating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  const [form, setForm] = useState({
    direction: 'OUTBOUND',
    outcome: 'CONNECTED',
    durationSeconds: '0',
    customerRequirements: '',
    summary: '',
    nextAction: lead.nextAction && lead.nextAction !== 'NONE' ? lead.nextAction : 'CALL_BACK',
    nextFollowUpAt: '',
    propertyId: lead.interestedProperty?.id || '',
  });

  useEffect(() => {
    if (!timerActive) return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const handleInitiateCall = async () => {
    setInitiating(true);
    try {
      const { data } = await api.post(`/calls/initiate/${lead.id}`, {
        propertyId: form.propertyId || undefined,
        campaignId: campaignId || undefined,
      });
      setCallSession(data.data.callLog);
      setTelephonyInfo(data.data.telephony);
      setCallStatus(data.data.callLog.status || 'CALLING');
      setTimerActive(true);
      showToast(data.message || 'Call session started', { type: 'info' });
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not initiate call', { type: 'error' });
    } finally {
      setInitiating(false);
    }
  };

  const handleCancelLock = async () => {
    if (callSession?.id) {
      await api.post(`/calls/${callSession.id}/release-lock`).catch(() => {});
    }
    setTimerActive(false);
    onClose?.();
  };

  const isClosing =
    form.nextAction === 'CLOSE_LEAD' || form.outcome === 'WRONG_NUMBER';

  const handleSubmitPostCall = async (e) => {
    e.preventDefault();
    if (!isClosing && !form.nextFollowUpAt) {
      showToast('Next follow-up date & time are required for every open lead', { type: 'error' });
      return;
    }

    setSaving(true);
    const finalDuration =
      Number(form.durationSeconds) > 0 ? Number(form.durationSeconds) : elapsedSeconds;

    const payload = {
      callId: callSession?.id || undefined,
      leadId: lead.id,
      campaignId: campaignId || undefined,
      propertyId: form.propertyId || undefined,
      direction: form.direction,
      outcome: form.outcome,
      durationSeconds: finalDuration,
      customerRequirements: form.customerRequirements,
      summary: form.summary,
      nextAction: form.nextAction,
      nextFollowUpAt: isClosing ? null : form.nextFollowUpAt,
    };

    try {
      if (!navigator.onLine) {
        enqueueOfflineCall(payload);
        showToast('Offline detected — call activity queued for background sync', { type: 'info' });
        setTimerActive(false);
        onSaved?.();
        onClose?.();
        return;
      }

      const { data } = await api.post('/calls/log', payload);
      showToast(data.message || 'Call logged and follow-up scheduled', { type: 'success' });
      setTimerActive(false);
      onSaved?.(data.data);
      onClose?.();
    } catch (err) {
      if (!err.response) {
        enqueueOfflineCall(payload);
        showToast('Network unreachable — call saved offline for automatic sync', { type: 'info' });
        setTimerActive(false);
        onSaved?.();
        onClose?.();
      } else {
        showToast(err.friendlyMessage || 'Failed to save call activity', { type: 'error' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)]/50 p-3.5 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Phone className="h-4 w-4 text-[var(--hv-accent)]" />
            <span>{lead.phone}</span>
            {lead.isPhoneMasked && (
              <Badge tone="neutral">
                <Shield className="h-3 w-3" /> Masked
              </Badge>
            )}
          </div>
          <div className="flex gap-1.5">
            <Badge status={lead.temperature} />
            <Badge status={lead.status} />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-2 text-[var(--hv-text-muted)]">
          <p className="flex items-center gap-1 truncate">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            {lead.interestedProperty?.title || lead.configuration || 'General Enquiry'}
          </p>
          <p className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {lead.preferredLocation || 'Any locality'}
          </p>
          <p className="truncate">Budget: {lead.budgetLabel || 'Not specified'}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--hv-border)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold">
              Virtual Caller ID: {telephonyInfo?.virtualCallerId || callSession?.virtualCallerId || '+91 22 4001 9900'}
            </p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">
              Provider: {telephonyInfo?.providerName || callSession?.providerName || 'NOT_CONFIGURED'} •{' '}
              {callSession?.verificationStatus === 'PROVIDER_CONFIRMED'
                ? 'Provider Confirmed'
                : 'Manual / Unverified until provider confirms'}
            </p>
          </div>

          {!callSession ? (
            <Button size="sm" onClick={handleInitiateCall} disabled={initiating || lead.doNotCall}>
              <PhoneCall className="h-3.5 w-3.5" />
              {initiating ? 'Connecting...' : 'Click to Call'}
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Badge status={callStatus}>{callStatus}</Badge>
              <span className="text-xs font-mono text-[var(--hv-text-muted)]">
                {Math.floor(elapsedSeconds / 60)}:{String(elapsedSeconds % 60).padStart(2, '0')}
              </span>
              {timerActive && (
                <Button
                  size="xs"
                  variant="danger"
                  onClick={() => {
                    setTimerActive(false);
                    setCallStatus('COMPLETED');
                    setForm((prev) => ({ ...prev, durationSeconds: String(elapsedSeconds) }));
                  }}
                >
                  <PhoneOff className="h-3 w-3" /> End Call
                </Button>
              )}
            </div>
          )}
        </div>

        {callSession && (
          <div className="flex flex-wrap gap-1.5">
            {CALL_STATUS_STEPS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setCallStatus(st)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium border cursor-pointer ${
                  callStatus === st
                    ? 'border-[var(--hv-accent)] bg-[var(--hv-accent-soft)] text-[var(--hv-accent)]'
                    : 'border-[var(--hv-border)] text-[var(--hv-text-muted)]'
                }`}
              >
                {st}
              </button>
            ))}
            {['BUSY', 'NO_ANSWER', 'FAILED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setCallStatus(st);
                  setTimerActive(false);
                }}
                className={`rounded-md px-2 py-0.5 text-[10px] font-medium border cursor-pointer ${
                  callStatus === st
                    ? 'border-amber-500 bg-amber-500/15 text-amber-500'
                    : 'border-[var(--hv-border)] text-[var(--hv-text-muted)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}

        {telephonyInfo && !telephonyInfo.providerConfirmed && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/25 p-2.5 text-[11px] text-amber-500">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{telephonyInfo.message}</span>
          </div>
        )}

        {scriptText && (
          <div className="rounded-lg bg-[var(--hv-bg)] border border-[var(--hv-border)] p-2.5 text-xs">
            <p className="text-[10px] uppercase tracking-wider text-[var(--hv-text-muted)] mb-1">
              Campaign Script
            </p>
            <p>{scriptText}</p>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmitPostCall} className="space-y-3.5">
        <div className="grid grid-cols-3 gap-3">
          <Select
            label="Call Outcome"
            required
            value={form.outcome}
            onChange={(e) => setForm({ ...form, outcome: e.target.value })}
          >
            <option value="CONNECTED">Connected</option>
            <option value="INTERESTED">Interested</option>
            <option value="NO_ANSWER">No Answer</option>
            <option value="BUSY">Busy</option>
            <option value="NOT_INTERESTED">Not Interested</option>
            <option value="WRONG_NUMBER">Wrong Number</option>
          </Select>
          <Select
            label="Direction"
            value={form.direction}
            onChange={(e) => setForm({ ...form, direction: e.target.value })}
          >
            <option value="OUTBOUND">Outgoing</option>
            <option value="INBOUND">Incoming</option>
          </Select>
          <Input
            label="Duration (sec)"
            type="number"
            min="0"
            value={form.durationSeconds}
            onChange={(e) => setForm({ ...form, durationSeconds: e.target.value })}
          />
        </div>

        <Input
          label="Customer Requirements (Budget, Location, Config)"
          value={form.customerRequirements}
          onChange={(e) => setForm({ ...form, customerRequirements: e.target.value })}
          placeholder="e.g. 3 BHK in Bandra West, ₹4.5 Cr budget, possession within 3 months"
        />

        <Textarea
          label="Conversation Summary"
          rows={2}
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          placeholder="Key discussion points, customer objections, preferences..."
        />

        <div className="grid sm:grid-cols-2 gap-3">
          <Select
            label="Next Action (Required)"
            required
            value={form.nextAction}
            onChange={(e) => setForm({ ...form, nextAction: e.target.value })}
          >
            <option value="CALL_BACK">Call Back</option>
            <option value="SHARE_PROPERTY">Share Property</option>
            <option value="ARRANGE_SITE_VISIT">Arrange Site Visit</option>
            <option value="SEND_WHATSAPP">Send WhatsApp</option>
            <option value="CLOSE_LEAD">Close Lead</option>
          </Select>

          {!isClosing && (
            <Input
              label="Next Follow-Up Date & Time (Required)"
              type="datetime-local"
              required={!isClosing}
              value={form.nextFollowUpAt}
              onChange={(e) => setForm({ ...form, nextFollowUpAt: e.target.value })}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hv-border)]">
          <span className="text-[11px] text-[var(--hv-text-muted)] flex items-center gap-1">
            {!navigator.onLine && <WifiOff className="h-3.5 w-3.5 text-amber-500" />}
            {navigator.onLine
              ? 'Syncs to canonical Lead Timeline & auto-creates Follow-up'
              : 'Offline mode: will queue locally and sync automatically'}
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={handleCancelLock}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Call & Follow-up'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CallWorkflowModal({
  open,
  onClose,
  lead,
  initialCallSession = null,
  campaignId = null,
  scriptText = '',
  onSaved,
}) {
  return (
    <Dialog
      open={Boolean(open && lead)}
      onClose={onClose}
      title={lead ? `Call ${lead.customerName}` : 'Call'}
      subtitle={lead ? `${lead.leadCode} • ${lead.isPhoneMasked ? 'Masked Number' : 'Direct Access'}` : ''}
      maxWidth="max-w-2xl"
    >
      {open && lead && (
        <CallWorkflowBody
          key={`${lead.id}-${initialCallSession?.id || 'new'}`}
          lead={lead}
          initialCallSession={initialCallSession}
          campaignId={campaignId}
          scriptText={scriptText}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Dialog>
  );
}
