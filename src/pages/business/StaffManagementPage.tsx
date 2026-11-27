import React, { useState } from 'react';
import { UserPlus, Pencil, ArrowLeftRight, Power, History } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { StaffMember } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { Modal } from '../../components/common/Modal';

export const StaffManagementPage: React.FC = () => {
  const { db, addStaff, updateStaff, reassignStaffRecords } = useCRM();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [activityStaff, setActivityStaff] = useState<StaffMember | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    roleTitle: '',
    department: 'Client Servicing' as StaffMember['department'],
    status: 'Active' as StaffMember['status'],
    targetPolicies: 30,
  });

  const [fromStaffId, setFromStaffId] = useState(db.staff[0]?.id || 'staff-1');
  const [toStaffId, setToStaffId] = useState(db.staff[1]?.id || 'staff-2');
  const [entityType, setEntityType] = useState<'clients' | 'policies' | 'renewals' | 'claims'>('clients');

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '+91 98201 ',
      roleTitle: 'Advisory Executive',
      department: 'Client Servicing',
      status: 'Active',
      targetPolicies: 25,
    });
    setModalOpen(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditing(s);
    setForm({
      name: s.name,
      email: s.email,
      phone: s.phone,
      roleTitle: s.roleTitle,
      department: s.department,
      status: s.status,
      targetPolicies: s.targetPolicies,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    if (editing) {
      updateStaff(editing.id, form);
    } else {
      addStaff({
        ...form,
        joinedDate: new Date().toISOString().slice(0, 10),
        policiesHandledDisplay: 0,
      });
    }
    setModalOpen(false);
  };

  const handleReassign = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromStaffId === toStaffId) return;
    reassignStaffRecords(fromStaffId, toStaffId, entityType);
    setReassignOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Staff Management"
        subtitle="Manage advisor accounts, activation status, portfolio assignments, and workload visibility."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin/dashboard' }, { label: 'Staff Management' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => setReassignOpen(true)}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#0D8A7E]" />
              Bulk Reassign
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Add Staff
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {db.staff.map((st) => {
          const clientCount = db.clients.filter((c) => c.assignedStaffId === st.id).length;
          const policyCount = db.policies.filter((p) => p.assignedStaffId === st.id).length;
          const renewalCount = db.renewals.filter(
            (r) => r.assignedStaffId === st.id && r.status !== 'Completed'
          ).length;
          const claimCount = db.claims.filter(
            (cl) => cl.assignedStaffId === st.id && !['Settled', 'Rejected'].includes(cl.status)
          ).length;

          return (
            <div
              key={st.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#06363D] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {st.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F223A]">{st.name}</h3>
                      <p className="text-xs text-slate-500">{st.roleTitle}</p>
                    </div>
                  </div>
                  <StatusBadge status={st.status} />
                </div>

                <div className="mt-3 text-xs text-slate-600 space-y-1">
                  <p>{st.email}</p>
                  <p className="tabular-nums">{st.phone} · {st.department}</p>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 text-center bg-[#F8FAFC] rounded-xl p-2.5 border border-slate-100">
                  <div>
                    <p className="text-sm font-bold text-[#0F223A] tabular-nums">{clientCount}</p>
                    <p className="text-[10px] text-slate-500">Clients</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F223A] tabular-nums">{policyCount}</p>
                    <p className="text-[10px] text-slate-500">Policies</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-700 tabular-nums">{renewalCount}</p>
                    <p className="text-[10px] text-slate-500">Renewals</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-violet-700 tabular-nums">{claimCount}</p>
                    <p className="text-[10px] text-slate-500">Claims</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActivityStaff(st)}
                  className="text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65] inline-flex items-center gap-1"
                >
                  <History className="w-3.5 h-3.5" />
                  View Activity
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(st)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Edit Staff"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateStaff(st.id, { status: st.status === 'Active' ? 'Inactive' : 'Active' })
                    }
                    className={`p-1.5 rounded-lg border transition-colors ${
                      st.status === 'Active'
                        ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                    }`}
                    title={st.status === 'Active' ? 'Deactivate Staff' : 'Activate Staff'}
                  >
                    <Power className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Staff Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff — ${editing.name}` : 'Add Staff Member'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value as StaffMember['department'] })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Renewals">Renewals</option>
                <option value="Claims">Claims</option>
                <option value="Client Servicing">Client Servicing</option>
                <option value="Operations">Operations</option>
                <option value="Management">Management</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role Title</label>
              <input
                type="text"
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              {editing ? 'Save Changes' : 'Add Staff'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Reassignment Modal */}
      <Modal
        isOpen={reassignOpen}
        onClose={() => setReassignOpen(false)}
        title="Bulk Reassign Workload"
        subtitle="Transfer clients, policies, renewals, or claims between staff advisors."
        size="sm"
      >
        <form onSubmit={handleReassign} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Record Type</label>
            <select
              value={entityType}
              onChange={(e) =>
                setEntityType(e.target.value as 'clients' | 'policies' | 'renewals' | 'claims')
              }
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              <option value="clients">Clients</option>
              <option value="policies">Policies</option>
              <option value="renewals">Renewals</option>
              <option value="claims">Claims</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">From Staff</label>
            <select
              value={fromStaffId}
              onChange={(e) => setFromStaffId(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              {db.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">To Staff</label>
            <select
              value={toStaffId}
              onChange={(e) => setToStaffId(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              {db.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReassignOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Transfer Records
            </button>
          </div>
        </form>
      </Modal>

      {/* Staff Activity Modal */}
      <Modal
        isOpen={Boolean(activityStaff)}
        onClose={() => setActivityStaff(null)}
        title={`Recent Activity — ${activityStaff?.name}`}
        size="md"
      >
        {activityStaff && (
          <div className="space-y-3">
            {db.activities.filter((a) => a.actorStaffId === activityStaff.id).length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No recent actions logged for this staff member.</p>
            ) : (
              db.activities
                .filter((a) => a.actorStaffId === activityStaff.id)
                .map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0F223A]">{a.title}</p>
                      <span className="text-[11px] text-slate-400 tabular-nums">{a.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                  </div>
                ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
