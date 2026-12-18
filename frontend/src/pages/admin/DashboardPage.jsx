import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  FileCheck2,
  Flame,
  KeyRound,
  LifeBuoy,
  ShieldAlert,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useContexts';
import { Card, CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, humanizeEnum } from '../../utils/formatters';

export default function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/overview')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-22 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 lg:col-span-2 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  const m = data?.metrics || {};
  const canViewLeads = hasPermission('leads:view_all', 'leads:view_assigned');
  const canViewProperties = hasPermission('properties:view');
  const canApprove = hasPermission('properties:approve');
  const canViewVisits = hasPermission('visits:view');
  const canViewBookings = hasPermission('bookings:view');
  const canViewRentals = hasPermission('rentals:view');
  const canViewSupport = hasPermission('support:view');
  const canViewReports = hasPermission('reports:view');
  const canViewExec = hasPermission('dashboard:executive');
  const canViewTeamPerf =
    (canViewExec || (canViewReports && hasPermission('leads:view_all'))) &&
    (data?.employeePerformance?.length || 0) > 0;

  const kpis = [];

  if (canViewLeads) {
    kpis.push({
      label: hasPermission('leads:view_all') ? 'Total Leads' : 'My Leads',
      value: m.totalLeads ?? 0,
      sub: `${m.newLeads ?? 0} new`,
      icon: Users,
      to: '/admin/leads',
    });
    kpis.push({
      label: 'Hot Leads',
      value: m.hotLeads ?? 0,
      sub: `${m.pendingFollowUps ?? 0} follow-ups due`,
      icon: Flame,
      to: '/admin/follow-ups',
    });
  }

  if (canViewProperties) {
    kpis.push({
      label: 'Properties',
      value: m.totalProperties ?? 0,
      sub: `${m.availableProperties ?? 0} available`,
      icon: Building2,
      to: '/admin/properties',
    });
  }

  if (canApprove) {
    kpis.push({
      label: 'Pending Approvals',
      value: m.pendingPropertyApprovals ?? 0,
      sub: `${m.publishedProperties ?? 0} published`,
      icon: ShieldAlert,
      to: '/admin/property-approvals',
    });
  }

  if (canViewVisits) {
    kpis.push({
      label: "Today's Visits",
      value: m.todaysSiteVisits ?? 0,
      sub: 'Scheduled today',
      icon: CalendarCheck,
      to: '/admin/site-visits',
    });
  }

  if (canViewBookings) {
    kpis.push({
      label: 'Bookings',
      value: m.totalBookings ?? 0,
      sub: 'Active deals',
      icon: FileCheck2,
      to: '/admin/bookings',
    });
  }

  if (canViewRentals) {
    kpis.push({
      label: 'Active Leases',
      value: m.activeAgreements ?? 0,
      sub: 'Rental portfolio',
      icon: KeyRound,
      to: '/admin/rentals',
    });
    kpis.push({
      label: 'Open Maintenance',
      value: m.openMaintenanceTickets ?? 0,
      sub: 'Pending tickets',
      icon: Wrench,
      to: '/admin/rentals',
    });
  }

  if (canViewSupport) {
    kpis.push({
      label: 'Open Tickets',
      value: m.openSupportTickets ?? 0,
      sub: 'Customer support',
      icon: LifeBuoy,
      to: '/admin/support',
    });
  }

  if (canViewLeads && canViewReports) {
    kpis.push({
      label: 'Conversion Rate',
      value: `${m.conversionRate ?? 0}%`,
      sub: 'Booked / leads',
      icon: TrendingUp,
      to: '/admin/reports',
    });
  }

  const totalSourceCount = (data?.leadSources || []).reduce((acc, s) => acc + s.count, 0) || 1;
  const headingTitle = canViewExec ? 'Executive Overview' : `${humanizeEnum(user?.role || '')} Overview`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight">{headingTitle}</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Welcome, {user?.name}</p>
        </div>

        <div className="flex items-center gap-2">
          {canApprove && (
            <Link
              to="/admin/property-approvals"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs font-medium hover:bg-[var(--hv-surface-subtle)]"
            >
              Approvals ({m.pendingPropertyApprovals ?? 0})
            </Link>
          )}
          {canViewLeads && (
            <Link
              to="/admin/leads"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-3 text-xs font-medium text-white hover:bg-[var(--hv-accent-hover)]"
            >
              Leads
            </Link>
          )}
          {!canViewLeads && canViewRentals && (
            <Link
              to="/admin/rentals"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-3 text-xs font-medium text-white hover:bg-[var(--hv-accent-hover)]"
            >
              Rentals
            </Link>
          )}
          {!canViewLeads && canViewSupport && (
            <Link
              to="/admin/support"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-3 text-xs font-medium text-white hover:bg-[var(--hv-accent-hover)]"
            >
              Support Queue
            </Link>
          )}
        </div>
      </div>

      {/* Role-Scoped KPI Grid */}
      {kpis.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {kpis.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.label} to={item.to} className="group">
                <Card padding="p-3.5" className="h-full hover:border-[var(--hv-accent)]/50 transition-colors">
                  <div className="flex items-center justify-between text-[var(--hv-text-muted)]">
                    <span className="text-[11px] font-medium truncate">{item.label}</span>
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--hv-accent)]" />
                  </div>
                  <p className="text-xl font-semibold mt-1.5 tracking-tight">{item.value}</p>
                  <p className="text-[11px] text-[var(--hv-text-muted)] mt-0.5 truncate">{item.sub}</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Middle Row: Source Analytics + Pending Actions */}
      <div className="grid lg:grid-cols-3 gap-4">
        {canViewLeads && (
          <Card className="lg:col-span-2">
            <CardHeader title="Lead Sources" />
            <div className="space-y-2.5">
              {(data?.leadSources || []).map((src) => {
                const pct = Math.round((src.count / totalSourceCount) * 100);
                return (
                  <div key={src.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{humanizeEnum(src.source)}</span>
                      <span className="text-[var(--hv-text-muted)]">
                        {src.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--hv-surface-subtle)] overflow-hidden">
                      <div className="h-full rounded-full bg-[var(--hv-accent)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {(!data?.leadSources || data.leadSources.length === 0) && (
                <p className="text-xs text-[var(--hv-text-muted)]">No lead source data yet.</p>
              )}
            </div>
          </Card>
        )}

        <Card className={canViewLeads ? '' : 'lg:col-span-3'}>
          <CardHeader title="Pending Actions" />
          <div className="divide-y divide-[var(--hv-border)]">
            {(data?.pendingActions || []).map((action) => (
              <Link
                key={action.id}
                to={action.linkPath}
                className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:text-[var(--hv-accent)]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{action.title}</p>
                  <p className="text-[11px] text-[var(--hv-text-muted)] truncate mt-0.5">
                    {action.subtitle}
                  </p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--hv-text-muted)] mt-0.5" />
              </Link>
            ))}
            {(!data?.pendingActions || data.pendingActions.length === 0) && (
              <p className="text-xs text-[var(--hv-text-muted)]">No pending tasks or approvals.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Team Performance (Executive/Manager only) + Recent Activities */}
      {(canViewTeamPerf || canViewLeads) && (
        <div className="grid lg:grid-cols-3 gap-4">
          {canViewTeamPerf && (
            <Card className="lg:col-span-2">
              <CardHeader title="Team Performance" />
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--hv-border)] text-[11px] uppercase text-[var(--hv-text-muted)]">
                      <th className="py-2 pr-3">Employee</th>
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-3">Leads</th>
                      <th className="py-2 px-3">Visits</th>
                      <th className="py-2 px-3">Bookings</th>
                      <th className="py-2 pl-3 text-right">Conv.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hv-border)] text-xs">
                    {(data?.employeePerformance || []).map((emp) => (
                      <tr key={emp.userId}>
                        <td className="py-2 pr-3 font-medium">{emp.name}</td>
                        <td className="py-2 px-3 text-[var(--hv-text-muted)]">{humanizeEnum(emp.role)}</td>
                        <td className="py-2 px-3">{emp.assignedLeads}</td>
                        <td className="py-2 px-3">{emp.siteVisits}</td>
                        <td className="py-2 px-3">{emp.bookings}</td>
                        <td className="py-2 pl-3 text-right font-semibold text-[var(--hv-accent)]">
                          {emp.conversionRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {canViewLeads && (
            <Card className={canViewTeamPerf ? '' : 'lg:col-span-3'}>
              <CardHeader
                title="Recent Activity"
                action={<Activity className="h-4 w-4 text-[var(--hv-text-muted)]" />}
              />
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {(data?.recentActivities || []).map((act) => (
                  <div key={act.id} className="border-l-2 border-[var(--hv-border)] pl-3 py-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium">{act.title}</p>
                      <Badge status={act.lead?.source || 'SYSTEM'} />
                    </div>
                    <p className="text-[11px] text-[var(--hv-text-muted)] mt-0.5">{act.description}</p>
                    <p className="text-[10px] text-[var(--hv-text-muted)] mt-0.5">
                      {formatDate(act.createdAt, true)}
                    </p>
                  </div>
                ))}
                {(!data?.recentActivities || data.recentActivities.length === 0) && (
                  <p className="text-xs text-[var(--hv-text-muted)]">No recent lead activity.</p>
                )}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
