import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select } from '../../components/ui/FormControls';
import { formatDate, formatINR } from '../../utils/formatters';

export default function BookingsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('bookings:manage');
  const [bookings, setBookings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ customerName: '', customerPhone: '', propertyId: '', unitLabel: '', dealValue: '', tokenAmount: '' });

  const load = async () => {
    const [bRes, pRes] = await Promise.all([
      api.get('/bookings'),
      canManage ? api.get('/properties', { params: { limit: 50 } }) : Promise.resolve({ data: { data: [] } }),
    ]);
    setBookings(bRes.data.data || []);
    setProperties(pRes.data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/bookings'),
      canManage ? api.get('/properties', { params: { limit: 50 } }) : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([bRes, pRes]) => {
        if (!cancelled) {
          setBookings(bRes.data.data || []);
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
      await api.post('/bookings', form);
      showToast('Booking recorded', { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to record booking', { type: 'error' });
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}`, { status });
      showToast(`Booking ${status}`, { type: 'info' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const columns = [
    { key: 'code', label: 'Booking', render: (r) => <div><p className="text-xs font-semibold">{r.bookingCode}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{formatDate(r.bookingDate)}</p></div> },
    { key: 'customer', label: 'Customer', render: (r) => <div><p className="text-xs font-medium">{r.customerName}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.customerPhone}</p></div> },
    { key: 'prop', label: 'Property / Unit', render: (r) => <div className="text-xs"><p>{r.property?.title || '—'}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.unitLabel}</p></div> },
    { key: 'value', label: 'Deal / Token', render: (r) => <div className="text-xs"><p className="font-semibold">{formatINR(r.dealValue)}</p><p className="text-[11px] text-[var(--hv-text-muted)]">Token: {formatINR(r.tokenAmount)}</p></div> },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    ...(canManage
      ? [
          {
            key: 'actions',
            label: 'Action',
            render: (r) =>
              r.status !== 'CANCELLED' && r.status !== 'COMPLETED' ? (
                <div className="flex gap-1.5">
                  <Button size="xs" variant="secondary" onClick={() => updateStatus(r.id, 'BOOKED')}>Mark Booked</Button>
                  <Button size="xs" variant="ghost" onClick={() => updateStatus(r.id, 'CANCELLED')}>Cancel</Button>
                </div>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">Bookings</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Deal records &amp; token tracking</p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Record Booking
          </Button>
        )}
      </div>

      <DataTable columns={columns} rows={bookings} empty={<EmptyState title="No bookings recorded" />} />

      <Dialog open={open} onClose={() => setOpen(false)} title="Record Deal Booking">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Customer Name" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
            <Input label="Customer Phone" required value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
          </div>
          <Select label="Property" required value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })}>
            <option value="">Select Property</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>{p.title} ({p.propertyCode})</option>
            ))}
          </Select>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Unit Label" value={form.unitLabel} onChange={(e) => setForm({ ...form, unitLabel: e.target.value })} placeholder="A-1402" />
            <Input label="Deal Value (INR)" type="number" required value={form.dealValue} onChange={(e) => setForm({ ...form, dealValue: e.target.value })} />
            <Input label="Token Amount" type="number" value={form.tokenAmount} onChange={(e) => setForm({ ...form, tokenAmount: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Booking</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
