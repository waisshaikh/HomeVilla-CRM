import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Check, Edit3, ExternalLink, Globe, ShieldCheck, X, ZoomIn } from 'lucide-react';
import api, { resolveMediaUrl } from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import ImageLightboxDialog from '../../components/ui/ImageLightboxDialog';
import { Textarea } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatDate, formatPropertyPrice, humanizeEnum } from '../../utils/formatters';

const TABS = [
  { key: 'PENDING_APPROVAL', label: 'Pending Approvals' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function PropertyApprovalsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('PENDING_APPROVAL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);
  const [lightbox, setLightbox] = useState({ open: false, images: [], index: 0, title: '' });
  const [reasonDialog, setReasonDialog] = useState({ open: false, property: null, isEditRequest: false });
  const [reasonText, setReasonText] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/properties', {
        params: { approvalStatus: activeTab, limit: 50 },
      });
      setItems(data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/properties', { params: { approvalStatus: activeTab, limit: 50 } })
      .then((res) => {
        if (!cancelled) setItems(res.data.data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  const handleApprove = async (prop) => {
    try {
      await api.post(`/properties/${prop.id}/approve`, {});
      showToast(`Approved "${prop.title}"`, { type: 'success' });
      setReviewing(null);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Approval failed', { type: 'error' });
    }
  };

  const handlePublish = async (prop) => {
    try {
      const { data } = await api.post(`/properties/${prop.id}/publish`);
      showToast(data.message || 'Published via Simulated WordPress Adapter', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Publish failed', { type: 'error' });
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    const { property, isEditRequest } = reasonDialog;
    if (!property) return;
    try {
      await api.post(`/properties/${property.id}/reject`, {
        reason: reasonText,
        isEditRequest,
      });
      showToast(isEditRequest ? 'Edit request sent' : 'Property rejected', { type: 'info' });
      setReasonDialog({ open: false, property: null, isEditRequest: false });
      setReasonText('');
      setReviewing(null);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Action failed', { type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-base font-semibold">Property Approvals</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">
          Verify photos and owner authorization before publishing
        </p>
      </div>

      <div className="flex gap-2 border-b border-[var(--hv-border)] pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === tab.key
                ? 'bg-[var(--hv-accent)] text-white'
                : 'bg-[var(--hv-card)] border border-[var(--hv-border)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={`No ${humanizeEnum(activeTab).toLowerCase()} properties`}
          description="Submissions from field employees will appear here for review."
        />
      ) : (
        <div className="grid gap-4">
          {items.map((prop) => (
            <Card key={prop.id} className="flex flex-col md:flex-row gap-4 justify-between">
              <div className="flex gap-4 min-w-0">
                {prop.images?.[0]?.url ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        open: true,
                        images: prop.images,
                        index: 0,
                        title: prop.title,
                      })
                    }
                    className="group relative h-28 w-36 rounded-lg bg-[var(--hv-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in"
                    aria-label={`Open photos for ${prop.title}`}
                  >
                    <img
                      src={resolveMediaUrl(prop.images[0].url)}
                      alt={prop.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                      <ZoomIn className="h-3 w-3" />
                      {prop.images.length}
                    </span>
                  </button>
                ) : (
                  <div className="h-28 w-36 rounded-lg bg-[var(--hv-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center">
                    <Building2 className="h-7 w-7 text-[var(--hv-text-muted)]" />
                  </div>
                )}

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={prop.approvalStatus} />
                    <Badge status={prop.publishingStatus} />
                    <span className="text-[11px] text-[var(--hv-text-muted)]">{prop.propertyCode}</span>
                  </div>
                  <h2 className="text-sm font-semibold">{prop.title}</h2>
                  <p className="text-xs text-[var(--hv-text-muted)]">
                    {prop.locality}, {prop.city} • {prop.configuration} • {formatPropertyPrice(prop)}
                  </p>
                  <p className="text-[11px] text-[var(--hv-text-muted)]">
                    Submitted by <strong>{prop.submittedBy?.name || 'Field Agent'}</strong> on{' '}
                    {formatDate(prop.submittedAt || prop.createdAt, true)} •{' '}
                    Owner: {prop.ownerSnapshot?.name || prop.owner?.name || 'N/A'}{' '}
                    {prop.ownerSnapshot?.authorizationConfirmed ? '(Authorized)' : ''}
                  </p>
                  {(prop.rejectionReason || prop.editRequestNote) && (
                    <p className="text-xs text-rose-500">
                      Note: {prop.rejectionReason || prop.editRequestNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap md:flex-col items-end justify-center gap-2 shrink-0">
                <Button size="sm" variant="secondary" onClick={() => setReviewing(prop)}>
                  Review Details & Photos
                </Button>

                {prop.approvalStatus === 'PENDING_APPROVAL' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleApprove(prop)}>
                      <Check className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() =>
                        setReasonDialog({ open: true, property: prop, isEditRequest: false })
                      }
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                )}

                {prop.approvalStatus === 'APPROVED' &&
                  prop.publishingStatus !== 'PUBLISHED' &&
                  hasPermission('properties:publish') && (
                    <Button size="sm" onClick={() => handlePublish(prop)}>
                      <Globe className="h-3.5 w-3.5" /> Publish
                    </Button>
                  )}

                {prop.publishingStatus === 'PUBLISHED' && (
                  <Link
                    to={`/properties/${prop.slug}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hv-border)] px-3 text-xs font-medium hover:bg-[var(--hv-surface-subtle)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Public Listing
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Review Details Modal */}
      <Dialog
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={reviewing?.title || 'Review Property'}
        subtitle={reviewing ? `${reviewing.propertyCode} • ${reviewing.locality}, ${reviewing.city}` : ''}
        maxWidth="max-w-3xl"
      >
        {reviewing && (
          <div className="space-y-4">
            {reviewing.images?.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[var(--hv-text-muted)]">
                  <span>Property Photos ({reviewing.images.length})</span>
                  <span>Click any photo to open full view</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {reviewing.images.map((img, idx) => (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() =>
                        setLightbox({
                          open: true,
                          images: reviewing.images,
                          index: idx,
                          title: reviewing.title,
                        })
                      }
                      aria-label={`Open full view of photo ${idx + 1}`}
                      className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)] cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[var(--hv-accent)]"
                    >
                      <img
                        src={resolveMediaUrl(img.url)}
                        alt={`${reviewing.title} photo ${idx + 1}`}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-medium text-white">
                          <ZoomIn className="h-3 w-3" />
                          Open
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs rounded-lg border border-[var(--hv-border)] p-3">
              <p>Type: <strong>{humanizeEnum(reviewing.propertyType)} ({reviewing.listingType})</strong></p>
              <p>Price/Rent: <strong>{formatPropertyPrice(reviewing)}</strong></p>
              <p>Carpet Area: <strong>{reviewing.carpetAreaSqFt || '—'} sq.ft.</strong></p>
              <p>RERA: <strong>{reviewing.reraNumber || 'Not Provided'}</strong></p>
              <p>Owner: <strong>{reviewing.ownerSnapshot?.name || '—'}</strong></p>
              <p>Owner Phone: <strong>{reviewing.ownerSnapshot?.phone || '—'}</strong></p>
            </div>

            <p className="text-xs text-[var(--hv-text-muted)]">{reviewing.description}</p>

            {reviewing.approvalStatus === 'PENDING_APPROVAL' && (
              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--hv-border)]">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setReasonDialog({ open: true, property: reviewing, isEditRequest: true })
                  }
                >
                  <Edit3 className="h-3.5 w-3.5" /> Request Edit
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    setReasonDialog({ open: true, property: reviewing, isEditRequest: false })
                  }
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
                <Button size="sm" onClick={() => handleApprove(reviewing)}>
                  <Check className="h-3.5 w-3.5" /> Approve Property
                </Button>
              </div>
            )}
          </div>
        )}
      </Dialog>

      {/* Full-screen Photo Lightbox */}
      <ImageLightboxDialog
        open={lightbox.open}
        images={lightbox.images}
        initialIndex={lightbox.index}
        title={lightbox.title}
        onClose={() => setLightbox((prev) => ({ ...prev, open: false }))}
      />

      {/* Rejection / Edit Request Reason Modal */}
      <Dialog
        open={reasonDialog.open}
        onClose={() => setReasonDialog({ open: false, property: null, isEditRequest: false })}
        title={reasonDialog.isEditRequest ? 'Request Property Edits' : 'Reject Property'}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label={reasonDialog.isEditRequest ? 'Requested Changes' : 'Rejection Reason'}
            required
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder="Specify missing photos, RERA verification, or owner authorization notes..."
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setReasonDialog({ open: false, property: null, isEditRequest: false })}
            >
              Cancel
            </Button>
            <Button type="submit" variant={reasonDialog.isEditRequest ? 'primary' : 'danger'}>
              Confirm
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
