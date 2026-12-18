import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Plus, Send } from 'lucide-react';
import api, { resolveMediaUrl } from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatPropertyPrice } from '../../utils/formatters';

export default function FieldPropertiesPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canCreate = hasPermission('properties:create');
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/properties', { params: { limit: 30 } });
      setProperties(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/properties', { params: { limit: 30 } })
      .then((res) => {
        if (!cancelled) setProperties(res.data.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmitDraft = async (id) => {
    try {
      await api.post(`/properties/${id}/submit`);
      showToast('Submitted for admin approval', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not submit property', { type: 'error' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Field Properties</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Capture & track approval status</p>
        </div>
        {canCreate && (
          <Link to="/field/properties/new">
            <Button size="md">
              <Plus className="h-4 w-4" />
              Add Property
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No properties captured yet"
          description="Tap Add Property to submit a new listing from the field."
        />
      ) : (
        <div className="space-y-3">
          {properties.map((prop) => (
            <Card key={prop.id} padding="p-3.5">
              <div className="flex gap-3">
                <div className="h-20 w-24 rounded-lg bg-[var(--hv-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center">
                  {prop.images?.[0]?.url ? (
                    <img
                      src={resolveMediaUrl(prop.images[0].url)}
                      alt={prop.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-6 w-6 text-[var(--hv-text-muted)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <Badge status={prop.approvalStatus} />
                    <Badge status={prop.publishingStatus} />
                  </div>
                  <p className="text-sm font-semibold truncate">{prop.title}</p>
                  <p className="text-xs text-[var(--hv-text-muted)] flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3" />
                    {prop.locality}, {prop.city}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs font-semibold text-[var(--hv-accent)]">
                      {formatPropertyPrice(prop)}
                    </span>
                    <span className="text-[11px] text-[var(--hv-text-muted)]">
                      {prop.images?.length || 0} photos
                    </span>
                  </div>
                </div>
              </div>

              {(prop.rejectionReason || prop.editRequestNote) && (
                <div className="mt-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-xs text-rose-500">
                  Admin note: {prop.rejectionReason || prop.editRequestNote}
                </div>
              )}

              {(canCreate || hasPermission('properties:update')) &&
                (prop.approvalStatus === 'DRAFT' || prop.approvalStatus === 'REJECTED') && (
                  <div className="mt-3 pt-2.5 border-t border-[var(--hv-border)] flex justify-end">
                    <Button size="sm" onClick={() => handleSubmitDraft(prop.id)}>
                      <Send className="h-3.5 w-3.5" />
                      Submit for Approval
                    </Button>
                  </div>
                )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
