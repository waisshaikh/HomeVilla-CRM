import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate } from '../../utils/formatters';

export default function FieldHomePage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/overview').catch(() => ({ data: { data: null } })),
      api.get('/notifications').catch(() => ({ data: { data: [] } })),
      api.get('/attendance').catch(() => ({ data: { data: null } })),
    ])
      .then(([ov, notif, att]) => {
        setOverview(ov.data?.data);
        setNotifications((notif.data?.data || []).slice(0, 4));
        setAttendance(att.data?.data?.myToday || null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  const metrics = overview?.metrics || {};

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--hv-text-muted)]">Welcome back</p>
            <h1 className="text-lg font-semibold mt-0.5">{user?.name}</h1>
            <p className="text-xs text-[var(--hv-text-muted)] mt-0.5">
              {attendance?.checkInAt
                ? `Checked in at ${formatDate(attendance.checkInAt, true)}`
                : 'Not checked in yet today'}
            </p>
          </div>
          <Badge status={attendance?.checkInAt ? 'PRESENT' : 'PENDING'}>
            {attendance?.checkInAt ? 'On Duty' : 'Off Duty'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <Link
            to="/field/properties/new"
            className="flex items-center justify-center gap-2 rounded-xl bg-[var(--hv-accent)] text-white py-3 px-4 text-sm font-medium active:scale-[0.99] transition-transform"
          >
            <Plus className="h-4 w-4" />
            Add Property
          </Link>
          <Link
            to="/field/visits"
            className="flex items-center justify-center gap-2 rounded-xl border border-[var(--hv-border)] bg-[var(--hv-bg)] text-[var(--hv-text)] py-3 px-4 text-sm font-medium"
          >
            <MapPin className="h-4 w-4 text-[var(--hv-accent)]" />
            Site Visits ({metrics.todaysSiteVisits ?? 0})
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2.5">
        <Link to="/field/leads">
          <Card padding="p-3.5" className="text-center">
            <Users className="h-4 w-4 text-[var(--hv-accent)] mx-auto" />
            <p className="text-lg font-semibold mt-1">{metrics.totalLeads ?? 0}</p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">Assigned Leads</p>
          </Card>
        </Link>
        <Link to="/field/properties">
          <Card padding="p-3.5" className="text-center">
            <Building2 className="h-4 w-4 text-[var(--hv-accent)] mx-auto" />
            <p className="text-lg font-semibold mt-1">{metrics.pendingPropertyApprovals ?? 0}</p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">Pending Review</p>
          </Card>
        </Link>
        <Link to="/field/profile">
          <Card padding="p-3.5" className="text-center">
            <CalendarCheck className="h-4 w-4 text-[var(--hv-accent)] mx-auto" />
            <p className="text-lg font-semibold mt-1">{metrics.pendingFollowUps ?? 0}</p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">Follow-ups</p>
          </Card>
        </Link>
      </div>

      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Bell className="h-4 w-4 text-[var(--hv-accent)]" />
          <h2 className="text-sm font-semibold">Recent Updates</h2>
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs text-[var(--hv-text-muted)] py-3">No recent alerts.</p>
        ) : (
          <div className="divide-y divide-[var(--hv-border)]">
            {notifications.map((n) => (
              <div key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium">{n.title}</p>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--hv-text-muted)] shrink-0" />
                </div>
                <p className="text-[11px] text-[var(--hv-text-muted)] mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
