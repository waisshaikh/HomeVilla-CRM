import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import EmptyState from '../../components/ui/EmptyState';
import { Input, Select, Textarea } from '../../components/ui/FormControls';
import { formatDate } from '../../utils/formatters';

export default function TasksPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('tasks:manage');
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', assignedTo: '', priority: 'MEDIUM', dueDate: '' });

  const load = async () => {
    const [tRes, uRes] = await Promise.all([
      api.get('/tasks'),
      canManage ? api.get('/users').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
    ]);
    setTasks(tRes.data.data || []);
    setUsers(uRes.data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/tasks'),
      canManage ? api.get('/users').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
    ])
      .then(([tRes, uRes]) => {
        if (!cancelled) {
          setTasks(tRes.data.data || []);
          setUsers(uRes.data.data || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', form);
      showToast('Task created', { type: 'success' });
      setOpen(false);
      setForm({ title: '', description: '', assignedTo: '', priority: 'MEDIUM', dueDate: '' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to create task', { type: 'error' });
    }
  };

  const markComplete = async (id) => {
    try {
      await api.patch(`/tasks/${id}`, { status: 'COMPLETED' });
      showToast('Task marked completed', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Task',
      render: (r) => (
        <div>
          <p className="text-xs font-semibold">{r.title}</p>
          {r.relatedLead && (
            <p className="text-[11px] text-[var(--hv-text-muted)]">Lead: {r.relatedLead.customerName}</p>
          )}
        </div>
      ),
    },
    { key: 'assigned', label: 'Assignee', render: (r) => <span className="text-xs">{r.assignedTo?.name || '—'}</span> },
    { key: 'priority', label: 'Priority', render: (r) => <Badge status={r.priority} /> },
    {
      key: 'due',
      label: 'Due Date',
      render: (r) => (
        <div className="flex items-center gap-1.5 text-xs">
          <span>{formatDate(r.dueDate, true)}</span>
          {r.isOverdue && <Badge status="OVERDUE" />}
        </div>
      ),
    },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    ...(canManage
      ? [
          {
            key: 'actions',
            label: 'Action',
            render: (r) =>
              r.status !== 'COMPLETED' ? (
                <Button size="xs" variant="secondary" onClick={() => markComplete(r.id)}>
                  <Check className="h-3 w-3" /> Done
                </Button>
              ) : (
                <span className="text-xs text-[var(--hv-text-muted)]">Completed</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-semibold">Tasks</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Reminders &amp; overdue tracking</p>
        </div>
        {canManage && (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New Task
          </Button>
        )}
      </div>

      <DataTable columns={columns} rows={tasks} empty={<EmptyState title="No tasks pending" />} />

      <Dialog open={open} onClose={() => setOpen(false)} title="Create Task">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Assign To" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}>
              <option value="">Self</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </Select>
            <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </Select>
          </div>
          <Input label="Due Date" type="datetime-local" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
