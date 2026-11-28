import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldPlus, Search, Download, Eye, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { InsuranceCategory, Policy, PolicyStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { hasPermission } from '../../config/permissions';
import { formatINR, formatShortDate, exportToCSV } from '../../utils/formatters';

const POLICY_STATUSES: PolicyStatus[] = [
  'Pending Issuance',
  'Active',
  'Renewal Due',
  'Renewal In Progress',
  'Renewed',
  'Expired',
  'Lapsed',
  'Cancelled',
];

export const PoliciesPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    visibleClients,
    visiblePolicies,
    getClientName,
    getInsurerName,
    getProductName,
    addPolicy,
    updatePolicy,
    deletePolicy,
    showToast,
  } = useCRM();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [insurerFilter, setInsurerFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Policy | null>(null);

  const [form, setForm] = useState({
    policyNumber: '',
    clientId: visibleClients[0]?.id || '',
    insurerId: db.insurers[0]?.id || 'ins-1',
    productId: db.products[0]?.id || 'prod-1',
    category: 'Health' as InsuranceCategory,
    startDate: '2026-11-23',
    expiryDate: '2027-11-22',
    premium: 25000,
    originalSumInsured: '1000000',
    deductible: '0',
    paymentFrequency: 'Annual' as Policy['paymentFrequency'],
    status: 'Active' as PolicyStatus,
    assignedStaffId: user?.staffId || 'staff-2',
    addOnsText: '',
  });

  // Reactive Sum Insured & Deductible calculations (always derived from originalSumInsured)
  const parsedOriginalSumInsured =
    form.originalSumInsured.trim() === '' ? NaN : Number(form.originalSumInsured);
  const parsedDeductible =
    form.deductible.trim() === '' ? 0 : Number(form.deductible);

  const isOriginalSumValid =
    Number.isFinite(parsedOriginalSumInsured) && parsedOriginalSumInsured >= 0;
  const isDeductibleValidNumber = Number.isFinite(parsedDeductible);

  const sumInsuredError =
    form.originalSumInsured.trim() === '' || !Number.isFinite(parsedOriginalSumInsured)
      ? 'Enter a valid numerical Sum Insured amount.'
      : parsedOriginalSumInsured < 0
      ? 'Sum Insured cannot be negative.'
      : null;

  const deductibleError = !isDeductibleValidNumber
    ? 'Enter a valid numerical deductible amount.'
    : parsedDeductible < 0
    ? 'Deductible cannot be negative.'
    : isOriginalSumValid && parsedDeductible > parsedOriginalSumInsured
    ? `Deductible cannot exceed the original Sum Insured (${formatINR(parsedOriginalSumInsured)}).`
    : null;

  const effectiveSumInsured =
    isOriginalSumValid && isDeductibleValidNumber && parsedDeductible >= 0
      ? Math.max(0, parsedOriginalSumInsured - parsedDeductible)
      : isOriginalSumValid
      ? parsedOriginalSumInsured
      : 0;

  const displayedSumInsuredValue =
    form.originalSumInsured.trim() === ''
      ? ''
      : !Number.isFinite(parsedOriginalSumInsured) || parsedOriginalSumInsured < 0
      ? form.originalSumInsured
      : String(effectiveSumInsured);

  const hasCoverageValidationError = Boolean(sumInsuredError || deductibleError);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      openAdd();
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visiblePolicies.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (insurerFilter !== 'All' && p.insurerId !== insurerFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.policyNumber.toLowerCase().includes(q) &&
        !p.policyholderName.toLowerCase().includes(q) &&
        !getInsurerName(p.insurerId).toLowerCase().includes(q) &&
        !getProductName(p.productId).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visiblePolicies, categoryFilter, insurerFilter, statusFilter, search, getInsurerName, getProductName]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      policyNumber: `POL-${Math.floor(23000 + Math.random() * 6000)}`,
      clientId: visibleClients[0]?.id || '',
      insurerId: db.insurers[0]?.id || 'ins-1',
      productId: db.products[0]?.id || 'prod-1',
      category: 'Health',
      startDate: '2026-11-23',
      expiryDate: '2027-11-22',
      premium: 25000,
      originalSumInsured: '1000000',
      deductible: '0',
      paymentFrequency: 'Annual',
      status: 'Active',
      assignedStaffId: user?.staffId || 'staff-2',
      addOnsText: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Policy) => {
    setEditing(p);
    const savedDeductible = p.deductible ?? 0;
    const savedOriginalSumInsured = p.originalSumInsured ?? p.sumInsured + savedDeductible;
    setForm({
      policyNumber: p.policyNumber,
      clientId: p.clientId,
      insurerId: p.insurerId,
      productId: p.productId,
      category: p.category,
      startDate: p.startDate,
      expiryDate: p.expiryDate,
      premium: p.premium,
      originalSumInsured: String(savedOriginalSumInsured),
      deductible: String(savedDeductible),
      paymentFrequency: p.paymentFrequency,
      status: p.status,
      assignedStaffId: p.assignedStaffId,
      addOnsText: p.addOns.join(', '),
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.policyNumber.trim() || !form.clientId) return;
    if (hasCoverageValidationError) {
      showToast(deductibleError || sumInsuredError || 'Please fix coverage validation errors.', 'error');
      return;
    }
    const client = visibleClients.find((c) => c.id === form.clientId);
    const gstAmount = Math.round(Number(form.premium) * 0.18);
    const totalPremium = Number(form.premium) + gstAmount;
    const addOns = form.addOnsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editing) {
      updatePolicy(editing.id, {
        policyNumber: form.policyNumber,
        clientId: form.clientId,
        insurerId: form.insurerId,
        productId: form.productId,
        category: form.category,
        policyholderName: client?.name || editing.policyholderName,
        startDate: form.startDate,
        expiryDate: form.expiryDate,
        premium: Number(form.premium),
        gstAmount,
        totalPremium,
        originalSumInsured: parsedOriginalSumInsured,
        deductible: parsedDeductible,
        sumInsured: effectiveSumInsured,
        paymentFrequency: form.paymentFrequency,
        status: form.status,
        assignedStaffId: form.assignedStaffId,
        addOns,
      });
    } else {
      addPolicy({
        policyNumber: form.policyNumber.trim(),
        clientId: form.clientId,
        insurerId: form.insurerId,
        productId: form.productId,
        category: form.category,
        policyholderName: client?.name || getClientName(form.clientId),
        coveredMembers: [
          {
            memberId: form.clientId,
            memberName: client?.name || getClientName(form.clientId),
            role: 'Policyholder',
          },
        ],
        startDate: form.startDate,
        expiryDate: form.expiryDate,
        premium: Number(form.premium),
        gstAmount,
        totalPremium,
        originalSumInsured: parsedOriginalSumInsured,
        deductible: parsedDeductible,
        sumInsured: effectiveSumInsured,
        paymentFrequency: form.paymentFrequency,
        addOns,
        status: form.status,
        assignedStaffId: form.assignedStaffId,
        endorsements: [],
        periodHistory: [],
      });
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    exportToCSV(
      filtered.map((p) => ({
        PolicyNumber: p.policyNumber,
        Policyholder: p.policyholderName,
        Insurer: getInsurerName(p.insurerId),
        Product: getProductName(p.productId),
        Category: p.category,
        TotalPremiumINR: p.totalPremium,
        OriginalSumInsuredINR: p.originalSumInsured ?? p.sumInsured + (p.deductible ?? 0),
        DeductibleINR: p.deductible ?? 0,
        SumInsuredINR: p.sumInsured,
        ExpiryDate: p.expiryDate,
        Status: p.status,
      })),
      'Policies_Export.csv'
    );
    showToast(`Exported ${filtered.length} policies to CSV.`);
  };

  const columns: ColumnDef<Policy>[] = [
    {
      key: 'policyNumber',
      header: 'Policy No.',
      sortable: true,
      sortValue: (p) => p.policyNumber,
      render: (p) => (
        <div>
          <p className="font-mono font-bold text-[#0F223A]">{p.policyNumber}</p>
          <p className="text-xs text-slate-500">{p.category} · {(p.coveredMembers || []).length} covered</p>
        </div>
      ),
    },
    {
      key: 'policyholderName',
      header: 'Policyholder',
      sortable: true,
      sortValue: (p) => p.policyholderName,
      render: (p) => <span className="font-medium text-[#0F223A]">{p.policyholderName}</span>,
    },
    {
      key: 'insurer',
      header: 'Insurer & Product',
      render: (p) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{getInsurerName(p.insurerId)}</p>
          <p className="text-xs text-slate-500 truncate max-w-[200px]">{getProductName(p.productId)}</p>
        </div>
      ),
    },
    {
      key: 'totalPremium',
      header: 'Total Premium',
      align: 'right',
      sortable: true,
      sortValue: (p) => p.totalPremium,
      render: (p) => (
        <div>
          <p className="font-semibold text-[#0F223A] tabular-nums">{formatINR(p.totalPremium)}</p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            SI {formatINR(p.sumInsured)}
            {p.deductible && p.deductible > 0 ? ` · Ded ${formatINR(p.deductible)}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'expiryDate',
      header: 'Expiry Date',
      sortable: true,
      sortValue: (p) => p.expiryDate,
      render: (p) => <span className="text-xs tabular-nums text-slate-700">{formatShortDate(p.expiryDate)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (p) => p.status,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`${basePrefix}/policies/${p.id}`)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
            title="View Policy Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(p)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50"
            title="Edit Policy"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {hasPermission(user?.role, 'policies:delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(p)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
              title="Delete Policy"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const availableProductsForInsurer = db.products.filter((pr) => pr.insurerId === form.insurerId);

  return (
    <div>
      <PageHeader
        title="Policies"
        subtitle="Manage active, due, renewed, and historical insurance policies across all insurers."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Policies' }]}
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <ShieldPlus className="w-4 h-4" />
              Add Policy
            </button>
          </>
        }
      />

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policy no., client, product..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Categories</option>
          <option value="Health">Health</option>
          <option value="Life">Life</option>
          <option value="Motor">Motor</option>
          <option value="Other">Other</option>
        </select>
        <select
          value={insurerFilter}
          onChange={(e) => setInsurerFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Insurers</option>
          {db.insurers.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Statuses</option>
          {POLICY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        pageSize={8}
        onRowClick={(p) => navigate(`${basePrefix}/policies/${p.id}`)}
      />

      {/* Add / Edit Policy Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Policy — ${editing.policyNumber}` : 'Add Insurance Policy'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Number *</label>
              <input
                type="text"
                required
                value={form.policyNumber}
                onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Policyholder Client *</label>
              <select
                required
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                {visibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.clientCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Insurer</label>
              <select
                value={form.insurerId}
                onChange={(e) => {
                  const nextInsurer = e.target.value;
                  const firstProd = db.products.find((pr) => pr.insurerId === nextInsurer);
                  setForm({
                    ...form,
                    insurerId: nextInsurer,
                    productId: firstProd?.id || form.productId,
                    category: firstProd?.category || form.category,
                  });
                }}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                {db.insurers.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product</label>
              <select
                value={form.productId}
                onChange={(e) => {
                  const prod = db.products.find((pr) => pr.id === e.target.value);
                  setForm({ ...form, productId: e.target.value, category: prod?.category || form.category });
                }}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                {(availableProductsForInsurer.length ? availableProductsForInsurer : db.products).map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name} ({pr.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Premium (₹)</label>
              <input
                type="number"
                min={500}
                value={form.premium}
                onChange={(e) => setForm({ ...form, premium: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                +18% GST ({formatINR(Math.round(form.premium * 0.18))}) = Total{' '}
                <strong>{formatINR(Math.round(form.premium * 1.18))}</strong>
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PolicyStatus })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                {POLICY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Deductible (₹)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.deductible}
                onChange={(e) => setForm({ ...form, deductible: e.target.value })}
                placeholder="Enter deductible amount"
                className={`w-full h-10 px-3 text-sm tabular-nums rounded-xl border outline-none transition-colors ${
                  deductibleError
                    ? 'border-red-400 focus:border-red-500 bg-red-50/30'
                    : 'border-slate-200 focus:border-[#0D8A7E]'
                }`}
              />
              {deductibleError ? (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{deductibleError}</p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Deducted automatically from Original Sum Insured
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sum Insured (₹)</label>
              <input
                type="number"
                min={0}
                step={50000}
                value={displayedSumInsuredValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.trim() === '') {
                    setForm({ ...form, originalSumInsured: '' });
                    return;
                  }
                  const num = Number(val);
                  if (!Number.isFinite(num) || num < 0) {
                    setForm({ ...form, originalSumInsured: val });
                    return;
                  }
                  const activeDeductible =
                    isDeductibleValidNumber && parsedDeductible > 0 ? parsedDeductible : 0;
                  setForm({ ...form, originalSumInsured: String(num + activeDeductible) });
                }}
                className={`w-full h-10 px-3 text-sm tabular-nums rounded-xl border outline-none transition-colors ${
                  sumInsuredError || deductibleError
                    ? 'border-red-400 focus:border-red-500 bg-red-50/30'
                    : 'border-slate-200 focus:border-[#0D8A7E]'
                }`}
              />
              {sumInsuredError ? (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{sumInsuredError}</p>
              ) : isOriginalSumValid && isDeductibleValidNumber && parsedDeductible > 0 && !deductibleError ? (
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Original {formatINR(parsedOriginalSumInsured)} − Deductible {formatINR(parsedDeductible)} ={' '}
                  <strong className="text-[#0D8A7E]">Effective {formatINR(effectiveSumInsured)}</strong>
                </p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                  Effective Coverage: <strong>{formatINR(effectiveSumInsured)}</strong>
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Add-ons (comma separated)</label>
              <input
                type="text"
                value={form.addOnsText}
                onChange={(e) => setForm({ ...form, addOnsText: e.target.value })}
                placeholder="Zero Dep, Consumables Cover"
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={hasCoverageValidationError}
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
            >
              {editing ? 'Save Changes' : 'Create Policy'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePolicy(deleteTarget.id)}
        title="Delete Policy?"
        description={`Delete policy ${deleteTarget?.policyNumber}? This removes it from the current workspace.`}
        confirmLabel="Delete Policy"
      />
    </div>
  );
};
