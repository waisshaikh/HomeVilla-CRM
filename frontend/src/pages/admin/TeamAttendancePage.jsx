import { useEffect, useState } from 'react';
import { Check, Plus, Shield, X } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import DataTable from '../../components/ui/DataTable';
import Dialog from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/FormControls';
import { formatDate, humanizeEnum } from '../../utils/formatters';

export default function TeamAttendancePage({ mode = 'team' }) {
  const { user, hasPermission } = useAuth();
  const { showToast } = useToast();
  const isTeam = mode === 'team';

  const canManageUsers = hasPermission('users:manage');
  const canManageRoles = hasPermission('roles:manage');
  const canViewUsers = hasPermission('users:view');
  const canSelfAttendance = hasPermission('attendance:self');
  const canManageAttendance = hasPermission('attendance:manage');

  const [teamTab, setTeamTab] = useState(canViewUsers ? 'members' : 'roles');
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permCatalog, setPermCatalog] = useState({ all: [], groups: [] });
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [draftPerms, setDraftPerms] = useState([]);
  const [savingPerms, setSavingPerms] = useState(false);

  const [attendance, setAttendance] = useState({ records: [], leaves: [], myToday: null });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', roleName: 'SALES_EXECUTIVE', department: 'Sales' });
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });

  const load = async () => {
    if (isTeam) {
      const [uRes, rRes, pRes] = await Promise.all([
        canViewUsers ? api.get('/users').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
        canManageRoles ? api.get('/roles').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
        canManageRoles ? api.get('/permissions').catch(() => ({ data: { data: { all: [], groups: [] } } })) : Promise.resolve({ data: { data: { all: [], groups: [] } } }),
      ]);
      setUsers(uRes.data.data || []);
      const roleList = rRes.data.data || [];
      setRoles(roleList);
      setPermCatalog(pRes.data.data || { all: [], groups: [] });
      if (roleList.length > 0 && !selectedRoleId) {
        const firstEditable = roleList.find((r) => r.name !== 'SUPER_ADMIN') || roleList[0];
        setSelectedRoleId(firstEditable.id);
        setDraftPerms(firstEditable.permissions || []);
      }
    } else {
      const { data } = await api.get('/attendance');
      setAttendance(data.data || { records: [], leaves: [], myToday: null });
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (isTeam) {
      Promise.all([
        canViewUsers ? api.get('/users').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
        canManageRoles ? api.get('/roles').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
        canManageRoles ? api.get('/permissions').catch(() => ({ data: { data: { all: [], groups: [] } } })) : Promise.resolve({ data: { data: { all: [], groups: [] } } }),
      ]).then(([uRes, rRes, pRes]) => {
        if (cancelled) return;
        setUsers(uRes.data.data || []);
        const roleList = rRes.data.data || [];
        setRoles(roleList);
        setPermCatalog(pRes.data.data || { all: [], groups: [] });
        if (roleList.length > 0) {
          const firstEditable = roleList.find((r) => r.name !== 'SUPER_ADMIN') || roleList[0];
          setSelectedRoleId(firstEditable.id);
          setDraftPerms(firstEditable.permissions || []);
        }
      });
    } else {
      api
        .get('/attendance')
        .then((res) => {
          if (!cancelled) setAttendance(res.data.data || { records: [], leaves: [], myToday: null });
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [isTeam, canViewUsers, canManageRoles]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      showToast('Team member created (password: Homevilla@123)', { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to create user', { type: 'error' });
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await api.patch(`/users/${member.id}`, { isActive: !member.isActive });
      showToast(`${member.name} ${member.isActive ? 'deactivated' : 'activated'}`, { type: 'info' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Update failed', { type: 'error' });
    }
  };

  const handleRoleChange = async (memberId, roleName) => {
    try {
      await api.patch(`/users/${memberId}`, { roleName });
      showToast('Member role updated', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Role update failed', { type: 'error' });
    }
  };

  const handleSelectRoleForMatrix = (roleId) => {
    setSelectedRoleId(roleId);
    const found = roles.find((r) => r.id === roleId);
    setDraftPerms(found?.permissions || []);
  };

  const handleTogglePerm = (perm) => {
    setDraftPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSaveRolePermissions = async () => {
    if (!selectedRoleId) return;
    setSavingPerms(true);
    try {
      const { data } = await api.patch(`/roles/${selectedRoleId}/permissions`, {
        permissions: draftPerms,
      });
      setRoles((prev) => prev.map((r) => (r.id === selectedRoleId ? data.data : r)));
      showToast('Role permissions updated', { type: 'success' });
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to save permissions', { type: 'error' });
    } finally {
      setSavingPerms(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      await api.post('/attendance/check-in', {
        workMode: 'OFFICE',
        locationNote: 'CRM Web Login',
        locationConsentAcknowledged: true,
      });
      showToast('Checked in', { type: 'success' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Check-in failed', { type: 'error' });
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/attendance/leaves', leaveForm);
      showToast('Leave request submitted', { type: 'success' });
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to submit leave', { type: 'error' });
    }
  };

  const handleReviewLeave = async (leaveId, status) => {
    try {
      await api.patch(`/attendance/leaves/${leaveId}`, { status });
      showToast(`Leave ${status.toLowerCase()}`, { type: 'info' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to update leave', { type: 'error' });
    }
  };

  if (isTeam) {
    const columns = [
      {
        key: 'name',
        label: 'Employee',
        render: (r) => (
          <div>
            <p className="text-xs font-semibold">{r.name}</p>
            <p className="text-[11px] text-[var(--hv-text-muted)]">{r.email}</p>
          </div>
        ),
      },
      { key: 'code', label: 'Emp ID', render: (r) => <span className="text-xs">{r.employee?.employeeCode || '—'}</span> },
      {
        key: 'role',
        label: 'Role',
        render: (r) =>
          canManageUsers && r.role !== 'SUPER_ADMIN' && r.id !== user?.id ? (
            <select
              value={r.role}
              onChange={(e) => handleRoleChange(r.id, e.target.value)}
              className="h-7 rounded-md border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2 text-xs"
            >
              <option value="DIRECTOR">Director</option>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="FIELD_AGENT">Field Agent</option>
              <option value="TELECALLER">Telecaller</option>
              <option value="PROPERTY_MANAGER">Property Manager</option>
              <option value="CUSTOMER_SUPPORT">Customer Support</option>
            </select>
          ) : (
            <Badge tone="accent">{humanizeEnum(r.role)}</Badge>
          ),
      },
      { key: 'dept', label: 'Department', render: (r) => <span className="text-xs">{r.employee?.department || '—'}</span> },
      {
        key: 'status',
        label: 'Status',
        render: (r) => <Badge status={r.isActive ? 'ACTIVE' : 'CANCELLED'}>{r.isActive ? 'Active' : 'Inactive'}</Badge>,
      },
      ...(canManageUsers
        ? [
            {
              key: 'actions',
              label: 'Action',
              render: (r) =>
                r.role !== 'SUPER_ADMIN' && r.id !== user?.id ? (
                  <Button size="xs" variant="ghost" onClick={() => handleToggleActive(r)}>
                    {r.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                ) : null,
            },
          ]
        : []),
    ];

    const selectedRole = roles.find((r) => r.id === selectedRoleId);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold">Team &amp; Roles</h1>
            <p className="text-xs text-[var(--hv-text-muted)]">Staff accounts &amp; permissions</p>
          </div>
          {canManageUsers && teamTab === 'members' && (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Add Member
            </Button>
          )}
        </div>

        {canManageRoles && (
          <div className="flex gap-2 border-b border-[var(--hv-border)] pb-3">
            {canViewUsers && (
              <button
                type="button"
                onClick={() => setTeamTab('members')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  teamTab === 'members'
                    ? 'bg-[var(--hv-accent)] text-white'
                    : 'bg-[var(--hv-card)] border border-[var(--hv-border)] text-[var(--hv-text-muted)]'
                }`}
              >
                Team Members ({users.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setTeamTab('roles')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                teamTab === 'roles'
                  ? 'bg-[var(--hv-accent)] text-white'
                  : 'bg-[var(--hv-card)] border border-[var(--hv-border)] text-[var(--hv-text-muted)]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Role Permissions
            </button>
          </div>
        )}

        {teamTab === 'members' ? (
          <DataTable columns={columns} rows={users} />
        ) : (
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hv-border)] pb-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium">Role:</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => handleSelectRoleForMatrix(e.target.value)}
                  className="h-8 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-xs font-medium"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label} ({r.name})
                    </option>
                  ))}
                </select>
              </div>
              {selectedRole?.name !== 'SUPER_ADMIN' ? (
                <Button size="sm" disabled={savingPerms} onClick={handleSaveRolePermissions}>
                  {savingPerms ? 'Saving...' : `Save Permissions (${draftPerms.length})`}
                </Button>
              ) : (
                <Badge tone="accent">Full System Access (Locked)</Badge>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {(permCatalog.groups || []).map((grp) => (
                <div key={grp.group} className="rounded-lg border border-[var(--hv-border)] p-3 space-y-2">
                  <p className="text-xs font-semibold text-[var(--hv-text)]">{grp.group}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {grp.permissions.map((perm) => {
                      const checked = selectedRole?.name === 'SUPER_ADMIN' || draftPerms.includes(perm);
                      return (
                        <label
                          key={perm}
                          className="flex items-center gap-2 text-[11px] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            disabled={selectedRole?.name === 'SUPER_ADMIN'}
                            checked={checked}
                            onChange={() => handleTogglePerm(perm)}
                            className="accent-[var(--hv-accent)]"
                          />
                          <span>{perm}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Dialog open={open} onClose={() => setOpen(false)} title="Add Team Member">
          <form onSubmit={handleCreateUser} className="space-y-3.5">
            <Input label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <Select label="Role" value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })}>
              <option value="DIRECTOR">Director</option>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="FIELD_AGENT">Field Agent</option>
              <option value="TELECALLER">Telecaller</option>
              <option value="PROPERTY_MANAGER">Property Manager</option>
              <option value="CUSTOMER_SUPPORT">Customer Support</option>
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Create Member</Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  const attColumns = [
    { key: 'user', label: 'Employee', render: (r) => <div><p className="text-xs font-semibold">{r.user?.name}</p><p className="text-[11px] text-[var(--hv-text-muted)]">{humanizeEnum(r.user?.roleName)}</p></div> },
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs">{r.dateKey}</span> },
    { key: 'in', label: 'Check-In', render: (r) => <span className="text-xs">{formatDate(r.checkInAt, true)}</span> },
    { key: 'mode', label: 'Mode', render: (r) => <Badge tone="neutral">{r.workMode}</Badge> },
    { key: 'note', label: 'Work Note', render: (r) => <span className="text-xs text-[var(--hv-text-muted)]">{r.locationNote || '—'}</span> },
  ];

  const leaveColumns = [
    { key: 'user', label: 'Employee', render: (r) => <span className="text-xs font-semibold">{r.user?.name}</span> },
    { key: 'type', label: 'Type', render: (r) => <Badge tone="neutral">{r.leaveType}</Badge> },
    { key: 'dates', label: 'Dates', render: (r) => <span className="text-xs">{formatDate(r.startDate)} → {formatDate(r.endDate)}</span> },
    { key: 'reason', label: 'Reason', render: (r) => <span className="text-xs text-[var(--hv-text-muted)]">{r.reason}</span> },
    { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
    ...(canManageAttendance
      ? [
          {
            key: 'action',
            label: 'Action',
            render: (r) =>
              r.status === 'PENDING' ? (
                <div className="flex gap-1.5">
                  <Button size="xs" onClick={() => handleReviewLeave(r.id, 'APPROVED')}>
                    <Check className="h-3 w-3" /> Approve
                  </Button>
                  <Button size="xs" variant="danger" onClick={() => handleReviewLeave(r.id, 'REJECTED')}>
                    <X className="h-3 w-3" /> Reject
                  </Button>
                </div>
              ) : null,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-semibold">Attendance</h1>
          <p className="text-xs text-[var(--hv-text-muted)]">Check-ins &amp; leave requests</p>
        </div>
        {canSelfAttendance && (
          <div className="flex gap-2">
            {!attendance.myToday && <Button size="sm" onClick={handleCheckIn}>Check In</Button>}
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>Request Leave</Button>
          </div>
        )}
      </div>

      <DataTable columns={attColumns} rows={attendance.records} />
      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Leave Requests</h2>
        <DataTable columns={leaveColumns} rows={attendance.leaves} />
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Submit Leave Request">
        <form onSubmit={handleLeaveSubmit} className="space-y-3.5">
          <Select label="Leave Type" value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
            <option value="CASUAL">Casual</option>
            <option value="SICK">Sick</option>
            <option value="EARNED">Earned</option>
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date" type="date" required value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} />
            <Input label="End Date" type="date" required value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} />
          </div>
          <Input label="Reason" required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Submit Request</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
