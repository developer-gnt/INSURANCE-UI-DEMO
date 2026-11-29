import React, { useState, useMemo } from 'react';
import { UserPlus, Search, Pencil, Trash2, ArrowUpRight, Link2, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { FamilyMember, FamilyRelation, KYCStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { formatShortDate } from '../../utils/formatters';

export const FamilyManagementPage: React.FC = () => {
  const { user } = useAuth();
  const {
    visibleClients,
    visibleFamilyMembers,
    visiblePolicies,
    getClientName,
    addFamilyMember,
    updateFamilyMember,
    deleteFamilyMember,
    promoteFamilyMemberToClient,
    updatePolicy,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [relationFilter, setRelationFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const [linkModalMember, setLinkModalMember] = useState<FamilyMember | null>(null);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [selectedLinkRole, setSelectedLinkRole] = useState<'Dependent' | 'Insured' | 'Policyholder'>('Dependent');
  const [deleteTarget, setDeleteTarget] = useState<FamilyMember | null>(null);
  const [promotingId, setPromotingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    primaryClientId: visibleClients[0]?.id || '',
    name: '',
    relationship: 'Spouse' as FamilyRelation,
    dob: '1990-01-01',
    gender: 'Female' as FamilyMember['gender'],
    phone: '',
    email: '',
    kycStatus: 'Pending' as KYCStatus,
    medicalNotes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleFamilyMembers.filter((m) => {
      if (clientFilter !== 'All' && m.primaryClientId !== clientFilter) return false;
      if (relationFilter !== 'All' && m.relationship !== relationFilter) return false;
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !getClientName(m.primaryClientId).toLowerCase().includes(q) &&
        !m.relationship.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleFamilyMembers, clientFilter, relationFilter, search, getClientName]);

  const getCoveredPoliciesForMember = (member: FamilyMember) =>
    visiblePolicies.filter(
      (p) =>
        (p.coveredMembers || []).some(
          (cm) => cm.memberId === member.id || cm.memberName.toLowerCase() === member.name.toLowerCase()
        )
    );

  const openAdd = () => {
    setEditing(null);
    setForm({
      primaryClientId: visibleClients[0]?.id || '',
      name: '',
      relationship: 'Spouse',
      dob: '1990-01-01',
      gender: 'Female',
      phone: '',
      email: '',
      kycStatus: 'Pending',
      medicalNotes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: FamilyMember) => {
    setEditing(m);
    setForm({
      primaryClientId: m.primaryClientId,
      name: m.name,
      relationship: m.relationship,
      dob: m.dob,
      gender: m.gender,
      phone: m.phone || '',
      email: m.email || '',
      kycStatus: m.kycStatus,
      medicalNotes: m.medicalNotes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.primaryClientId) return;
    const primaryClient = visibleClients.find((c) => c.id === form.primaryClientId);
    if (editing) {
      await updateFamilyMember(editing.id, form);
    } else {
      await addFamilyMember({
        ...form,
        familyGroupId: primaryClient?.familyGroupId || `fam-${form.primaryClientId}`,
        isPrimaryClient: false,
      });
    }
    setModalOpen(false);
  };

  const handleLinkToPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkModalMember || !selectedPolicyId) return;
    const policy = visiblePolicies.find((p) => p.id === selectedPolicyId);
    if (!policy) return;
    const exists = (policy.coveredMembers || []).some(
      (cm) => cm.memberId === linkModalMember.id || (cm as any).familyMemberId === linkModalMember.id
    );
    if (!exists) {
      await updatePolicy(policy.id, {
        coveredMembers: [
          ...(policy.coveredMembers || []),
          {
            memberId: linkModalMember.id,
            familyMemberId: linkModalMember.id,
            memberName: linkModalMember.name,
            role: selectedLinkRole,
            memberRole: selectedLinkRole,
          },
        ],
      });
    }
    setLinkModalMember(null);
  };

  const columns: ColumnDef<FamilyMember>[] = [
    {
      key: 'name',
      header: 'Family Member',
      sortable: true,
      sortValue: (m) => m.name,
      render: (m) => (
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-[#0F223A]">{m.name}</p>
            {m.isPrimaryClient && <StatusBadge status="Primary Client" tone="info" />}
          </div>
          <p className="text-xs text-slate-500">DOB: {formatShortDate(m.dob)} · {m.gender}</p>
        </div>
      ),
    },
    {
      key: 'relationship',
      header: 'Relationship',
      sortable: true,
      sortValue: (m) => m.relationship,
      render: (m) => (
        <div>
          <p className="font-medium text-slate-700">{m.relationship}</p>
          <p className="text-xs text-slate-500">of {getClientName(m.primaryClientId)}</p>
        </div>
      ),
    },
    {
      key: 'policies',
      header: 'Linked Policies',
      render: (m) => {
        const pols = getCoveredPoliciesForMember(m);
        if (pols.length === 0) return <span className="text-xs text-slate-400">Not linked</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {pols.map((p) => (
              <span key={p.id} className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {p.policyNumber}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'kycStatus',
      header: 'KYC',
      render: (m) => <StatusBadge status={m.kycStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (m) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setLinkModalMember(m);
              setSelectedPolicyId(visiblePolicies[0]?.id || '');
            }}
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
            title="Link Member to Policy"
          >
            <Link2 className="w-4 h-4" />
          </button>
          {!m.isPrimaryClient && (
            <button
              type="button"
              disabled={promotingId === m.id}
              onClick={async () => {
                setPromotingId(m.id);
                try {
                  await promoteFamilyMemberToClient(m.id);
                } finally {
                  setPromotingId(null);
                }
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 disabled:opacity-50"
              title="Promote to Primary Client (Preserves History)"
            >
              {promotingId === m.id ? (
                <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => openEdit(m)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            title="Edit Member"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(m)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
            title="Remove Member"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Family Management"
        subtitle="Manage individual family members, multi-policy coverage links, and primary-client promotions."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Family Management' }]}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Add Family Member
          </button>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search family member or client..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
        >
          <option value="All">All Families / Clients</option>
          {visibleClients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={relationFilter}
          onChange={(e) => setRelationFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
        >
          <option value="All">All Relationships</option>
          {['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Sibling', 'Other'].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Family Member'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Client *</label>
            <select
              required
              value={form.primaryClientId}
              onChange={(e) => setForm({ ...form, primaryClientId: e.target.value })}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
            >
              {visibleClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.clientCode})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Member Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
              <select
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value as FamilyRelation })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                {['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Sibling', 'Other'].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">KYC Status</label>
              <select
                value={form.kycStatus}
                onChange={(e) => setForm({ ...form, kycStatus: e.target.value as KYCStatus })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Incomplete">Incomplete</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Medical / Coverage Notes</label>
            <textarea
              rows={2}
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold"
            >
              {editing ? 'Save Changes' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Link Member to Policy Modal */}
      <Modal
        isOpen={Boolean(linkModalMember)}
        onClose={() => setLinkModalMember(null)}
        title={`Link ${linkModalMember?.name} to Policy`}
        subtitle="A family member may be covered by multiple policies with different roles."
        size="sm"
      >
        <form onSubmit={handleLinkToPolicy} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Policy</label>
            <select
              value={selectedPolicyId}
              onChange={(e) => setSelectedPolicyId(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              {visiblePolicies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.policyNumber} — {p.policyholderName} ({p.category})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Role on This Policy</label>
            <select
              value={selectedLinkRole}
              onChange={(e) => setSelectedLinkRole(e.target.value as 'Dependent' | 'Insured' | 'Policyholder')}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              <option value="Dependent">Dependent</option>
              <option value="Insured">Insured</option>
              <option value="Policyholder">Policyholder</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLinkModalMember(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold"
            >
              Link Policy
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteFamilyMember(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Remove Family Member?"
        description={`Remove ${deleteTarget?.name} from family records?`}
        confirmLabel="Remove"
      />
    </div>
  );
};
