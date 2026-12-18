import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Card, CardHeader } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatINR, humanizeEnum } from '../../utils/formatters';

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports')
      .then((res) => setReports(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-56 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-semibold">Reports</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">
          Leads, inventory, visits, bookings &amp; team performance
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Lead Source Report" subtitle="Leads by acquisition channel" />
          <div className="space-y-2.5 text-xs">
            {(reports?.leadSourceReport || []).map((item) => (
              <div key={item.source} className="flex items-center justify-between">
                <span>{humanizeEnum(item.source)}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Lead Conversion Report" subtitle={`Overall conversion: ${reports?.leadConversionReport?.conversionRate ?? 0}%`} />
          <div className="space-y-2.5 text-xs">
            {(reports?.leadConversionReport?.byStatus || []).map((item) => (
              <div key={item.status} className="flex items-center justify-between">
                <span>{humanizeEnum(item.status)}</span>
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Property Inventory Report" subtitle="Approval & publishing breakdown" />
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p>Total: <strong>{reports?.propertyInventoryReport?.total ?? 0}</strong></p>
            <p>Available: <strong>{reports?.propertyInventoryReport?.available ?? 0}</strong></p>
            <p>Pending Approval: <strong>{reports?.propertyInventoryReport?.pendingApproval ?? 0}</strong></p>
            <p>Approved: <strong>{reports?.propertyInventoryReport?.approved ?? 0}</strong></p>
            <p>Published: <strong>{reports?.propertyInventoryReport?.published ?? 0}</strong></p>
            <p>Rejected: <strong>{reports?.propertyInventoryReport?.rejected ?? 0}</strong></p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Booking & Site Visit Summary" subtitle="Deals & field activity" />
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p>Total Bookings: <strong>{reports?.bookingReport?.totalBookings ?? 0}</strong></p>
            <p>Deal Volume: <strong>{formatINR(reports?.bookingReport?.totalDealValue ?? 0)}</strong></p>
            <p>Token Collected: <strong>{formatINR(reports?.bookingReport?.totalTokenCollected ?? 0)}</strong></p>
            <p>Total Site Visits: <strong>{reports?.siteVisitReport?.total ?? 0}</strong></p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Employee Performance Report" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--hv-border)] text-[var(--hv-text-muted)]">
                <th className="py-2">Name</th>
                <th className="py-2">Role</th>
                <th className="py-2">Leads Assigned</th>
                <th className="py-2">Completed Visits</th>
                <th className="py-2">Bookings</th>
                <th className="py-2 text-right">Conversion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hv-border)]">
              {(reports?.employeePerformanceReport || []).map((emp) => (
                <tr key={emp.name}>
                  <td className="py-2.5 font-medium">{emp.name}</td>
                  <td className="py-2.5 text-[var(--hv-text-muted)]">{humanizeEnum(emp.role)}</td>
                  <td className="py-2.5">{emp.leadsAssigned}</td>
                  <td className="py-2.5">{emp.visitsDone}</td>
                  <td className="py-2.5">{emp.leadsBooked}</td>
                  <td className="py-2.5 text-right font-semibold text-[var(--hv-accent)]">{emp.conversionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
