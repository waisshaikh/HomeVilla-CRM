import { useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card, CardHeader } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/FormControls';
import { formatINR } from '../../utils/formatters';

export default function ProjectsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('projects:manage');
  const [data, setData] = useState({ projects: [], developers: [] });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', city: 'Mumbai', locality: '', reraNumber: '', developer: '', status: 'UNDER_CONSTRUCTION' });

  const load = async () => {
    const res = await api.get('/projects');
    setData(res.data.data || { projects: [], developers: [] });
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/projects')
      .then((res) => {
        if (!cancelled) setData(res.data.data || { projects: [], developers: [] });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', { ...form, developer: form.developer || null });
      showToast('Project added', { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to add project', { type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">Projects</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Developments, towers &amp; units</p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {data.projects.map((proj) => (
          <Card key={proj.id}>
            <CardHeader
              title={proj.name}
              subtitle={`${proj.projectCode} • ${proj.locality}, ${proj.city} • ${proj.developer?.name || 'Independent'}`}
              action={<Badge status={proj.status} />}
            />
            {proj.reraNumber && (
              <p className="text-xs text-[var(--hv-text-muted)] mb-3">RERA: {proj.reraNumber}</p>
            )}
            <div className="space-y-3">
              {(proj.towers || []).map((tower) => (
                <div key={tower._id || tower.name} className="rounded-lg border border-[var(--hv-border)] p-3">
                  <p className="text-xs font-semibold mb-2 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                    {tower.name} ({tower.totalFloors} Floors)
                  </p>
                  <div className="divide-y divide-[var(--hv-border)]">
                    {(tower.units || []).map((u) => (
                      <div key={u._id || u.unitNumber} className="py-1.5 flex items-center justify-between text-xs">
                        <span>
                          <strong>{u.unitNumber}</strong> • {u.configuration} • {u.carpetAreaSqFt} sq.ft.
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{formatINR(u.price)}</span>
                          <Badge status={u.availability} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="New Project">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Project Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Locality" required value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} />
            <Input label="City" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Developer" value={form.developer} onChange={(e) => setForm({ ...form, developer: e.target.value })}>
              <option value="">Select Developer</option>
              {data.developers.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            <Input label="RERA Number" value={form.reraNumber} onChange={(e) => setForm({ ...form, reraNumber: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
