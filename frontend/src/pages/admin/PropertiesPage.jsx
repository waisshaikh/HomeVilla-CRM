import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ExternalLink, Globe, Plus, Search, Send, Upload } from 'lucide-react';
import api, { resolveMediaUrl } from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import ImageLightboxDialog from '../../components/ui/ImageLightboxDialog';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { formatPropertyPrice } from '../../utils/formatters';

export default function PropertiesPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [properties, setProperties] = useState([]);
  const [syncLogs, setSyncLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [lightbox, setLightbox] = useState({ open: false, images: [], index: 0, title: '' });
  const [photos, setPhotos] = useState([]);

  const [form, setForm] = useState({
    title: '',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    configuration: '3 BHK',
    bedrooms: '3',
    bathrooms: '3',
    carpetAreaSqFt: '1320',
    price: '',
    rent: '',
    locality: '',
    city: 'Mumbai',
    address: '',
    reraNumber: '',
    ownerName: '',
    ownerPhone: '',
    description: '',
    submitForApproval: true,
  });

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (approvalFilter) params.approvalStatus = approvalFilter;
      const { data } = await api.get('/properties', { params });
      setProperties(data.data || []);
    } finally {
      setLoading(false);
    }
  }, [search, approvalFilter]);

  useEffect(() => {
    let cancelled = false;
    const params = { limit: 50 };
    if (approvalFilter) params.approvalStatus = approvalFilter;
    api
      .get('/properties', { params })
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
  }, [approvalFilter]);

  const handlePublish = async (prop) => {
    try {
      const { data } = await api.post(`/properties/${prop.id}/publish`);
      showToast(data.message || 'Published (Simulated WordPress Adapter)', { type: 'success' });
      loadProperties();
    } catch (err) {
      showToast(err.friendlyMessage || 'Publish failed', { type: 'error' });
    }
  };

  const handleUnpublish = async (prop) => {
    try {
      await api.post(`/properties/${prop.id}/unpublish`);
      showToast('Property unpublished from website', { type: 'info' });
      loadProperties();
    } catch (err) {
      showToast(err.friendlyMessage || 'Unpublish failed', { type: 'error' });
    }
  };

  const handleSubmitDraft = async (prop) => {
    try {
      await api.post(`/properties/${prop.id}/submit`);
      showToast('Submitted for approval', { type: 'success' });
      loadProperties();
    } catch (err) {
      showToast(err.friendlyMessage || 'Submit failed', { type: 'error' });
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      photos.forEach((f) => fd.append('photos', f));
      await api.post('/properties', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Property saved', { type: 'success' });
      setCreateOpen(false);
      setPhotos([]);
      loadProperties();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to create property', { type: 'error' });
    }
  };

  const openSyncLogs = async () => {
    setLogsOpen(true);
    try {
      const { data } = await api.get('/properties/sync-logs');
      setSyncLogs(data.data || []);
    } catch {
      setSyncLogs([]);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Property',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          {row.images?.[0]?.url ? (
            <button
              type="button"
              onClick={() =>
                setLightbox({
                  open: true,
                  images: row.images,
                  index: 0,
                  title: row.title,
                })
              }
              aria-label={`Open photos for ${row.title}`}
              className="h-10 w-14 rounded-lg bg-[var(--hv-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in border border-transparent hover:border-[var(--hv-accent)] transition-colors"
            >
              <img src={resolveMediaUrl(row.images[0].url)} alt={row.title} className="h-full w-full object-cover" />
            </button>
          ) : (
            <div className="h-10 w-14 rounded-lg bg-[var(--hv-surface-subtle)] overflow-hidden shrink-0 flex items-center justify-center">
              <Building2 className="h-4 w-4 text-[var(--hv-text-muted)]" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{row.title}</p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">
              {row.propertyCode} • {row.locality}, {row.city}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'specs',
      label: 'Type / Price',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold">{formatPropertyPrice(row)}</p>
          <p className="text-[11px] text-[var(--hv-text-muted)]">
            {row.listingType} • {row.configuration}
          </p>
        </div>
      ),
    },
    {
      key: 'approval',
      label: 'Approval',
      render: (row) => <Badge status={row.approvalStatus} />,
    },
    {
      key: 'availability',
      label: 'Availability',
      render: (row) => <Badge status={row.availabilityStatus} />,
    },
    {
      key: 'publishing',
      label: 'Website Sync',
      render: (row) => (
        <div className="space-y-1">
          <Badge status={row.publishingStatus} />
          {row.publishingStatus === 'PUBLISHED' && (
            <p className="text-[10px] text-[var(--hv-text-muted)]">
              {row.isSimulatedPublish ? 'SIMULATED WP' : 'WordPress'}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.approvalStatus === 'DRAFT' && hasPermission('properties:create', 'properties:update') && (
            <Button size="xs" variant="secondary" onClick={() => handleSubmitDraft(row)}>
              <Send className="h-3 w-3" /> Submit
            </Button>
          )}
          {row.approvalStatus === 'APPROVED' &&
            row.publishingStatus !== 'PUBLISHED' &&
            hasPermission('properties:publish') && (
              <Button size="xs" onClick={() => handlePublish(row)}>
                <Globe className="h-3 w-3" /> Publish
              </Button>
            )}
          {row.publishingStatus === 'PUBLISHED' && (
            <>
              <Link
                to={`/properties/${row.slug}`}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--hv-border)] px-2 text-xs hover:bg-[var(--hv-surface-subtle)]"
              >
                <ExternalLink className="h-3 w-3" /> View
              </Link>
              {hasPermission('properties:publish') && (
                <Button size="xs" variant="ghost" onClick={() => handleUnpublish(row)}>
                  Unpublish
                </Button>
              )}
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Properties</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Inventory, approvals &amp; publishing</p>
        </div>
        <div className="flex items-center gap-2">
          {hasPermission('properties:publish', 'settings:view') && (
            <Button variant="secondary" size="sm" onClick={openSyncLogs}>
              Sync Logs
            </Button>
          )}
          {hasPermission('properties:create') && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Add Property
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadProperties();
          }}
          className="relative flex-1 min-w-[220px] max-w-sm"
        >
          <Search className="h-3.5 w-3.5 text-[var(--hv-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search property code, title, locality..."
            className="w-full h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] pl-8 pr-3 text-xs"
          />
        </form>
        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value)}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs"
        >
          <option value="">All Approval Statuses</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="DRAFT">Draft</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <DataTable
          columns={columns}
          rows={properties}
          empty={<EmptyState title="No properties found" description="Add a property or adjust filters." />}
        />
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Property Listing" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-3 gap-3">
            <Select label="Listing" value={form.listingType} onChange={(e) => setForm({ ...form, listingType: e.target.value })}>
              <option value="SALE">Sale</option>
              <option value="RENT">Rent</option>
            </Select>
            <Select label="Type" value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })}>
              <option value="APARTMENT">Apartment</option>
              <option value="VILLA">Villa</option>
              <option value="PENTHOUSE">Penthouse</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="PLOT">Plot</option>
            </Select>
            <Input label="Config" value={form.configuration} onChange={(e) => setForm({ ...form, configuration: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Locality" required value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} />
            <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            {form.listingType === 'SALE' ? (
              <Input label="Price (INR)" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            ) : (
              <Input label="Rent (INR/mo)" type="number" value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Owner Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
            <Input label="Owner Phone" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} />
          </div>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="flex items-center gap-2 rounded-lg border border-dashed border-[var(--hv-border)] p-3 text-xs cursor-pointer">
            <Upload className="h-4 w-4 text-[var(--hv-accent)]" />
            <span>
              {photos.length
                ? `${photos.length}/7 photo(s) selected`
                : 'Upload property photos (up to 7 JPEG/PNG/WebP)'}
            </span>
            <input
              type="file"
              multiple
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const selected = Array.from(e.target.files || []);
                if (selected.length > 7) {
                  showToast('Maximum 7 photos allowed per property. First 7 selected.', { type: 'info' });
                }
                setPhotos(selected.slice(0, 7));
              }}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Save & Submit</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={logsOpen} onClose={() => setLogsOpen(false)} title="Website Publishing Sync Logs" maxWidth="max-w-2xl">
        <div className="space-y-2.5">
          {syncLogs.length === 0 ? (
            <p className="text-xs text-[var(--hv-text-muted)]">No publishing sync events yet.</p>
          ) : (
            syncLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-[var(--hv-border)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{log.property?.title || 'Property'}</span>
                  <div className="flex gap-1.5">
                    <Badge status={log.adapterMode} />
                    <Badge status={log.status === 'SUCCESS' ? 'APPROVED' : 'FAILED'} />
                  </div>
                </div>
                <p className="text-[var(--hv-text-muted)]">{log.message}</p>
                {log.externalId && (
                  <p className="text-[11px] text-[var(--hv-text-muted)]">External ID: {log.externalId}</p>
                )}
              </div>
            ))
          )}
        </div>
      </Dialog>

      <ImageLightboxDialog
        open={lightbox.open}
        images={lightbox.images}
        initialIndex={lightbox.index}
        title={lightbox.title}
        onClose={() => setLightbox((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
