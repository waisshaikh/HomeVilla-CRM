import { useEffect, useState } from 'react';
import { Download, Lock, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select } from '../../components/ui/FormControls';
import { formatDate } from '../../utils/formatters';

export default function DocumentsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canUpload = hasPermission('documents:upload');
  const [docs, setDocs] = useState([]);
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', category: 'AGREEMENT', visibility: 'PRIVATE' });

  const load = async () => {
    const { data } = await api.get('/documents');
    setDocs(data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/documents')
      .then((res) => {
        if (!cancelled) setDocs(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('title', form.title || file.name);
      fd.append('category', form.category);
      fd.append('visibility', form.visibility);
      fd.append('file', file);
      await api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Document uploaded to secure storage', { type: 'success' });
      setOpen(false);
      setFile(null);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Upload failed', { type: 'error' });
    }
  };

  const handleDownload = async (doc) => {
    try {
      const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.friendlyMessage || 'Download failed', { type: 'error' });
    }
  };

  const columns = [
    { key: 'title', label: 'Document', render: (r) => <div><p className="text-xs font-semibold">{r.title}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{r.originalName}</p></div> },
    { key: 'category', label: 'Category', render: (r) => <Badge tone="neutral">{r.category}</Badge> },
    {
      key: 'vis',
      label: 'Storage',
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs">
          {r.visibility === 'PRIVATE' && <Lock className="h-3 w-3 text-amber-500" />}
          {r.visibility}
        </span>
      ),
    },
    { key: 'by', label: 'Uploaded By', render: (r) => <span className="text-xs">{r.uploadedBy?.name || '—'}</span> },
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs">{formatDate(r.createdAt)}</span> },
    {
      key: 'dl',
      label: 'Download',
      render: (r) => (
        <Button size="xs" variant="secondary" onClick={() => handleDownload(r)}>
          <Download className="h-3 w-3" /> Download
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">Documents</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">
            Agreements, brochures &amp; mandates
          </p>
        </div>
        {canUpload && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Upload Document
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={docs}
        empty={<EmptyState title="No documents uploaded" description="Upload agreements, brochures, or owner permissions securely." />}
      />

      <Dialog open={open} onClose={() => setOpen(false)} title="Upload Document">
        <form onSubmit={handleUpload} className="space-y-3.5">
          <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="AGREEMENT">Agreement</option>
              <option value="BOOKING_DOCUMENT">Booking Document</option>
              <option value="OWNER_PERMISSION">Owner Permission</option>
              <option value="PROPERTY_BROCHURE">Property Brochure</option>
              <option value="AUCTION_DOCUMENT">Auction Document</option>
            </Select>
            <Select label="Visibility" value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })}>
              <option value="PRIVATE">Private (Auth Required)</option>
              <option value="PUBLIC">Public</option>
            </Select>
          </div>
          <input
            type="file"
            required
            accept=".pdf,image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-[var(--hv-text-muted)]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Upload</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
