import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Columns3, PhoneCall, Plus, Search, Sparkles, Table2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import CallWorkflowModal from '../../components/calling/CallWorkflowModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { TableSkeleton } from '../../components/ui/Skeleton';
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

export default function LeadsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [leads, setLeads] = useState([]);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // table | kanban
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailLead, setDetailLead] = useState(null);
  const [callingLead, setCallingLead] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [followUpAt, setFollowUpAt] = useState('');

  const [newLead, setNewLead] = useState({
    customerName: '',
    phone: '',
    email: '',
    source: 'PHONE_CALL',
    preferredLocation: '',
    configuration: '2 BHK',
    budgetLabel: '',
    temperature: 'WARM',
    notes: '',
  });

  const loadLeads = async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (sourceFilter) params.source = sourceFilter;
      const { data } = await api.get('/leads', { params });
      setLeads(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const params = { limit: 100 };
    if (statusFilter) params.status = statusFilter;
    if (sourceFilter) params.source = sourceFilter;
    api
      .get('/leads', { params })
      .then((res) => {
        if (!cancelled) setLeads(res.data.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, sourceFilter]);

  useEffect(() => {
    if (hasPermission('leads:assign', 'users:view')) {
      api.get('/users').then((res) => setTeam(res.data.data || [])).catch(() => {});
    }
  }, [hasPermission]);

  const openLeadDetail = async (lead) => {
    try {
      const { data } = await api.get(`/leads/${lead.id}`);
      setDetailLead(data.data);
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not load lead', { type: 'error' });
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/leads', newLead);
      showToast(
        data.meta?.duplicateDetected
          ? 'Lead created (potential duplicate phone/email flagged)'
          : 'Lead created',
        { type: 'success' }
      );
      setCreateOpen(false);
      setNewLead({
        customerName: '',
        phone: '',
        email: '',
        source: 'PHONE_CALL',
        preferredLocation: '',
        configuration: '2 BHK',
        budgetLabel: '',
        temperature: 'WARM',
        notes: '',
      });
      loadLeads();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to create lead', { type: 'error' });
    }
  };

  const handleStatusChange = async (leadId, status) => {
    try {
      await api.patch(`/leads/${leadId}/status`, { status });
      showToast(`Status updated to ${status}`, { type: 'success' });
      loadLeads();
      if (detailLead?.id === leadId) openLeadDetail({ id: leadId });
    } catch (err) {
      showToast(err.friendlyMessage || 'Status update failed', { type: 'error' });
    }
  };

  const handleAssign = async (leadId, assignedEmployee) => {
    try {
      await api.post(`/leads/${leadId}/assign`, { assignedEmployee });
      showToast('Lead reassigned', { type: 'success' });
      loadLeads();
      if (detailLead?.id === leadId) openLeadDetail({ id: leadId });
    } catch (err) {
      showToast(err.friendlyMessage || 'Assignment failed', { type: 'error' });
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!detailLead || !noteText.trim()) return;
    try {
      await api.post(`/leads/${detailLead.id}/notes`, { note: noteText });
      setNoteText('');
      openLeadDetail(detailLead);
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to add note', { type: 'error' });
    }
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    if (!detailLead || !followUpAt) return;
    try {
      await api.post(`/leads/${detailLead.id}/follow-ups`, {
        scheduledAt: followUpAt,
        channel: 'CALL',
      });
      showToast('Follow-up scheduled', { type: 'success' });
      setFollowUpAt('');
      openLeadDetail(detailLead);
      loadLeads();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to schedule follow-up', { type: 'error' });
    }
  };

  const handleAiSummary = async () => {
    if (!detailLead) return;
    try {
      const { data } = await api.post(`/leads/${detailLead.id}/ai-summary`);
      setDetailLead((prev) => ({ ...prev, aiSummary: data.data.aiSummary }));
      showToast('Generated reviewable AI draft summary (offline stub)', { type: 'info' });
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to generate AI draft', { type: 'error' });
    }
  };

  const columns = [
    {
      key: 'customer',
      label: 'Customer',
      render: (row) => (
        <div>
          <p className="text-xs font-semibold">
            {row.customerName}{' '}
            {row.isPotentialDuplicate && (
              <span className="text-[10px] text-amber-500 font-normal">(Duplicate Flag)</span>
            )}
          </p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">
            {row.leadCode} • {row.phone}
          </p>
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      render: (row) => <Badge status={row.source} />,
    },
    {
      key: 'property',
      label: 'Interest',
      render: (row) => (
        <div className="text-xs max-w-[200px]">
          <p className="truncate font-medium">
            {row.interestedProperty?.title || row.preferredLocation || 'General'}
          </p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">
            {row.configuration || '—'} {row.budgetLabel ? `• ${row.budgetLabel}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'temp',
      label: 'Temp',
      render: (row) => <Badge status={row.temperature} />,
    },
    {
      key: 'status',
      label: 'Stage',
      render: (row) => <Badge status={row.status} />,
    },
    {
      key: 'owner',
      label: 'Assigned',
      render: (row) => (
        <span className="text-xs text-[var(--hv-text-muted)]">
          {row.assignedEmployee?.name || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'followUp',
      label: 'Next Follow-up',
      render: (row) => (
        <span className="text-xs text-[var(--hv-text-muted)]">
          {formatDate(row.nextFollowUpAt, true)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Leads</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Customer pipeline &amp; follow-ups</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[var(--hv-accent-soft)] text-[var(--hv-accent)] font-medium'
                  : 'text-[var(--hv-text-muted)]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[var(--hv-accent-soft)] text-[var(--hv-accent)] font-medium'
                  : 'text-[var(--hv-text-muted)]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
          </div>
          {hasPermission('leads:create') && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Add Lead
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadLeads();
          }}
          className="relative flex-1 min-w-[220px] max-w-sm"
        >
          <Search className="h-3.5 w-3.5 text-[var(--hv-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, code..."
            className="w-full h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] pl-8 pr-3 text-xs"
          />
        </form>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs"
        >
          <option value="">All Sources</option>
          <option value="WEBSITE">Website</option>
          <option value="PHONE_CALL">Phone Call</option>
          <option value="CHANNEL_PARTNER">Channel Partner</option>
          <option value="REFERRAL">Referral</option>
          <option value="WHATSAPP">WhatsApp</option>
          <option value="WALK_IN">Walk-in</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs"
        >
          <option value="">All Stages</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{humanizeEnum(s)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : viewMode === 'table' ? (
        <DataTable
          columns={columns}
          rows={leads}
          onRowClick={openLeadDetail}
          empty={<EmptyState title="No leads found" description="Create a lead or submit a public website enquiry." />}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {LEAD_STATUSES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage);
            return (
              <div
                key={stage}
                className="w-64 shrink-0 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-sidebar)] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{humanizeEnum(stage)}</span>
                  <Badge tone="neutral">{stageLeads.length}</Badge>
                </div>
                <div className="space-y-2">
                  {stageLeads.map((item) => (
                    <Card
                      key={item.id}
                      padding="p-3"
                      className="cursor-pointer hover:border-[var(--hv-accent)]/60"
                    >
                      <div onClick={() => openLeadDetail(item)} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">{item.customerName}</span>
                          <Badge status={item.temperature} />
                        </div>
                        <p className="text-[11px] text-[var(--hv-text-muted)] truncate">
                          {item.interestedProperty?.title || item.preferredLocation || item.phone}
                        </p>
                        <div className="flex items-center justify-between">
                          <Badge status={item.source} />
                          <span className="text-[10px] text-[var(--hv-text-muted)]">
                            {item.assignedEmployee?.name?.split(' ')[0] || '—'}
                          </span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Lead Modal */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Lead">
        <form onSubmit={handleCreateLead} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Customer Name" required value={newLead.customerName} onChange={(e) => setNewLead({ ...newLead, customerName: e.target.value })} />
            <Input label="Phone" required value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email" type="email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} />
            <Select label="Source" value={newLead.source} onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}>
              <option value="PHONE_CALL">Phone Call</option>
              <option value="WALK_IN">Walk-in</option>
              <option value="REFERRAL">Referral</option>
              <option value="CHANNEL_PARTNER">Channel Partner</option>
              <option value="CAMPAIGN">Campaign</option>
              <option value="PORTAL">Portal</option>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Location" value={newLead.preferredLocation} onChange={(e) => setNewLead({ ...newLead, preferredLocation: e.target.value })} />
            <Input label="Config" value={newLead.configuration} onChange={(e) => setNewLead({ ...newLead, configuration: e.target.value })} />
            <Select label="Temperature" value={newLead.temperature} onChange={(e) => setNewLead({ ...newLead, temperature: e.target.value })}>
              <option value="HOT">Hot</option>
              <option value="WARM">Warm</option>
              <option value="COLD">Cold</option>
            </Select>
          </div>
          <Input label="Budget" value={newLead.budgetLabel} onChange={(e) => setNewLead({ ...newLead, budgetLabel: e.target.value })} placeholder="e.g. ₹2.5 Cr - ₹3 Cr" />
          <Textarea label="Notes" value={newLead.notes} onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Lead</Button>
          </div>
        </form>
      </Dialog>

      {/* Lead Detail Dialog */}
      <Dialog
        open={Boolean(detailLead)}
        onClose={() => setDetailLead(null)}
        title={detailLead ? `${detailLead.customerName} (${detailLead.leadCode})` : 'Lead'}
        subtitle={detailLead ? `${detailLead.phone} • ${detailLead.email || 'No email'}` : ''}
        maxWidth="max-w-2xl"
      >
        {detailLead && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)]/50 p-3">
              <div className="text-xs">
                <p className="font-semibold">
                  Next Action: {humanizeEnum(detailLead.nextAction || 'CALL_BACK')}
                </p>
                <p className="text-[11px] text-[var(--hv-text-muted)]">
                  Attempts: {detailLead.callAttemptsCount || 0} • Last Contact: {formatDate(detailLead.lastContactedAt, true)}
                </p>
              </div>
              {hasPermission('calls:make') && (
                <Button
                  size="sm"
                  disabled={detailLead.doNotCall}
                  onClick={() => setCallingLead(detailLead)}
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  {detailLead.doNotCall ? 'DNC Opted Out' : 'Call & Log Activity'}
                </Button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {hasPermission('leads:update') ? (
                <Select
                  label="Stage"
                  value={detailLead.status}
                  onChange={(e) => handleStatusChange(detailLead.id, e.target.value)}
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{humanizeEnum(s)}</option>
                  ))}
                </Select>
              ) : (
                <div>
                  <p className="text-xs font-medium text-[var(--hv-text)] mb-1.5">Stage</p>
                  <Badge status={detailLead.status} />
                </div>
              )}
              {team.length > 0 && hasPermission('leads:assign') && (
                <Select
                  label="Assigned Employee"
                  value={detailLead.assignedEmployee?.id || ''}
                  onChange={(e) => handleAssign(detailLead.id, e.target.value)}
                >
                  <option value="">Select Employee</option>
                  {team.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </Select>
              )}
            </div>

            {detailLead.interestedProperty && (
              <div className="rounded-lg border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)]/50 p-3 text-xs">
                <p className="font-semibold">
                  Property: {detailLead.interestedProperty.title} ({detailLead.interestedProperty.propertyCode})
                </p>
                <p className="text-[var(--hv-text-muted)]">
                  {detailLead.interestedProperty.locality}, {detailLead.interestedProperty.city}
                </p>
              </div>
            )}

            {/* Reviewable AI Draft */}
            {(detailLead.aiSummary?.summaryText || hasPermission('ai:review', 'leads:update')) && (
              <div className="rounded-lg border border-[var(--hv-border)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                    AI Summary Draft
                  </span>
                  {hasPermission('ai:review', 'leads:update') && (
                    <Button size="xs" variant="secondary" onClick={handleAiSummary}>
                      Generate Draft
                    </Button>
                  )}
                </div>
                {detailLead.aiSummary?.summaryText ? (
                  <p className="text-xs text-[var(--hv-text-muted)]">
                    {detailLead.aiSummary.summaryText} (Score: {detailLead.aiSummary.qualificationScore}/100)
                  </p>
                ) : (
                  <p className="text-[11px] text-[var(--hv-text-muted)]">No draft generated yet.</p>
                )}
              </div>
            )}

            {hasPermission('leads:update') && (
              <div className="grid sm:grid-cols-2 gap-3">
                <form onSubmit={handleAddNote} className="space-y-2">
                  <Textarea
                    label="Add Note"
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Enter customer note..."
                  />
                  <Button type="submit" size="sm" variant="secondary">Add Note</Button>
                </form>
                <form onSubmit={handleScheduleFollowUp} className="space-y-2">
                  <Input
                    label="Schedule Follow-up"
                    type="datetime-local"
                    value={followUpAt}
                    onChange={(e) => setFollowUpAt(e.target.value)}
                  />
                  <Button type="submit" size="sm" variant="secondary">Schedule</Button>
                </form>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold mb-2">Activity Timeline</h3>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {(detailLead.activities || []).map((act) => (
                  <div key={act.id} className="border-l-2 border-[var(--hv-border)] pl-3 py-1 text-xs">
                    <p className="font-medium">{act.title}</p>
                    <p className="text-[11px] text-[var(--hv-text-muted)]">{act.description}</p>
                    <p className="text-[10px] text-[var(--hv-text-muted)]">{formatDate(act.createdAt, true)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <CallWorkflowModal
        open={Boolean(callingLead)}
        onClose={() => setCallingLead(null)}
        lead={callingLead}
        onSaved={() => {
          loadLeads();
          if (detailLead) openLeadDetail(detailLead);
        }}
      />
    </div>
  );
}
