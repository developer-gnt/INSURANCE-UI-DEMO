import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShieldPlus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  ChevronDown,
  Check,
  X,
  Plus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { InsuranceCategory, Policy, PolicyStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { hasPermission } from '../../config/permissions';
import { formatINR, formatShortDate, exportToCSV } from '../../utils/formatters';

const POLICY_STATUSES: PolicyStatus[] = [
  'Issued',
  'Active',
  'In Force',
  'Pending Issuance',
  'Renewal Due',
  'Renewal In Progress',
  'Renewed',
  'Expired',
  'Lapsed',
  'Cancelled',
];

const PRODUCT_CATEGORY_ADDONS: Record<string, string[]> = {
  Motor: [
    'Zero Depreciation',
    'Consumables Cover',
    'Roadside Assistance',
    'Engine Protection',
    'Return to Invoice',
    'Key Replacement Cover',
    'Tyre & Rim Protection',
    'NCB Protection',
    'Personal Belongings Cover',
  ],
  Health: [
    'Hospital Daily Cash',
    'Critical Illness Rider',
    'Personal Accident Cover',
    'Maternity & Newborn Benefit',
    'OPD Care Rider',
    'Restoration / Unlimited Recharge',
    'AYUSH Treatment Cover',
    'Worldwide Emergency Assist',
  ],
  Life: [
    'Accidental Death Benefit',
    'Waiver of Premium',
    'Critical Illness Rider',
    'Terminal Illness Benefit',
    'Accidental Total Permanent Disability',
  ],
  General: [
    'All Risk Cover',
    'Burglary & Theft Extension',
    'Terrorism Extension',
    'Third Party Liability',
    'Public Liability',
  ],
  Commercial: [
    'Business Interruption',
    'Electronic Equipment Insurance (EEI)',
    'Directors & Officers (D&O) Liability',
    'Cyber Risk & Data Breach',
  ],
  Travel: [
    'Baggage Delay & Loss',
    'Trip Cancellation & Interruption',
    'Emergency Medical Evacuation',
    'Passport Loss Assistance',
  ],
};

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
    purchaseDate: '2026-11-23',
    issueDate: '2026-11-23',
    startDate: '2026-11-23',
    expiryDate: '2027-11-22',
    status: 'Issued' as PolicyStatus,
    basePremium: 25000,
    discount: 0,
    taxRate: '18',
    taxAmount: 4500,
    totalPremium: 29500,
    amountPaid: 29500,
    outstandingAmount: 0,
    sumInsured: 1000000,
    deductible: 0,
    selectedAddOns: [] as string[],
    previousPolicyNumber: '',
    paymentFrequency: 'Annual' as Policy['paymentFrequency'],
    assignedStaffId: user?.staffId || 'staff-2',
  });

  const [addOnsDropdownOpen, setAddOnsDropdownOpen] = useState(false);
  const [customAddOnText, setCustomAddOnText] = useState('');
  const addOnsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (addOnsRef.current && !addOnsRef.current.contains(e.target as Node)) {
        setAddOnsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Compute available add-ons based on category / selected product
  const availableCategoryAddOns = useMemo(() => {
    const defaultList = PRODUCT_CATEGORY_ADDONS[form.category] || PRODUCT_CATEGORY_ADDONS['General'] || [];
    return Array.from(new Set([...defaultList, ...(form.selectedAddOns || [])]));
  }, [form.category, form.selectedAddOns]);

  const toggleAddOn = (addon: string) => {
    setForm((prev) => {
      const exists = prev.selectedAddOns.includes(addon);
      return {
        ...prev,
        selectedAddOns: exists
          ? prev.selectedAddOns.filter((a) => a !== addon)
          : [...prev.selectedAddOns, addon],
      };
    });
  };

  const handleAddCustomAddOn = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customAddOnText.trim();
    if (!trimmed) return;
    if (!form.selectedAddOns.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        selectedAddOns: [...prev.selectedAddOns, trimmed],
      }));
    }
    setCustomAddOnText('');
  };

  // Financial calculations
  const handleFinancialChange = (updates: Partial<typeof form>) => {
    setForm((prev) => {
      const next = { ...prev, ...updates };
      const base = Number(next.basePremium) || 0;
      const disc = Number(next.discount) || 0;

      let tax = Number(next.taxAmount) || 0;
      if (updates.taxRate !== undefined && updates.taxRate !== 'custom') {
        const rate = Number(updates.taxRate);
        tax = Math.max(0, Math.round((base - disc) * (rate / 100)));
      } else if (updates.basePremium !== undefined || updates.discount !== undefined) {
        if (next.taxRate !== 'custom') {
          const rate = Number(next.taxRate) || 18;
          tax = Math.max(0, Math.round((base - disc) * (rate / 100)));
        }
      }

      const total = Math.max(0, base - disc + tax);
      let paid = Number(next.amountPaid);
      if (
        updates.basePremium !== undefined ||
        updates.discount !== undefined ||
        updates.taxAmount !== undefined ||
        updates.taxRate !== undefined
      ) {
        if (prev.amountPaid === prev.totalPremium || Number.isNaN(paid)) {
          paid = total;
        }
      }
      const outstanding = Math.max(0, total - paid);

      return {
        ...next,
        taxAmount: tax,
        totalPremium: total,
        amountPaid: paid,
        outstandingAmount: outstanding,
      };
    });
  };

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
    const initialBase = 25000;
    const initialTax = Math.round(initialBase * 0.18);
    const initialTotal = initialBase + initialTax;
    setForm({
      policyNumber: `POL-${Math.floor(23000 + Math.random() * 6000)}`,
      clientId: visibleClients[0]?.id || '',
      insurerId: db.insurers[0]?.id || 'ins-1',
      productId: db.products[0]?.id || 'prod-1',
      category: 'Health',
      purchaseDate: new Date().toISOString().slice(0, 10),
      issueDate: new Date().toISOString().slice(0, 10),
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'Issued',
      basePremium: initialBase,
      discount: 0,
      taxRate: '18',
      taxAmount: initialTax,
      totalPremium: initialTotal,
      amountPaid: initialTotal,
      outstandingAmount: 0,
      sumInsured: 1000000,
      deductible: 0,
      selectedAddOns: [],
      previousPolicyNumber: '',
      paymentFrequency: 'Annual',
      assignedStaffId: user?.staffId || 'staff-2',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Policy) => {
    setEditing(p);
    const base = Number(p.premium) || 0;
    const disc = Number(p.discount) || 0;
    const tax = Number(p.gstAmount || p.taxAmount || Math.round(base * 0.18));
    const tot = Number(p.totalPremium || base - disc + tax);
    const paid = p.amountPaid !== undefined ? Number(p.amountPaid) : tot;
    const out = p.outstandingAmount !== undefined ? Number(p.outstandingAmount) : Math.max(0, tot - paid);

    setForm({
      policyNumber: p.policyNumber,
      clientId: p.clientId,
      insurerId: p.insurerId,
      productId: p.productId,
      category: p.category,
      purchaseDate: p.purchaseDate || p.startDate,
      issueDate: p.issueDate || p.startDate,
      startDate: p.startDate,
      expiryDate: p.expiryDate,
      status: p.status,
      basePremium: base,
      discount: disc,
      taxRate: 'custom',
      taxAmount: tax,
      totalPremium: tot,
      amountPaid: paid,
      outstandingAmount: out,
      sumInsured: Number(p.sumInsured) || 0,
      deductible: Number(p.deductible) || 0,
      selectedAddOns: Array.isArray(p.addOns) ? p.addOns : [],
      previousPolicyNumber: p.previousPolicyNumber || '',
      paymentFrequency: p.paymentFrequency,
      assignedStaffId: p.assignedStaffId,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.policyNumber.trim() || !form.clientId) {
      showToast('Policy Number and Client are required.', 'error');
      return;
    }
    if (form.sumInsured <= 0) {
      showToast('Sum Insured must be greater than zero.', 'error');
      return;
    }
    if (form.deductible < 0) {
      showToast('Deductible cannot be negative.', 'error');
      return;
    }

    const client = visibleClients.find((c) => c.id === form.clientId);
    const payload = {
      policyNumber: form.policyNumber.trim(),
      clientId: form.clientId,
      insurerId: form.insurerId,
      productId: form.productId,
      category: form.category,
      policyholderName: client?.name || editing?.policyholderName || getClientName(form.clientId),
      purchaseDate: form.purchaseDate,
      issueDate: form.issueDate,
      startDate: form.startDate,
      expiryDate: form.expiryDate,
      premium: form.basePremium,
      discount: form.discount,
      gstAmount: form.taxAmount,
      taxAmount: form.taxAmount,
      totalPremium: form.totalPremium,
      amountPaid: form.amountPaid,
      outstandingAmount: form.outstandingAmount,
      sumInsured: form.sumInsured,
      deductible: form.deductible,
      paymentFrequency: form.paymentFrequency,
      addOns: form.selectedAddOns,
      previousPolicyNumber: form.previousPolicyNumber.trim() || undefined,
      status: form.status,
      assignedStaffId: form.assignedStaffId,
      coveredMembers: editing?.coveredMembers || [
        {
          memberId: form.clientId,
          memberName: client?.name || getClientName(form.clientId),
          role: 'Policyholder',
        },
      ],
      endorsements: editing?.endorsements || [],
      periodHistory: editing?.periodHistory || [],
    };

    if (editing) {
      updatePolicy(editing.id, payload);
      showToast('Policy updated successfully.');
    } else {
      addPolicy(payload);
      showToast('Insurance policy created successfully.');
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
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Recommended final structure
            </span>
            <span className="text-xs text-slate-400">Organized into four standardized sections</span>
          </div>

          {/* Section 1 – Basic Information */}
          <div className="bg-slate-50/60 rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F223A]">
              <span className="w-5 h-5 rounded-md bg-[#06363D] text-white text-[11px] flex items-center justify-center font-bold">
                1
              </span>
              Section 1 – Basic Information
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Number *</label>
                <input
                  type="text"
                  required
                  value={form.policyNumber}
                  onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                  placeholder="e.g. POL-23609"
                  className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Policyholder Client *</label>
                <select
                  required
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                >
                  {visibleClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.clientCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Insurer *</label>
                <select
                  value={form.insurerId}
                  onChange={(e) => {
                    const nextInsurer = e.target.value;
                    const prods = db.products.filter((pr) => pr.insurerId === nextInsurer);
                    const firstProd = prods[0] || db.products[0];
                    setForm({
                      ...form,
                      insurerId: nextInsurer,
                      productId: firstProd?.id || form.productId,
                      category: firstProd?.category || form.category,
                    });
                  }}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                >
                  {db.insurers.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product *</label>
                <select
                  value={form.productId}
                  onChange={(e) => {
                    const prod = db.products.find((pr) => pr.id === e.target.value);
                    const defaultSI =
                      prod?.availableSumInsuredOptions && prod.availableSumInsuredOptions.length > 0
                        ? Number(prod.availableSumInsuredOptions[0])
                        : form.sumInsured;
                    setForm({
                      ...form,
                      productId: e.target.value,
                      category: prod?.category || form.category,
                      sumInsured: defaultSI || form.sumInsured,
                    });
                  }}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                >
                  {(availableProductsForInsurer.length ? availableProductsForInsurer : db.products).map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name} ({pr.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2 – Policy Dates & Status */}
          <div className="bg-slate-50/60 rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F223A]">
              <span className="w-5 h-5 rounded-md bg-[#06363D] text-white text-[11px] flex items-center justify-center font-bold">
                2
              </span>
              Section 2 – Policy Dates & Status
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Purchase Date</label>
                <input
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Date</label>
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Status *</label>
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
            </div>
          </div>

          {/* Section 3 – Financial Information */}
          <div className="bg-slate-50/60 rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F223A]">
                <span className="w-5 h-5 rounded-md bg-[#06363D] text-white text-[11px] flex items-center justify-center font-bold">
                  3
                </span>
                Section 3 – Financial Information
              </div>
              <span className="text-[11px] text-slate-500">Applicable tax rules applied</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base Premium (₹) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.basePremium}
                  onChange={(e) => handleFinancialChange({ basePremium: Number(e.target.value) })}
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.discount}
                  onChange={(e) => handleFinancialChange({ discount: Number(e.target.value) })}
                  placeholder="0"
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Tax Amount (₹)</label>
                  <div className="flex items-center gap-1">
                    {[
                      { label: '18%', val: '18' },
                      { label: '12%', val: '12' },
                      { label: '5%', val: '5' },
                      { label: '0%', val: '0' },
                      { label: 'Custom', val: 'custom' },
                    ].map((t) => (
                      <button
                        key={t.val}
                        type="button"
                        onClick={() => handleFinancialChange({ taxRate: t.val })}
                        className={`px-1.5 py-0.5 text-[10px] rounded font-semibold transition-colors cursor-pointer ${
                          form.taxRate === t.val
                            ? 'bg-[#0D8A7E] text-white'
                            : 'bg-slate-200/70 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  value={form.taxAmount}
                  onChange={(e) => handleFinancialChange({ taxAmount: Number(e.target.value), taxRate: 'custom' })}
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Premium (₹)</label>
                <input
                  type="number"
                  disabled
                  value={form.totalPremium}
                  className="w-full h-10 px-3 text-sm tabular-nums font-bold text-[#0D8A7E] rounded-xl border border-slate-200 bg-slate-100 cursor-not-allowed outline-none"
                />
                <p className="text-[10px] text-slate-500 mt-0.5">Base (₹{form.basePremium}) − Disc (₹{form.discount}) + Tax (₹{form.taxAmount})</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount Paid (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.amountPaid}
                  onChange={(e) => handleFinancialChange({ amountPaid: Number(e.target.value) })}
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Outstanding Amount (₹)</label>
                <input
                  type="number"
                  disabled
                  value={form.outstandingAmount}
                  className={`w-full h-10 px-3 text-sm tabular-nums font-bold rounded-xl border border-slate-200 bg-slate-100 cursor-not-allowed outline-none ${
                    form.outstandingAmount > 0 ? 'text-amber-600' : 'text-slate-700'
                  }`}
                />
                <p className="text-[10px] text-slate-500 mt-0.5">Total Premium − Amount Paid</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sum Insured (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  step={50000}
                  value={form.sumInsured}
                  onChange={(e) => setForm({ ...form, sumInsured: Number(e.target.value) })}
                  placeholder="e.g. 1000000"
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
                {(() => {
                  const selProd = db.products.find((p) => p.id === form.productId);
                  if (selProd?.availableSumInsuredOptions && selProd.availableSumInsuredOptions.length > 0) {
                    return (
                      <div className="flex flex-wrap gap-1 mt-1.5 items-center">
                        <span className="text-[10px] text-slate-500 font-medium">Product Slabs:</span>
                        {selProd.availableSumInsuredOptions.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setForm({ ...form, sumInsured: Number(opt) })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                              form.sumInsured === Number(opt)
                                ? 'bg-[#0D8A7E] text-white border-[#0D8A7E]'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            ₹{(Number(opt) / 100000).toFixed(0)}L
                          </button>
                        ))}
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deductible (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={form.deductible}
                  onChange={(e) => setForm({ ...form, deductible: Number(e.target.value) })}
                  placeholder="0"
                  className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Amount payable by the policyholder before insurer coverage applies, as per policy terms.
                </p>
              </div>
            </div>
          </div>

          {/* Section 4 – Additional Information */}
          <div className="bg-slate-50/60 rounded-2xl p-4 border border-slate-200/80 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F223A]">
              <span className="w-5 h-5 rounded-md bg-[#06363D] text-white text-[11px] flex items-center justify-center font-bold">
                4
              </span>
              Section 4 – Additional Information
            </div>

            <div className="space-y-3.5">
              {/* Multi-Select Add-ons Dropdown */}
              <div ref={addOnsRef} className="relative">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Add-ons</label>
                
                {/* Selected Pills Display */}
                {form.selectedAddOns.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {form.selectedAddOns.map((addon) => (
                      <span
                        key={addon}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-[#0D8A7E] text-xs font-medium"
                      >
                        {addon}
                        <button
                          type="button"
                          onClick={() => toggleAddOn(addon)}
                          className="hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Dropdown Trigger */}
                <button
                  type="button"
                  onClick={() => setAddOnsDropdownOpen((prev) => !prev)}
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white hover:bg-slate-50/80 flex items-center justify-between text-left focus:border-[#0D8A7E] outline-none cursor-pointer"
                >
                  <span className={form.selectedAddOns.length > 0 ? 'text-[#0F223A] font-medium' : 'text-slate-400'}>
                    {form.selectedAddOns.length > 0
                      ? `${form.selectedAddOns.length} add-on${form.selectedAddOns.length > 1 ? 's' : ''} selected`
                      : 'Select available add-ons'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${addOnsDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Popover */}
                {addOnsDropdownOpen && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 p-3 bg-white rounded-xl border border-slate-200 shadow-xl space-y-2.5 max-h-60 overflow-y-auto">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Available for {form.category} Products
                    </p>
                    <div className="space-y-1">
                      {availableCategoryAddOns.map((addon) => {
                        const isChecked = form.selectedAddOns.includes(addon);
                        return (
                          <div
                            key={addon}
                            onClick={() => toggleAddOn(addon)}
                            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs font-medium ${
                              isChecked
                                ? 'bg-teal-50/80 text-[#0D8A7E]'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                  isChecked
                                    ? 'bg-[#0D8A7E] border-[#0D8A7E] text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isChecked && <Check className="w-3 h-3" />}
                              </span>
                              {addon}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Custom Add-on Input */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      <input
                        type="text"
                        value={customAddOnText}
                        onChange={(e) => setCustomAddOnText(e.target.value)}
                        placeholder="Add custom rider or add-on..."
                        className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#0D8A7E]"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomAddOn();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomAddOn()}
                        className="h-8 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 mt-1">
                  Only display add-ons available for the selected product.
                </p>
              </div>

              {/* Previous Policy Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Previous Policy Number</label>
                <input
                  type="text"
                  value={form.previousPolicyNumber}
                  onChange={(e) => setForm({ ...form, previousPolicyNumber: e.target.value })}
                  placeholder="e.g. POL-PREV-89412"
                  className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Required for applicable renewals
                </p>
              </div>
            </div>
          </div>

          {/* Modal Actions */}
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
              className="px-6 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold transition-colors shadow-xs cursor-pointer"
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
