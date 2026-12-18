import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';
import { formatDate, humanizeEnum } from '../../utils/formatters';

export default function FieldProfilePage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [todayRecord, setTodayRecord] = useState(null);
  const [locationNote, setLocationNote] = useState('Field site visit coverage');
  const [consent, setConsent] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/attendance');
      setTodayRecord(data.data?.myToday || null);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/attendance')
      .then((res) => {
        if (!cancelled) setTodayRecord(res.data.data?.myToday || null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCheckIn = async () => {
    try {
      await api.post('/attendance/check-in', {
        workMode: 'FIELD',
        locationNote,
        locationConsentAcknowledged: consent,
      });
      showToast('Attendance checked in', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Check-in failed', { type: 'error' });
    }
  };

  const handleCheckOut = async () => {
    try {
      await api.post('/attendance/check-out');
      showToast('Attendance checked out', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Check-out failed', { type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <p className="text-base font-semibold">{user?.name}</p>
        <p className="text-xs text-[var(--hv-text-muted)]">{user?.email}</p>
        <p className="text-xs text-[var(--hv-accent)] mt-1 font-medium">
          {humanizeEnum(user?.role)} • {user?.employee?.employeeCode || 'Field Staff'}
        </p>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold">Field Attendance</h2>
        <div className="rounded-lg bg-[var(--hv-surface-subtle)] p-3 text-xs text-[var(--hv-text-muted)] flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--hv-accent)] shrink-0 mt-0.5" />
          <span>
            Location notes are recorded only during approved work check-ins with explicit consent.
          </span>
        </div>

        {todayRecord ? (
          <div className="space-y-2 text-xs">
            <p>Check-in: <strong>{formatDate(todayRecord.checkInAt, true)}</strong></p>
            <p>
              Check-out:{' '}
              <strong>{todayRecord.checkOutAt ? formatDate(todayRecord.checkOutAt, true) : 'Active shift'}</strong>
            </p>
            {!todayRecord.checkOutAt && (
              <Button variant="secondary" className="w-full" onClick={handleCheckOut}>
                Check Out
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <Input
              label="Work Area / Beat Note"
              value={locationNote}
              onChange={(e) => setLocationNote(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="accent-[var(--hv-accent)]"
              />
              I acknowledge work-hours attendance location logging
            </label>
            <Button className="w-full" onClick={handleCheckIn}>
              Check In for Field Duty
            </Button>
          </div>
        )}
      </Card>

      <Button
        variant="danger"
        className="w-full"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </Button>
    </div>
  );
}
