import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  PhoneCall,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card, CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, humanizeEnum } from '../../utils/formatters';

function formatDuration(seconds = 0) {
  const s = Number(seconds) || 0;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${rem}s`;
}

export default function TelecallerDashboardPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [calls, setCalls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiDialogCall, setAiDialogCall] = useState(null);

  const [filters, setFilters] = useState({
    employeeId: '',
    branch: 'ALL',
    campaignId: '',
    dateFrom: '',
    dateTo: '',
  });

  const loadData = async (activeFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (activeFilters.employeeId) params.employeeId = activeFilters.employeeId;
      if (activeFilters.branch && activeFilters.branch !== 'ALL') params.branch = activeFilters.branch;
      if (activeFilters.campaignId) params.campaignId = activeFilters.campaignId;
      if (activeFilters.dateFrom) params.dateFrom = activeFilters.dateFrom;
      if (activeFilters.dateTo) params.dateTo = activeFilters.dateTo;

      const [repRes, callsRes] = await Promise.all([
        api.get('/reports/telecaller-performance', { params }),
        api.get('/calls', {
          params: {
            limit: 30,
            ...(activeFilters.employeeId ? { agentId: activeFilters.employeeId } : {}),
            ...(activeFilters.campaignId ? { campaignId: activeFilters.campaignId } : {}),
          },
        }),
      ]);
      setReport(repRes.data.data);
      setCalls(callsRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/reports/telecaller-performance'),
      api.get('/calls', { params: { limit: 30 } }),
      hasPermission('users:view', 'leads:assign')
        ? api.get('/users').catch(() => ({ data: { data: [] } }))
        : Promise.resolve({ data: { data: [] } }),
      hasPermission('dialer:manage', 'dialer:participate')
        ? api.get('/dialer/campaigns').catch(() => ({ data: { data: [] } }))
        : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([repRes, callsRes, usrRes, campRes]) => {
        if (!cancelled) {
          setReport(repRes.data.data);
          setCalls(callsRes.data.data || []);
          setEmployees(usrRes.data.data || []);
          setCampaigns(campRes.data.data || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasPermission]);

  const handleAnalyzeAi = async (call) => {
    try {
      const { data } = await api.post(`/calls/${call.id}/ai-analyze`);
      setAiDialogCall(data.data);
      showToast('AI analysis updated', { type: 'info' });
      loadData();
    } catch (err) {
      showToast(err.friendlyMessage || 'AI analysis failed', { type: 'error' });
    }
  };

  const handleReviewAi = async (callId) => {
    try {
      const { data } = await api.post(`/calls/${callId}/ai-review`);
      setAiDialogCall(data.data);
      showToast('AI insights marked as reviewed', { type: 'success' });
      loadData();
    } catch (err) {
      showToast(err.friendlyMessage || 'Review failed', { type: 'error' });
    }
  };

  const handlePlayRecording = async (call) => {
    try {
      const res = await api.get(`/calls/${call.id}/recording`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load private recording', { type: 'error' });
    }
  };

  const s = report?.summary || {};
  const metrics = [
    { label: 'Calls Attempted', value: s.totalAttempted ?? 0, sub: `${s.manualLoggedCount ?? 0} manual / unverified` },
    { label: 'Provider Confirmed Connected', value: s.providerConfirmedConnected ?? 0, sub: 'Webhook verified only' },
    { label: 'Unanswered / Busy / Failed', value: `${s.unansweredCount ?? 0} / ${s.busyCount ?? 0} / ${s.failedCount ?? 0}`, sub: 'Non-connected attempts' },
    { label: 'Total Talk Time', value: formatDuration(s.totalTalkSeconds), sub: `Avg: ${formatDuration(s.avgDurationSeconds)}` },
    { label: 'Leads Contacted', value: s.leadsContacted ?? 0, sub: `${s.leadsNotContacted ?? 0} not contacted` },
    { label: 'Follow-ups Done / Overdue', value: `${s.followUpsCompleted ?? 0} / ${s.followUpsOverdue ?? 0}`, sub: 'Task discipline' },
    { label: 'Qualified Leads', value: s.qualifiedLeads ?? 0, sub: `${s.offersOrNegotiation ?? 0} in negotiation` },
    { label: 'Site Visits (Booked / Attended)', value: `${s.siteVisitsRequestedOrBooked ?? 0} / ${s.siteVisitsAttended ?? 0}`, sub: `${s.conversions ?? 0} bookings closed` },
  ];

  const callColumns = [
    {
      key: 'call',
      label: 'Call / Lead',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold">{r.lead?.customerName || 'Lead'}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">
            {r.callCode} • {r.direction} • {formatDate(r.startedAt, true)}
          </p>
        </div>
      ),
    },
    {
      key: 'agent',
      label: 'Agent',
      render: (r) => <span className="text-xs">{r.agent?.name || '—'}</span>,
    },
    {
      key: 'outcome',
      label: 'Outcome & Verification',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Badge status={r.outcome} />
          <Badge status={r.verificationStatus}>
            {r.verificationStatus === 'PROVIDER_CONFIRMED' ? 'Provider Confirmed' : 'Manual / Unverified'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'duration',
      label: 'Duration / Next',
      render: (r) => (
        <div className="text-xs">
          <p>{formatDuration(r.durationSeconds)}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">{humanizeEnum(r.nextAction)}</p>
        </div>
      ),
    },
    {
      key: 'intel',
      label: 'Recording & AI',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {r.recordingStatus === 'SYNCED_ENCRYPTED' && hasPermission('calls:recording_view') ? (
            <Button size="xs" variant="secondary" onClick={() => handlePlayRecording(r)}>
              <Lock className="h-3 w-3" /> Play
            </Button>
          ) : (
            <Badge status={r.recordingStatus}>Rec: {humanizeEnum(r.recordingStatus)}</Badge>
          )}
          <Button size="xs" variant="ghost" onClick={() => setAiDialogCall(r)}>
            <Sparkles className="h-3 w-3" /> {humanizeEnum(r.aiStatus)}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-semibold">Call Analytics</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">
          Connects, qualification, visits &amp; conversions
        </p>
      </div>

      {/* Filters */}
      <Card padding="p-3.5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label className="text-[11px] text-[var(--hv-text-muted)] block mb-1">Employee</label>
            <select
              value={filters.employeeId}
              onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
              className="w-full h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs"
            >
              <option value="">All Employees</option>
              {employees.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({humanizeEnum(u.role)})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-[var(--hv-text-muted)] block mb-1">Branch</label>
            <select
              value={filters.branch}
              onChange={(e) => setFilters({ ...filters, branch: e.target.value })}
              className="w-full h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs"
            >
              <option value="ALL">All Branches</option>
              {(report?.branches || []).map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-[var(--hv-text-muted)] block mb-1">Campaign</label>
            <select
              value={filters.campaignId}
              onChange={(e) => setFilters({ ...filters, campaignId: e.target.value })}
              className="w-full h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs"
            >
              <option value="">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-[var(--hv-text-muted)] block mb-1">From Date</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className="w-full h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-[var(--hv-text-muted)] block mb-1">To Date</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className="w-full h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs"
            />
          </div>
          <Button size="sm" onClick={() => loadData(filters)}>Apply Filters</Button>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {metrics.map((m) => (
              <Card key={m.label} padding="p-4">
                <p className="text-[11px] font-medium text-[var(--hv-text-muted)]">{m.label}</p>
                <p className="text-xl font-semibold mt-1.5">{m.value}</p>
                <p className="text-[11px] text-[var(--hv-text-muted)] mt-1">{m.sub}</p>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader
              title="Employee Conversation & Outcome Matrix"
              subtitle="Quality-first evaluation: connects, qualification, site visits attended & closed deals"
              action={<TrendingUp className="h-4 w-4 text-[var(--hv-accent)]" />}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--hv-border)] text-[var(--hv-text-muted)]">
                    <th className="py-2 pr-3">Employee</th>
                    <th className="py-2 px-3">Branch</th>
                    <th className="py-2 px-3">Attempted</th>
                    <th className="py-2 px-3">Confirmed Connects</th>
                    <th className="py-2 px-3">Talk Time</th>
                    <th className="py-2 px-3">Qualified</th>
                    <th className="py-2 px-3">Visits Attended</th>
                    <th className="py-2 pl-3 text-right">Bookings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hv-border)]">
                  {(report?.agentBreakdown || []).map((emp) => (
                    <tr key={emp.userId}>
                      <td className="py-2.5 pr-3 font-medium">
                        {emp.name}{' '}
                        <span className="text-[10px] text-[var(--hv-text-muted)]">({humanizeEnum(emp.role)})</span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--hv-text-muted)]">{emp.branch}</td>
                      <td className="py-2.5 px-3">{emp.totalAttempted}</td>
                      <td className="py-2.5 px-3">{emp.providerConfirmedConnected}</td>
                      <td className="py-2.5 px-3">{formatDuration(emp.totalTalkSeconds)}</td>
                      <td className="py-2.5 px-3 font-medium">{emp.qualifiedLeads}</td>
                      <td className="py-2.5 px-3">{emp.visitsAttended}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-[var(--hv-accent)]">
                        {emp.conversions}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-1.5">
                <PhoneCall className="h-4 w-4 text-[var(--hv-accent)]" />
                Canonical Call Log & AI Review
              </h2>
              <span className="text-xs text-[var(--hv-text-muted)] flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> Recordings synced: {s.recordingsSynced ?? 0} • AI reviewed: {s.aiReviewedCount ?? 0}
              </span>
            </div>
            <DataTable columns={callColumns} rows={calls} />
          </div>
        </>
      )}

      <Dialog
        open={Boolean(aiDialogCall)}
        onClose={() => setAiDialogCall(null)}
        title={`Call Intelligence — ${aiDialogCall?.callCode || ''}`}
        subtitle={`Recording: ${aiDialogCall?.recordingStatus || 'DISABLED'} • AI Status: ${aiDialogCall?.aiStatus || 'NOT_CONFIGURED'}`}
        maxWidth="max-w-xl"
      >
        {aiDialogCall && (
          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-[var(--hv-border)] p-3 space-y-1.5">
              <p className="font-semibold">Agent Summary & Requirements</p>
              <p className="text-[var(--hv-text-muted)]">{aiDialogCall.summary || 'No manual summary'}</p>
              <p className="text-[var(--hv-text-muted)]">
                Requirements: {aiDialogCall.customerRequirements || '—'}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--hv-border)] p-3 space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                AI Extracted Intelligence
              </p>
              <p className="text-[var(--hv-text-muted)]">
                {aiDialogCall.aiInsights?.callSummary || 'Not analyzed yet.'}
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <p>Budget: <strong>{aiDialogCall.aiInsights?.extractedBudget || '—'}</strong></p>
                <p>Location: <strong>{aiDialogCall.aiInsights?.extractedLocation || '—'}</strong></p>
                <p>Preference: <strong>{aiDialogCall.aiInsights?.extractedPropertyPreference || '—'}</strong></p>
                <p>Interest: <strong>{aiDialogCall.aiInsights?.interestClassification || '—'}</strong></p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {hasPermission('ai:review', 'call_reports:view') && (
                <Button size="sm" variant="secondary" onClick={() => handleAnalyzeAi(aiDialogCall)}>
                  Run AI Extraction
                </Button>
              )}
              {hasPermission('ai:review') && aiDialogCall.aiStatus !== 'REVIEWED' && (
                <Button size="sm" onClick={() => handleReviewAi(aiDialogCall.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Reviewed
                </Button>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
