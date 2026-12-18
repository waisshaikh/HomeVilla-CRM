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

export default function OwnersPartnersPage({ mode = 'owners' }) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const isOwners = mode === 'owners';
  const canManage = isOwners ? hasPermission('owners:manage') : hasPermission('partners:manage');
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', firmName: '', contactPerson: '', phone: '', email: '', ownerType: 'INDIVIDUAL', reraNumber: '', city: 'Mumbai' });

  const load = async () => {
    const { data } = await api.get(isOwners ? '/owners' : '/channel-partners');
    setRows(data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get(isOwners ? '/owners' : '/channel-partners')
      .then((res) => {
        if (!cancelled) setRows(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOwners]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post(isOwners ? '/owners' : '/channel-partners', form);
      showToast(`${isOwners ? 'Owner' : 'Channel Partner'} created`, { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save', { type: 'error' });
    }
  };

  const columns = isOwners
    ? [
        { key: 'name', label: 'Owner', render: (r) => <div><p className="text-xs font-semibold">{r.name}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.ownerCode}</p></div> },
        { key: 'contact', label: 'Contact', render: (r) => <div className="text-xs"><p>{r.phone}</p><p className="text-[var(--hv-text-muted)]">{r.email}</p></div> },
        { key: 'type', label: 'Type', render: (r) => <Badge tone="neutral">{r.ownerType}</Badge> },
        { key: 'perm', label: 'Listing Permission', render: (r) => <Badge status={r.listingPermissionGranted ? 'APPROVED' : 'PENDING'}>{r.listingPermissionGranted ? 'Granted' : 'Pending'}</Badge> },
        { key: 'note', label: 'Authorization', render: (r) => <span className="text-xs text-[var(--hv-text-muted)]">{r.authorizationNote || '—'}</span> },
      ]
    : [
        { key: 'firm', label: 'Broker Firm', render: (r) => <div><p className="text-xs font-semibold">{r.firmName}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.partnerCode}</p></div> },
        { key: 'contact', label: 'Contact Person', render: (r) => <div className="text-xs"><p>{r.contactPerson}</p><p className="text-[var(--hv-text-muted)]">{r.phone}</p></div> },
        { key: 'rera', label: 'RERA', render: (r) => <span className="text-xs">{r.reraNumber || '—'}</span> },
        { key: 'comm', label: 'Commission', render: (r) => <span className="text-xs font-medium">{r.commissionPercent}%</span> },
        { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
      ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">{isOwners ? 'Owners' : 'Channel Partners'}</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">
            {isOwners ? 'Property ownership & mandates' : 'Broker firms & commissions'}
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add {isOwners ? 'Owner' : 'Partner'}
          </Button>
        )}
      </div>

      <DataTable columns={columns} rows={rows} empty={<EmptyState title="No records found" />} />

      <Dialog open={open} onClose={() => setOpen(false)} title={`Add ${isOwners ? 'Owner' : 'Channel Partner'}`}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          {isOwners ? (
            <>
              <Input label="Owner Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Select label="Owner Type" value={form.ownerType} onChange={(e) => setForm({ ...form, ownerType: e.target.value })}>
                <option value="INDIVIDUAL">Individual</option>
                <option value="NRI">NRI</option>
                <option value="CORPORATE">Corporate</option>
                <option value="INVESTOR">Investor</option>
              </Select>
            </>
          ) : (
            <>
              <Input label="Firm Name" required value={form.firmName} onChange={(e) => setForm({ ...form, firmName: e.target.value })} />
              <Input label="Contact Person" required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
              <Input label="RERA Number" value={form.reraNumber} onChange={(e) => setForm({ ...form, reraNumber: e.target.value })} />
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
