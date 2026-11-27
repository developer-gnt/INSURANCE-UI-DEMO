import React, { useState, useMemo } from 'react';
import { Plus, Search, ClipboardCheck, CheckSquare, Square } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { ClaimRecord, ClaimStatus, ClaimType } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { formatINR, formatShortDate } from '../../utils/formatters';

const CLAIM_STATUSES: ClaimStatus[] = [
  'New',
  'Documents Pending',
  'Documents Received',
  'Form Preparation',
  'Submitted',
  'Under Review',
  'Additional Documents Required',
  'Approved',
  'Rejected',
  'Settled',
];

export const ClaimsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    visibleClients,
    visiblePolicies,
    visibleClaims,
    getClientName,
    getInsurerName,
    getStaffName,
    addClaim,
    updateClaim,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [addOpen, setAddOpen] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<ClaimRecord | null>(null);

  const [form, setForm] = useState({
    clientId: visibleClients[0]?.id || '',
    policyId: visiblePolicies[0]?.id || '',
    claimType: 'Cashless' as ClaimType,
    hospitalOrProvider: '',
    incidentDate: '2026-11-22',
    claimedAmount: 50000,
    followUpNotes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleClaims.filter((c) => {
      if (typeFilter !== 'All' && c.claimType !== typeFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.claimNumber.toLowerCase().includes(q) &&
        !getClientName(c.clientId).toLowerCase().includes(q) &&
        !c.hospitalOrProvider.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleClaims, typeFilter, statusFilter, search, getClientName]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const policy = visiblePolicies.find((p) => p.id === form.policyId);
    if (!policy || !form.hospitalOrProvider.trim()) return;
    addClaim({
      clientId: policy.clientId,
      policyId: policy.id,
      insurerId: policy.insurerId,
      claimType: form.claimType,
      hospitalOrProvider: form.hospitalOrProvider.trim(),
      incidentDate: form.incidentDate,
      filedDate: new Date().toISOString().slice(0, 10),
      claimedAmount: Number(form.claimedAmount),
      approvedAmount: 0,
      settledAmount: 0,
      status: 'New',
      assignedStaffId: user?.staffId || policy.assignedStaffId || 'staff-2',
      checklist: [
        { id: 'c1', label: 'Signed Claim / Pre-Auth Form', received: true },
        { id: 'c2', label: 'Hospital Admission & Doctor Notes', received: false },
        { id: 'c3', label: 'Itemized Bills & Payment Receipts', received: false },
        { id: 'c4', label: 'Discharge Summary & KYC', received: false },
      ],
      followUpNotes: form.followUpNotes.trim() || 'Initial claim intimation recorded.',
    });
    setAddOpen(false);
    setForm({ ...form, hospitalOrProvider: '', followUpNotes: '' });
  };

  const toggleChecklistItem = (claim: ClaimRecord, itemId: string) => {
    const nextList = claim.checklist.map((it) =>
      it.id === itemId ? { ...it, received: !it.received } : it
    );
    updateClaim(claim.id, { checklist: nextList });
    setSelectedClaim({ ...claim, checklist: nextList });
  };

  const columns: ColumnDef<ClaimRecord>[] = [
    {
      key: 'claimNumber',
      header: 'Claim & Client',
      sortable: true,
      sortValue: (c) => c.claimNumber,
      render: (c) => (
        <div>
          <p className="font-mono font-bold text-[#0F223A]">{c.claimNumber}</p>
          <p className="text-xs text-slate-500">{getClientName(c.clientId)} · {c.claimType}</p>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Hospital / Provider & Insurer',
      render: (c) => (
        <div>
          <p className="text-xs font-semibold text-slate-800 line-clamp-1">{c.hospitalOrProvider}</p>
          <p className="text-xs text-slate-500">{getInsurerName(c.insurerId)} · Incident {formatShortDate(c.incidentDate)}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Claimed / Approved',
      align: 'right',
      sortable: true,
      sortValue: (c) => c.claimedAmount,
      render: (c) => (
        <div>
          <p className="font-semibold text-[#0F223A] tabular-nums">{formatINR(c.claimedAmount)}</p>
          <p className="text-[11px] text-emerald-700 tabular-nums">
            {c.approvedAmount > 0 ? `Approved: ${formatINR(c.approvedAmount)}` : 'Awaiting decision'}
          </p>
        </div>
      ),
    },
    {
      key: 'assignedStaffId',
      header: 'Owner',
      render: (c) => <span className="text-xs text-slate-700">{getStaffName(c.assignedStaffId)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (c) => c.status,
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: (c) => (
        <button
          type="button"
          onClick={() => setSelectedClaim(c)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0D8A7E] text-xs font-semibold text-[#0F223A] inline-flex items-center gap-1"
        >
          <ClipboardCheck className="w-3.5 h-3.5 text-[#0D8A7E]" />
          Manage
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Claims Management"
        subtitle="Record, track, coordinate document checklists, and follow up on cashless and reimbursement claims."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Claims' }]}
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Record Claim
          </button>
        }
      />

      <div className="mb-4 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600">
        <strong>Advisory Scope Note:</strong> This CRM records claim intimations, document checklists, and insurer follow-ups.
        Claim adjudication and payout decisions are made solely by the respective insurance company/TPA.
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search claim no., client, hospital..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Claim Types</option>
          <option value="Cashless">Cashless</option>
          <option value="Reimbursement">Reimbursement</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Claim Statuses</option>
          {CLAIM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      {/* Create Claim Modal */}
      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Record New Claim" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Associated Policy *</label>
            <select
              required
              value={form.policyId}
              onChange={(e) => setForm({ ...form, policyId: e.target.value })}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              {visiblePolicies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.policyNumber} — {p.policyholderName} ({p.category})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Claim Type</label>
              <select
                value={form.claimType}
                onChange={(e) => setForm({ ...form, claimType: e.target.value as ClaimType })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Cashless">Cashless</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Incident / Admission Date</label>
              <input
                type="date"
                value={form.incidentDate}
                onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hospital / Garage / Provider *</label>
            <input
              type="text"
              required
              value={form.hospitalOrProvider}
              onChange={(e) => setForm({ ...form, hospitalOrProvider: e.target.value })}
              placeholder="e.g., Apollo Hospitals, Mumbai"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Claimed Amount (₹)</label>
            <input
              type="number"
              min={500}
              value={form.claimedAmount}
              onChange={(e) => setForm({ ...form, claimedAmount: Number(e.target.value) })}
              className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Follow-Up Notes</label>
            <textarea
              rows={2}
              value={form.followUpNotes}
              onChange={(e) => setForm({ ...form, followUpNotes: e.target.value })}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Record Claim
            </button>
          </div>
        </form>
      </Modal>

      {/* Claim Detail & Checklist Modal */}
      <Modal
        isOpen={Boolean(selectedClaim)}
        onClose={() => setSelectedClaim(null)}
        title={`Claim ${selectedClaim?.claimNumber} — ${getClientName(selectedClaim?.clientId)}`}
        subtitle={`${selectedClaim?.claimType} · ${selectedClaim?.hospitalOrProvider}`}
        size="lg"
      >
        {selectedClaim && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Claim Status</label>
                <select
                  value={selectedClaim.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as ClaimStatus;
                    updateClaim(selectedClaim.id, { status: nextStatus });
                    setSelectedClaim({ ...selectedClaim, status: nextStatus });
                  }}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
                >
                  {CLAIM_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Approved Amount (₹)</label>
                <input
                  type="number"
                  value={selectedClaim.approvedAmount}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateClaim(selectedClaim.id, { approvedAmount: val });
                    setSelectedClaim({ ...selectedClaim, approvedAmount: val });
                  }}
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
                />
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Staff</label>
                  <select
                    value={selectedClaim.assignedStaffId}
                    onChange={(e) => {
                      updateClaim(selectedClaim.id, { assignedStaffId: e.target.value });
                      setSelectedClaim({ ...selectedClaim, assignedStaffId: e.target.value });
                    }}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
                  >
                    {db.staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#0F223A] mb-2">Document Checklist (Click to toggle)</h4>
              <div className="space-y-2">
                {selectedClaim.checklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleChecklistItem(selectedClaim, item.id)}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200/80 hover:bg-slate-50 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-sm text-slate-700">
                      {item.received ? (
                        <CheckSquare className="w-4 h-4 text-[#0D8A7E]" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                      {item.label}
                    </span>
                    <StatusBadge status={item.received ? 'Received' : 'Pending'} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-Up Notes</label>
              <textarea
                rows={3}
                value={selectedClaim.followUpNotes}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedClaim({ ...selectedClaim, followUpNotes: val });
                }}
                onBlur={() => updateClaim(selectedClaim.id, { followUpNotes: selectedClaim.followUpNotes })}
                className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
