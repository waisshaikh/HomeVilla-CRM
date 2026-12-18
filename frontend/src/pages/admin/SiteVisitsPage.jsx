import { useEffect, useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { formatDate } from '../../utils/formatters';

export default function SiteVisitsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('visits:manage');
  const [visits, setVisits] = useState([]);
  const [leads, setLeads] = useState([]);
  const [properties, setProperties] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ leadId: '', propertyIds: [], scheduledAt: '', notes: '' });

  const load = async () => {
    const [vRes, lRes, pRes] = await Promise.all([
      api.get('/site-visits'),
      canManage ? api.get('/leads', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
      canManage ? api.get('/properties', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
    ]);
    setVisits(vRes.data.data || []);
    setLeads(lRes.data.data || []);
    setProperties(pRes.data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/site-visits'),
      canManage ? api.get('/leads', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
      canManage ? api.get('/properties', { params: { limit: 50 } }).catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([vRes, lRes, pRes]) => {
        if (!cancelled) {
          setVisits(vRes.data.data || []);
          setLeads(lRes.data.data || []);
          setProperties(pRes.data.data || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/site-visits', form);
      showToast('Site visit scheduled', { type: 'success' });
      setOpen(false);
      setForm({ leadId: '', propertyIds: [], scheduledAt: '', notes: '' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not schedule visit', { type: 'error' });
    }
  };

  const updateVisit = async (id, status) => {
    try {
      await api.patch(`/site-visits/${id}`, { status });
      showToast(`Visit marked ${status}`, { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Visit',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold">{r.lead?.customerName || 'Customer'}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">{r.visitCode}</p>
        </div>
      ),
    },
    {
      key: 'properties',
      label: 'Properties',
      render: (r) => (
        <div className="text-xs space-y-0.5">
          {(r.propertyVisits || []).map((pv) => (
            <p key={pv.id} className="flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[var(--hv-accent)]" />
              {pv.property?.title || 'Property'}
            </p>
          ))}
        </div>
      ),
    },
    {
      key: 'when',
      label: 'Scheduled',
      render: (r) => <span className="text-xs">{formatDate(r.scheduledAt, true)}</span>,
    },
    {
      key: 'agent',
      label: 'Assigned',
      render: (r) => <span className="text-xs text-[var(--hv-text-muted)]">{r.assignedEmployee?.name || '—'}</span>,
    },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    ...(canManage
      ? [
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex gap-1.5">
                {r.status === 'SCHEDULED' && (
                  <Button size="xs" variant="secondary" onClick={() => updateVisit(r.id, 'CHECKED_IN')}>
                    Check-In
                  </Button>
                )}
                {(r.status === 'SCHEDULED' || r.status === 'CHECKED_IN') && (
                  <Button size="xs" onClick={() => updateVisit(r.id, 'COMPLETED')}>
                    Complete
                  </Button>
                )}
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">Site Visits</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Scheduled visits &amp; check-ins</p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Visit
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={visits}
        empty={<EmptyState title="No site visits scheduled" />}
      />

      <Dialog open={open} onClose={() => setOpen(false)} title="Schedule Site Visit">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Select label="Lead / Customer" required value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })}>
            <option value="">Select Lead</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>{l.customerName} ({l.phone})</option>
            ))}
          </Select>
          <div>
            <label className="text-xs font-medium block mb-1.5">Properties to Visit</label>
            <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--hv-border)] p-2 space-y-1.5">
              {properties.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.propertyIds.includes(p.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...form.propertyIds, p.id]
                        : form.propertyIds.filter((id) => id !== p.id);
                      setForm({ ...form, propertyIds: next });
                    }}
                    className="accent-[var(--hv-accent)]"
                  />
                  <span className="truncate">{p.title} ({p.locality})</span>
                </label>
              ))}
            </div>
          </div>
          <Input label="Date & Time" type="datetime-local" required value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          <Textarea label="Visit Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule Visit</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
