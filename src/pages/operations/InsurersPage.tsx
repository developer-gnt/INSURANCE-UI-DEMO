import React, { useState } from 'react';
import { Building2, Plus, Pencil, ExternalLink, Phone, Mail } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Insurer } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { Modal } from '../../components/common/Modal';

export const InsurersPage: React.FC = () => {
  const { db, addInsurer, updateInsurer } = useCRM();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Insurer | null>(null);
  const [form, setForm] = useState({
    name: '',
    code: '',
    portalUrl: '',
    supportEmail: '',
    supportPhone: '',
    relationshipManager: '',
    rmPhone: '',
    renewalProcessNote: '',
    status: 'Active' as Insurer['status'],
    portalStatus: 'OTP Required' as Insurer['portalStatus'],
  });

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      code: '',
      portalUrl: 'https://',
      supportEmail: '',
      supportPhone: '',
      relationshipManager: '',
      rmPhone: '',
      renewalProcessNote: '',
      status: 'Active',
      portalStatus: 'OTP Required',
    });
    setModalOpen(true);
  };

  const openEdit = (ins: Insurer) => {
    setEditing(ins);
    setForm({
      name: ins.name,
      code: ins.code,
      portalUrl: ins.portalUrl,
      supportEmail: ins.supportEmail,
      supportPhone: ins.supportPhone,
      relationshipManager: ins.relationshipManager,
      rmPhone: ins.rmPhone,
      renewalProcessNote: ins.renewalProcessNote,
      status: ins.status,
      portalStatus: ins.portalStatus,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) return;
    if (editing) {
      updateInsurer(editing.id, form);
    } else {
      addInsurer({ ...form, categoryFocus: ['Health', 'Motor'] });
    }
    setModalOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Insurers"
        subtitle="Master directory of partner insurance companies, relationship managers, and portal fallback rules."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin/dashboard' }, { label: 'Insurers' }]}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Insurer
          </button>
        }
      />

      <div className="mb-5 px-4 py-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600">
        <strong>Portal Integration Policy:</strong> Insurer portals requiring OTP/2FA or CAPTCHA use a controlled
        staff-assisted workflow. Automated access never bypasses insurer security controls.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {db.insurers.map((ins) => {
          const productsCount = db.products.filter((p) => p.insurerId === ins.id).length;
          const policiesCount = db.policies.filter((p) => p.insurerId === ins.id).length;

          return (
            <div
              key={ins.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#0F223A]">{ins.name}</h3>
                      <p className="text-xs font-mono text-slate-500">{ins.code}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(ins)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
                    title="Edit Insurer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={ins.status} />
                  <StatusBadge status={ins.portalStatus} />
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    RM: <strong className="text-[#0F223A]">{ins.relationshipManager}</strong> ({ins.rmPhone})
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {ins.supportEmail}
                  </p>
                  <p className="text-slate-500 leading-relaxed pt-1">{ins.renewalProcessNote}</p>
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 tabular-nums">
                  <strong>{productsCount}</strong> products · <strong>{policiesCount}</strong> policies
                </span>
                <span className="inline-flex items-center gap-1 text-[#0D8A7E] font-medium">
                  <ExternalLink className="w-3.5 h-3.5" />
                  Portal Ref
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Insurer — ${editing.name}` : 'Add Insurance Company'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Code *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship Manager</label>
              <input
                type="text"
                value={form.relationshipManager}
                onChange={(e) => setForm({ ...form, relationshipManager: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">RM Phone</label>
              <input
                type="text"
                value={form.rmPhone}
                onChange={(e) => setForm({ ...form, rmPhone: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Portal Access Mode</label>
              <select
                value={form.portalStatus}
                onChange={(e) => setForm({ ...form, portalStatus: e.target.value as Insurer['portalStatus'] })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Operational">Operational</option>
                <option value="OTP Required">OTP Required</option>
                <option value="Manual Fallback">Manual Fallback</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Process Notes</label>
              <textarea
                rows={2}
                value={form.renewalProcessNote}
                onChange={(e) => setForm({ ...form, renewalProcessNote: e.target.value })}
                className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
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
              {editing ? 'Save Changes' : 'Add Insurer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
