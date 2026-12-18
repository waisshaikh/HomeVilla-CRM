import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import DataTable from '../../components/ui/DataTable';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate, formatINR } from '../../utils/formatters';

export default function RentalsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('rentals:manage');
  const [data, setData] = useState({ agreements: [], tenants: [], tickets: [] });

  const load = async () => {
    const res = await api.get('/rentals');
    setData(res.data.data || { agreements: [], tenants: [], tickets: [] });
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/rentals')
      .then((res) => {
        if (!cancelled) setData(res.data.data || { agreements: [], tenants: [], tickets: [] });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const resolveTicket = async (id) => {
    await api.patch(`/rentals/tickets/${id}`, { status: 'RESOLVED' });
    showToast('Maintenance ticket marked resolved', { type: 'success' });
    load();
  };

  const agreementColumns = [
    { key: 'code', label: 'Agreement', render: (r) => <div><p className="text-xs font-semibold">{r.agreementCode}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.property?.title}</p></div> },
    { key: 'tenant', label: 'Tenant', render: (r) => <div className="text-xs"><p>{r.tenant?.name}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.tenant?.phone}</p></div> },
    { key: 'rent', label: 'Rent / Deposit', render: (r) => <div className="text-xs"><p className="font-semibold">{formatINR(r.monthlyRent)}/mo</p><p className="text-[11px] text-[var(--hv-text-muted)]">Dep: {formatINR(r.securityDeposit)}</p></div> },
    { key: 'renewal', label: 'Renewal', render: (r) => <span className="text-xs">{formatDate(r.renewalDate)}</span> },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
  ];

  const ticketColumns = [
    { key: 'title', label: 'Ticket', render: (r) => <div><p className="text-xs font-semibold">{r.title}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.ticketCode} • {r.property?.title}</p></div> },
    { key: 'vendor', label: 'Vendor', render: (r) => <div className="text-xs"><p>{r.vendorName || 'Unassigned'}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.vendorPhone}</p></div> },
    { key: 'cost', label: 'Est. Cost', render: (r) => <span className="text-xs">{formatINR(r.estimatedCost)}</span> },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    ...(canManage
      ? [
          {
            key: 'action',
            label: 'Action',
            render: (r) =>
              r.status !== 'RESOLVED' && r.status !== 'CLOSED' ? (
                <Button size="xs" variant="secondary" onClick={() => resolveTicket(r.id)}>Resolve</Button>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-base font-semibold">Rentals</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">Lease agreements &amp; maintenance</p>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Active Lease Agreements</h2>
        <DataTable columns={agreementColumns} rows={data.agreements} empty={<EmptyState title="No rental agreements" />} />
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Maintenance Requests</h2>
        <DataTable columns={ticketColumns} rows={data.tickets} empty={<EmptyState title="No maintenance tickets" />} />
      </div>
    </div>
  );
}
