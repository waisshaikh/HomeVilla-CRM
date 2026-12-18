import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/FormControls';
import { formatDate, formatINR } from '../../utils/formatters';

export default function AuctionsSupportMarketingPage({ mode = 'auctions' }) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage =
    mode === 'auctions'
      ? hasPermission('auctions:manage')
      : mode === 'marketing'
        ? hasPermission('marketing:manage')
        : hasPermission('support:manage');
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', bankName: '', locality: '', city: 'Mumbai', reservePrice: '', emdAmount: '', auctionDate: '', name: '', channel: 'WEBSITE', budget: '', customerName: '', customerPhone: '', subject: '' });

  const endpoint =
    mode === 'auctions'
      ? '/auctions'
      : mode === 'marketing'
        ? '/marketing/campaigns'
        : '/support/tickets';

  const load = async () => {
    const { data } = await api.get(endpoint);
    setRows(data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get(endpoint)
      .then((res) => {
        if (!cancelled) setRows(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [endpoint]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post(endpoint, form);
      showToast('Record created', { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save', { type: 'error' });
    }
  };

  const columns =
    mode === 'auctions'
      ? [
          { key: 'title', label: 'Auction Property', render: (r) => <div><p className="text-xs font-semibold">{r.title}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.auctionCode} • {r.locality}, {r.city}</p></div> },
          { key: 'bank', label: 'Bank', render: (r) => <span className="text-xs">{r.bankName}</span> },
          { key: 'price', label: 'Reserve / EMD', render: (r) => <div className="text-xs"><p className="font-semibold">{formatINR(r.reservePrice)}</p><p className="text-[11px] text-[var(--hv-text-muted)]">EMD: {formatINR(r.emdAmount)}</p></div> },
          { key: 'date', label: 'Auction Date', render: (r) => <span className="text-xs">{formatDate(r.auctionDate)}</span> },
          { key: 'status', label: 'Review', render: (r) => <Badge status={r.reviewStatus} /> },
        ]
      : mode === 'marketing'
        ? [
            { key: 'name', label: 'Campaign', render: (r) => <div><p className="text-xs font-semibold">{r.name}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.campaignCode}</p></div> },
            { key: 'channel', label: 'Channel', render: (r) => <Badge tone="accent">{r.channel}</Badge> },
            { key: 'budget', label: 'Budget', render: (r) => <span className="text-xs">{formatINR(r.budget)}</span> },
            { key: 'leads', label: 'Leads / Conv.', render: (r) => <span className="text-xs">{r.leadsGenerated} / {r.conversions}</span> },
            { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
          ]
        : [
            { key: 'subject', label: 'Ticket', render: (r) => <div><p className="text-xs font-semibold">{r.subject}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.ticketCode}</p></div> },
            { key: 'cust', label: 'Customer', render: (r) => <div className="text-xs"><p>{r.customerName}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.customerPhone}</p></div> },
            { key: 'cat', label: 'Category', render: (r) => <Badge tone="neutral">{r.category}</Badge> },
            { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
          ];

  const titles = {
    auctions: ['Auctions', 'Bank notices, reserve prices & EMD dates'],
    marketing: ['Marketing', 'Campaign sources & lead attribution'],
    support: ['Support', 'Handover & customer tickets'],
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">{titles[mode][0]}</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">{titles[mode][1]}</p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Entry
          </Button>
        )}
      </div>

      <DataTable columns={columns} rows={rows} empty={<EmptyState title="No records yet" />} />

      <Dialog open={open} onClose={() => setOpen(false)} title={`Add ${titles[mode][0]}`}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          {mode === 'auctions' && (
            <>
              <Input label="Property Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <Input label="Bank Name" required value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Locality" required value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} />
                <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Reserve Price" type="number" required value={form.reservePrice} onChange={(e) => setForm({ ...form, reservePrice: e.target.value })} />
                <Input label="EMD" type="number" required value={form.emdAmount} onChange={(e) => setForm({ ...form, emdAmount: e.target.value })} />
                <Input label="Auction Date" type="date" required value={form.auctionDate} onChange={(e) => setForm({ ...form, auctionDate: e.target.value })} />
              </div>
            </>
          )}
          {mode === 'marketing' && (
            <>
              <Input label="Campaign Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input label="Budget (INR)" type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
            </>
          )}
          {mode === 'support' && (
            <>
              <Input label="Customer Name" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
              <Input label="Customer Phone" required value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
              <Input label="Subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
