import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import { Input, Textarea } from '../../components/ui/FormControls';
import EmptyState from '../../components/ui/EmptyState';
import { formatDate } from '../../utils/formatters';

export default function FieldVisitsPage() {
  const { showToast } = useToast();
  const [visits, setVisits] = useState([]);
  const [completing, setCompleting] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [nextFollowUpAt, setNextFollowUpAt] = useState('');

  const load = async () => {
    const { data } = await api.get('/site-visits');
    setVisits(data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/site-visits')
      .then((res) => {
        if (!cancelled) setVisits(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const checkIn = async (visitId) => {
    try {
      await api.patch(`/site-visits/${visitId}`, {
        status: 'CHECKED_IN',
        checkInNote: 'Field agent checked in via mobile interface',
      });
      showToast('Checked in to site visit', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Check-in failed', { type: 'error' });
    }
  };

  const completeVisit = async (e) => {
    e.preventDefault();
    if (!completing) return;
    try {
      await api.patch(`/site-visits/${completing.id}`, {
        status: 'COMPLETED',
        overallFeedback: feedback,
        nextFollowUpAt: nextFollowUpAt || undefined,
      });
      showToast('Site visit completed', { type: 'success' });
      setCompleting(null);
      setFeedback('');
      setNextFollowUpAt('');
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Site Visits</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">Check in and capture customer visit feedback</p>
      </div>

      {visits.length === 0 ? (
        <EmptyState title="No scheduled site visits" description="Visits assigned to you will appear here." />
      ) : (
        <div className="space-y-3">
          {visits.map((v) => (
            <Card key={v.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{v.lead?.customerName || 'Client'}</p>
                  <p className="text-xs text-[var(--hv-text-muted)]">
                    {v.visitCode} • {formatDate(v.scheduledAt, true)}
                  </p>
                </div>
                <Badge status={v.status} />
              </div>

              {v.propertyVisits?.length > 0 && (
                <div className="space-y-1 text-xs text-[var(--hv-text-muted)]">
                  {v.propertyVisits.map((pv) => (
                    <p key={pv.id} className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                      {pv.property?.title} ({pv.property?.locality})
                    </p>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t border-[var(--hv-border)]">
                {v.status === 'SCHEDULED' && (
                  <Button size="sm" className="flex-1" onClick={() => checkIn(v.id)}>
                    <MapPin className="h-3.5 w-3.5" />
                    Check-In
                  </Button>
                )}
                {(v.status === 'SCHEDULED' || v.status === 'CHECKED_IN') && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setCompleting(v)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Record Feedback
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(completing)}
        onClose={() => setCompleting(null)}
        title="Complete Site Visit"
      >
        <form onSubmit={completeVisit} className="space-y-3.5">
          <Textarea
            label="Visit Feedback"
            required
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Client liked layout, requested pricing sheet..."
          />
          <Input
            label="Schedule Next Follow-up"
            type="datetime-local"
            value={nextFollowUpAt}
            onChange={(e) => setNextFollowUpAt(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCompleting(null)}>Cancel</Button>
            <Button type="submit">Complete Visit</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
