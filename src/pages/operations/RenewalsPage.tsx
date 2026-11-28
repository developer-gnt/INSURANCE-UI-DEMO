import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  Search,
  CheckCircle2,
  MessageSquare,
  Download,
  AlertTriangle,
  Eye,
  User,
  Shield,
  BadgeIndianRupee,
  CalendarClock,
  Sparkles,
  ExternalLink,
  History,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { RenewalRecord, RenewalStatus } from '../../types';
import { PageHeader, StatusBadge, StatCard } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import {
  formatINR,
  formatShortDate,
  getExpiryCountdownLabel,
  exportToCSV,
} from '../../utils/formatters';

export const RenewalsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    db,
    visibleClients,
    visiblePolicies,
    visibleRenewals,
    getClientName,
    getInsurerName,
    getProductName,
    getStaffName,
    updateRenewal,
    completePolicyRenewal,
    showToast,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [tab, setTab] = useState<'All' | 'Upcoming' | 'Grace' | 'Completed'>('All');
  const [search, setSearch] = useState('');
  const [insurerFilter, setInsurerFilter] = useState('All');

  const [viewTarget, setViewTarget] = useState<RenewalRecord | null>(null);

  const [followUpTarget, setFollowUpTarget] = useState<RenewalRecord | null>(null);
  const [followUpStatus, setFollowUpStatus] = useState<RenewalStatus>('In Progress');
  const [followUpStaff, setFollowUpStaff] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const [completeTarget, setCompleteTarget] = useState<RenewalRecord | null>(null);
  const [newExpiry, setNewExpiry] = useState('2027-11-28');
  const [newPremium, setNewPremium] = useState(0);
  const [completionNotes, setCompletionNotes] = useState('');

  // Dynamic lookups for the currently viewed renewal record
  const viewDetails = useMemo(() => {
    if (!viewTarget) return null;
    const client =
      visibleClients.find((c) => c.id === viewTarget.clientId) ||
      db.clients.find((c) => c.id === viewTarget.clientId) ||
      null;
    const policy =
      visiblePolicies.find((p) => p.id === viewTarget.policyId) ||
      db.policies.find((p) => p.id === viewTarget.policyId) ||
      null;
    const product = policy
      ? db.products.find((pr) => pr.id === policy.productId) || null
      : null;
    const insurer = db.insurers.find((i) => i.id === viewTarget.insurerId) || null;
    const countdown = getExpiryCountdownLabel(viewTarget.expiryDate);
    const premiumDiff = viewTarget.renewalPremium - viewTarget.previousPremium;
    const deductibleAmount = policy?.deductible ?? 0;
    const originalSumInsured = policy
      ? policy.originalSumInsured ?? policy.sumInsured + deductibleAmount
      : null;
    const effectiveSumInsured = policy ? policy.sumInsured : null;

    return {
      renewal: viewTarget,
      client,
      policy,
      product,
      insurer,
      countdown,
      premiumDiff,
      deductibleAmount,
      originalSumInsured,
      effectiveSumInsured,
    };
  }, [viewTarget, visibleClients, visiblePolicies, db.clients, db.policies, db.products, db.insurers]);

  const counts = useMemo(() => {
    const upcoming = visibleRenewals.filter((r) => r.status === 'Upcoming' || r.status === 'In Progress').length;
    const grace = visibleRenewals.filter((r) => r.status === 'Grace').length;
    const completed = visibleRenewals.filter((r) => r.status === 'Completed').length;
    return { total: visibleRenewals.length, upcoming, grace, completed };
  }, [visibleRenewals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleRenewals.filter((r) => {
      if (tab === 'Upcoming' && !['Upcoming', 'In Progress'].includes(r.status)) return false;
      if (tab === 'Grace' && r.status !== 'Grace') return false;
      if (tab === 'Completed' && r.status !== 'Completed') return false;
      if (insurerFilter !== 'All' && r.insurerId !== insurerFilter) return false;
      if (
        q &&
        !r.policyNumber.toLowerCase().includes(q) &&
        !getClientName(r.clientId).toLowerCase().includes(q) &&
        !getInsurerName(r.insurerId).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleRenewals, tab, search, insurerFilter, getClientName, getInsurerName]);

  const openFollowUp = (r: RenewalRecord) => {
    setFollowUpTarget(r);
    setFollowUpStatus(r.status);
    setFollowUpStaff(r.assignedStaffId);
    setFollowUpNotes(r.followUpNotes);
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpTarget) return;
    updateRenewal(followUpTarget.id, {
      status: followUpStatus,
      assignedStaffId: isAdmin ? followUpStaff : followUpTarget.assignedStaffId,
      followUpNotes,
      lastFollowUpDate: new Date().toISOString().slice(0, 10),
    });
    setFollowUpTarget(null);
  };

  const openCompleteRenewal = (r: RenewalRecord) => {
    setCompleteTarget(r);
    const nextYear = String(Number(r.expiryDate.slice(0, 4)) + 1) + r.expiryDate.slice(4);
    setNewExpiry(nextYear);
    setNewPremium(r.renewalPremium || r.previousPremium);
    setCompletionNotes('Client confirmed renewal payment; previous policy period archived.');
  };

  const handleCompleteRenewal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeTarget) return;
    completePolicyRenewal(completeTarget.id, newExpiry, Number(newPremium), completionNotes);
    setCompleteTarget(null);
  };

  const columns: ColumnDef<RenewalRecord>[] = [
    {
      key: 'policy',
      header: 'Policy & Client',
      sortable: true,
      sortValue: (r) => getClientName(r.clientId),
      render: (r) => (
        <div>
          <p className="font-semibold text-[#0F223A]">{getClientName(r.clientId)}</p>
          <p className="text-xs font-mono text-slate-500">
            {r.policyNumber} · {r.category} · {getInsurerName(r.insurerId).split(' ')[0]}
          </p>
        </div>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Expiry & Countdown',
      sortable: true,
      sortValue: (r) => r.expiryDate,
      render: (r) => {
        const countdown = getExpiryCountdownLabel(r.expiryDate);
        return (
          <div>
            <p className="text-xs font-semibold text-[#0F223A] tabular-nums">{formatShortDate(r.expiryDate)}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {r.status === 'Completed' ? 'Renewed' : countdown.label}
            </p>
          </div>
        );
      },
    },
    {
      key: 'premium',
      header: 'Prev → Renewal',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.renewalPremium,
      render: (r) => {
        const diff = r.renewalPremium - r.previousPremium;
        return (
          <div>
            <p className="text-xs font-semibold text-[#0F223A] tabular-nums">
              {formatINR(r.previousPremium)} → {formatINR(r.renewalPremium)}
            </p>
            {diff !== 0 && (
              <p className={`text-[11px] tabular-nums ${diff > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {diff > 0 ? '+' : ''}
                {formatINR(diff)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'assignedStaffId',
      header: 'Assigned Staff',
      render: (r) => <span className="text-xs font-medium text-slate-700">{getStaffName(r.assignedStaffId)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => (
        <div>
          <StatusBadge status={r.status} />
          <p className="text-[11px] text-slate-400 mt-1">{r.reminderStage}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1.5 flex-nowrap">
          <button
            type="button"
            onClick={() => setViewTarget(r)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/60 text-xs font-medium text-[#0F223A] inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
            title={`View full policy & client details for ${r.policyNumber}`}
          >
            <Eye className="w-3.5 h-3.5 text-[#0D8A7E]" />
            View
          </button>
          <button
            type="button"
            onClick={() => openFollowUp(r)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0D8A7E] text-xs font-medium text-slate-700 inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#0D8A7E]" />
            Follow-up
          </button>
          {r.status !== 'Completed' && r.status !== 'Lapsed' && (
            <button
              type="button"
              onClick={() => openCompleteRenewal(r)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Renew
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Renewals"
        subtitle="Track upcoming, grace, and completed renewals while preserving historical policy periods."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Renewals' }]}
        actions={
          <button
            type="button"
            onClick={() => {
              exportToCSV(
                filtered.map((r) => ({
                  PolicyNo: r.policyNumber,
                  Client: getClientName(r.clientId),
                  Insurer: getInsurerName(r.insurerId),
                  ExpiryDate: r.expiryDate,
                  PreviousPremium: r.previousPremium,
                  RenewalPremium: r.renewalPremium,
                  Status: r.status,
                  Staff: getStaffName(r.assignedStaffId),
                })),
                'Renewals_Report.csv'
              );
              showToast('Exported renewals list to CSV.');
            }}
            className="h-10 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard
          title="Upcoming / In Progress"
          value={counts.upcoming}
          subtitle="Active renewal pipeline"
          tone="amber"
          icon={<RefreshCw className="w-5 h-5" />}
        />
        <StatCard
          title="Grace"
          value={counts.grace}
          subtitle="Requires urgent follow-up"
          tone="lavender"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <StatCard
          title="Completed Renewals"
          value={counts.completed}
          subtitle="Reminders stopped & history preserved"
          tone="mint"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      {/* Tabs & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
          {(['All', 'Upcoming', 'Grace', 'Completed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === t ? 'bg-white text-[#0F223A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search policy, client, insurer..."
              className="h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none w-60"
            />
          </div>
          <select
            aria-label="Filter by insurer"
            value={insurerFilter}
            onChange={(e) => setInsurerFilter(e.target.value)}
            className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
          >
            <option value="All">All Insurers</option>
            {db.insurers.map((ins) => (
              <option key={ins.id} value={ins.id}>
                {ins.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      {/* Follow-Up Modal */}
      <Modal
        isOpen={Boolean(followUpTarget)}
        onClose={() => setFollowUpTarget(null)}
        title={`Renewal Follow-Up — ${followUpTarget?.policyNumber}`}
        subtitle={`Client: ${getClientName(followUpTarget?.clientId)}`}
      >
        <form onSubmit={handleSaveFollowUp} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Status</label>
              <select
                value={followUpStatus}
                onChange={(e) => setFollowUpStatus(e.target.value as RenewalStatus)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Upcoming">Upcoming</option>
                <option value="In Progress">In Progress</option>
                <option value="Grace">Grace</option>
                <option value="Lapsed">Lapsed</option>
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Staff</label>
                <select
                  value={followUpStaff}
                  onChange={(e) => setFollowUpStaff(e.target.value)}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-Up Notes</label>
            <textarea
              rows={3}
              value={followUpNotes}
              onChange={(e) => setFollowUpNotes(e.target.value)}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFollowUpTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold"
            >
              Update Follow-Up
            </button>
          </div>
        </form>
      </Modal>

      {/* Complete Renewal Modal (Preserves Policy History!) */}
      <Modal
        isOpen={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title={`Complete Renewal — ${completeTarget?.policyNumber}`}
        subtitle="Prior policy period details will be archived automatically without overwriting history."
      >
        <form onSubmit={handleCompleteRenewal} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#EDF9F4] border border-[#D5EFE4] text-xs text-[#06363D]">
            Completing this renewal archives the current term into <strong>Policy Period History</strong>,
            updates the active policy dates & premium, and stops scheduled renewal reminders.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Term Expiry Date</label>
              <input
                type="date"
                required
                value={newExpiry}
                onChange={(e) => setNewExpiry(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Base Premium (₹)</label>
              <input
                type="number"
                required
                min={500}
                value={newPremium}
                onChange={(e) => setNewPremium(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Archival & Renewal Notes</label>
            <textarea
              rows={2}
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCompleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold"
            >
              Confirm Renewal & Archive Prior Term
            </button>
          </div>
        </form>
      </Modal>

      {/* Policy & Client Full Details Modal */}
      <Modal
        isOpen={Boolean(viewDetails)}
        onClose={() => setViewTarget(null)}
        title={
          viewDetails
            ? `${viewDetails.client?.name || getClientName(viewDetails.renewal.clientId)} — ${viewDetails.renewal.policyNumber}`
            : ''
        }
        subtitle={
          viewDetails
            ? `${getInsurerName(viewDetails.renewal.insurerId)} · ${
                viewDetails.policy ? getProductName(viewDetails.policy.productId) : viewDetails.renewal.category
              }`
            : undefined
        }
        size="xl"
        footer={
          viewDetails && (
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {viewDetails.client && (
                  <button
                    type="button"
                    onClick={() => {
                      const clientId = viewDetails.client!.id;
                      setViewTarget(null);
                      navigate(`${basePrefix}/clients/${clientId}`);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F223A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#0D8A7E]" />
                    Open Client 360
                  </button>
                )}
                {viewDetails.policy && (
                  <button
                    type="button"
                    onClick={() => {
                      const policyId = viewDetails.policy!.id;
                      setViewTarget(null);
                      navigate(`${basePrefix}/policies/${policyId}`);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F223A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#0D8A7E]" />
                    Open Policy Page
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = viewDetails.renewal;
                    setViewTarget(null);
                    openFollowUp(target);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#0D8A7E] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#0D8A7E]" />
                  Follow-up
                </button>
                {viewDetails.renewal.status !== 'Completed' && viewDetails.renewal.status !== 'Lapsed' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewDetails.renewal;
                      setViewTarget(null);
                      openCompleteRenewal(target);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Renew Policy
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )
        }
      >
        {viewDetails && (
          <div className="space-y-5">
            {/* Top Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200/80">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0F223A]">
                  {viewDetails.renewal.policyNumber}
                </span>
                <StatusBadge status={viewDetails.renewal.category} tone="info" />
                {viewDetails.policy && <StatusBadge status={viewDetails.policy.status} />}
                <StatusBadge status={`Renewal: ${viewDetails.renewal.status}`} tone={viewDetails.renewal.status === 'Completed' ? 'success' : viewDetails.renewal.status === 'Grace' ? 'danger' : 'warning'} />
              </div>
              <div className="text-xs font-semibold text-slate-600 tabular-nums">
                {viewDetails.renewal.status === 'Completed' ? (
                  <span className="text-emerald-700">Renewal Completed</span>
                ) : (
                  <StatusBadge status={viewDetails.countdown.label} tone={viewDetails.countdown.tone} />
                )}
              </div>
            </div>

            {/* Section A & Section B Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* A. Client Information */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
                      <User className="w-4 h-4" />
                    </span>
                    Client Information
                  </h3>
                  {viewDetails.client && <StatusBadge status={`KYC: ${viewDetails.client.kycStatus}`} tone={viewDetails.client.kycStatus === 'Verified' ? 'success' : 'warning'} />}
                </div>
                {viewDetails.client ? (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Client Full Name</dt>
                      <dd className="font-semibold text-[#0F223A] mt-0.5">{viewDetails.client.name}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Client ID</dt>
                      <dd className="font-mono font-semibold text-[#0F223A] mt-0.5">{viewDetails.client.clientCode}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Mobile Number</dt>
                      <dd className="font-medium text-slate-800 mt-0.5 tabular-nums">{viewDetails.client.phone}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Email Address</dt>
                      <dd className="font-medium text-slate-800 mt-0.5 break-all">{viewDetails.client.email}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Date of Birth</dt>
                      <dd className="font-medium text-slate-800 mt-0.5 tabular-nums">
                        {viewDetails.client.dob ? formatShortDate(viewDetails.client.dob) : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Preferred Language</dt>
                      <dd className="font-medium text-slate-800 mt-0.5">{viewDetails.client.preferredLanguage}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Address</dt>
                      <dd className="font-medium text-slate-800 mt-0.5">
                        {[viewDetails.client.address, viewDetails.client.city, viewDetails.client.state, viewDetails.client.pincode]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-xs text-slate-500 py-2">
                    Detailed client profile record is not available for this renewal.
                  </p>
                )}
              </div>

              {/* B. Policy Information */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#EEF6FC] text-[#1D74D2] flex items-center justify-center">
                      <Shield className="w-4 h-4" />
                    </span>
                    Policy Information
                  </h3>
                  {viewDetails.policy && (
                    <span className="text-[11px] font-medium text-slate-500">
                      {viewDetails.policy.paymentFrequency}
                    </span>
                  )}
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Policy Number</dt>
                    <dd className="font-mono font-bold text-[#0F223A] mt-0.5">{viewDetails.renewal.policyNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Policyholder Name</dt>
                    <dd className="font-semibold text-[#0F223A] mt-0.5">
                      {viewDetails.policy?.policyholderName || getClientName(viewDetails.renewal.clientId)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Insurance Company</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">
                      {viewDetails.insurer?.name || getInsurerName(viewDetails.renewal.insurerId)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Insurance Product</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">
                      {viewDetails.product?.name || (viewDetails.policy ? getProductName(viewDetails.policy.productId) : '—')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Policy Type</dt>
                    <dd className="font-medium text-slate-800 mt-0.5">{viewDetails.renewal.category} Insurance</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Policy Status</dt>
                    <dd className="mt-0.5">
                      <StatusBadge status={viewDetails.policy?.status || viewDetails.renewal.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Policy Start Date</dt>
                    <dd className="font-medium text-slate-800 mt-0.5 tabular-nums">
                      {viewDetails.policy ? formatShortDate(viewDetails.policy.startDate) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Policy Expiry Date</dt>
                    <dd className="font-semibold text-[#0F223A] mt-0.5 tabular-nums">
                      {formatShortDate(viewDetails.policy?.expiryDate || viewDetails.renewal.expiryDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Original Sum Insured</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {viewDetails.originalSumInsured !== null ? formatINR(viewDetails.originalSumInsured) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Deductible Amount</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5 tabular-nums">
                      {formatINR(viewDetails.deductibleAmount)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2 p-2.5 rounded-xl bg-[#EDF9F4]/70 border border-[#D5EFE4] flex items-center justify-between">
                    <span className="text-slate-600 font-medium">Effective Sum Insured</span>
                    <span className="text-sm font-bold text-[#0D8A7E] tabular-nums">
                      {viewDetails.effectiveSumInsured !== null ? formatINR(viewDetails.effectiveSumInsured) : '—'}
                    </span>
                  </div>
                </dl>
              </div>
            </div>

            {/* Section C & Section D Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* C. Premium Information */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#FEF6EC] text-[#D97706] flex items-center justify-center">
                    <BadgeIndianRupee className="w-4 h-4" />
                  </span>
                  Premium Breakdown
                </h3>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50">
                    <dt className="text-slate-500">Previous Premium</dt>
                    <dd className="text-sm font-bold text-[#0F223A] tabular-nums mt-0.5">
                      {formatINR(viewDetails.renewal.previousPremium)}
                    </dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50">
                    <dt className="text-slate-500">Renewal Premium</dt>
                    <dd className="text-sm font-bold text-[#0D8A7E] tabular-nums mt-0.5">
                      {formatINR(viewDetails.renewal.renewalPremium)}
                    </dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 col-span-2 sm:col-span-1">
                    <dt className="text-slate-500">Difference</dt>
                    <dd
                      className={`text-sm font-bold tabular-nums mt-0.5 ${
                        viewDetails.premiumDiff > 0
                          ? 'text-amber-700'
                          : viewDetails.premiumDiff < 0
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {viewDetails.premiumDiff > 0 ? '+' : ''}
                      {formatINR(viewDetails.premiumDiff)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Premium (Base)</dt>
                    <dd className="font-semibold text-slate-800 tabular-nums mt-0.5">
                      {viewDetails.policy ? formatINR(viewDetails.policy.premium) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">GST Amount</dt>
                    <dd className="font-semibold text-slate-800 tabular-nums mt-0.5">
                      {viewDetails.policy ? formatINR(viewDetails.policy.gstAmount) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total Premium</dt>
                    <dd className="font-bold text-[#0F223A] tabular-nums mt-0.5">
                      {viewDetails.policy ? formatINR(viewDetails.policy.totalPremium) : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* D. Renewal Information */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#F4F0FD] text-[#7C3AED] flex items-center justify-center">
                    <CalendarClock className="w-4 h-4" />
                  </span>
                  Renewal Information
                </h3>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Renewal Due Date</dt>
                    <dd className="font-semibold text-[#0F223A] mt-0.5 tabular-nums">
                      {formatShortDate(viewDetails.renewal.expiryDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Days Remaining</dt>
                    <dd className="font-semibold text-[#0F223A] mt-0.5">
                      {viewDetails.renewal.status === 'Completed' ? 'Renewed' : viewDetails.countdown.label}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Renewal Status</dt>
                    <dd className="mt-0.5">
                      <StatusBadge status={viewDetails.renewal.status} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Assigned Staff</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">
                      {getStaffName(viewDetails.renewal.assignedStaffId)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reminder Stage</dt>
                    <dd className="font-medium text-slate-700 mt-0.5">{viewDetails.renewal.reminderStage}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Follow-Up</dt>
                    <dd className="font-medium text-slate-700 mt-0.5 tabular-nums">
                      {viewDetails.renewal.lastFollowUpDate
                        ? formatShortDate(viewDetails.renewal.lastFollowUpDate)
                        : '—'}
                    </dd>
                  </div>
                  {viewDetails.renewal.followUpNotes && (
                    <div className="col-span-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <dt className="text-slate-500 mb-0.5">Latest Follow-Up Notes</dt>
                      <dd className="text-slate-700">{viewDetails.renewal.followUpNotes}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            {/* Section E: Add-ons & Additional Coverage + Previous Renewal History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* E. Add-ons & Coverage Details */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  Add-ons & Coverage Details
                </h3>

                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-1.5">Selected Add-ons</p>
                  {viewDetails.policy && (viewDetails.policy.addOns || []).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(viewDetails.policy.addOns || []).map((addon) => (
                        <span
                          key={addon}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-xs font-medium"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {addon}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">No add-ons attached to this policy.</p>
                  )}
                </div>

                {viewDetails.policy && (viewDetails.policy.coveredMembers || []).length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 mb-1.5">
                      Covered Members ({(viewDetails.policy.coveredMembers || []).length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(viewDetails.policy.coveredMembers || []).map((cm, idx) => (
                        <span
                          key={`${cm.memberId}-${idx}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {cm.memberName} <span className="text-slate-500">({cm.role})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {viewDetails.product && (
                  <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5">
                    <p className="font-semibold text-slate-500">Additional Product Coverage</p>
                    {viewDetails.product.keyBenefits.length > 0 && (
                      <p className="text-slate-700">
                        <strong className="text-slate-600">Benefits:</strong>{' '}
                        {viewDetails.product.keyBenefits.join(' · ')}
                      </p>
                    )}
                    <p className="text-slate-600">
                      <strong>Co-Pay:</strong> {viewDetails.product.coPayInfo || 'None'} ·{' '}
                      <strong>Product Deductible Info:</strong> {viewDetails.product.deductibleInfo || 'Standard'}
                    </p>
                  </div>
                )}
              </div>

              {/* Previous Renewal / Policy Period History */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0D8A7E] flex items-center justify-center">
                    <History className="w-4 h-4" />
                  </span>
                  Previous Renewal History ({(viewDetails.policy?.periodHistory || []).length})
                </h3>

                {viewDetails.policy && (viewDetails.policy.periodHistory || []).length > 0 ? (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {(viewDetails.policy.periodHistory || []).map((per) => (
                      <div
                        key={per.periodId}
                        className="p-3 rounded-xl bg-[#FAFBFD] border border-slate-200/80 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#0F223A]">{per.policyNumber}</span>
                          <StatusBadge status={per.status} />
                        </div>
                        <p className="text-slate-600 mt-1 tabular-nums">
                          {formatShortDate(per.startDate)} → {formatShortDate(per.endDate)} · Total{' '}
                          <strong>{formatINR(per.premium + per.gstAmount)}</strong> · SI {formatINR(per.sumInsured)}
                        </p>
                        {per.notes && <p className="text-slate-500 mt-1">{per.notes}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-2">
                    No prior renewal periods archived yet for this policy. When renewed, the current term is preserved here automatically.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
