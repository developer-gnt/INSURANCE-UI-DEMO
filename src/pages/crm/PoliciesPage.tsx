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
import { FormattedNumberInput } from '../../components/common/FormattedNumberInput';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { hasPermission } from '../../config/permissions';
import { formatINR, formatShortDate, exportToCSV, formatNumberIN } from '../../utils/formatters';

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
    const selProd = db.products.find((p) => p.id === form.productId);
    const prodAddOns = Array.isArray(selProd?.availableAddOns) ? selProd.availableAddOns : [];
    const defaultList = PRODUCT_CATEGORY_ADDONS[form.category] || PRODUCT_CATEGORY_ADDONS['General'] || [];
    return Array.from(new Set([...prodAddOns, ...defaultList, ...(form.selectedAddOns || [])]));
  }, [form.category, form.productId, form.selectedAddOns, db.products]);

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

  // Helper to sync product financial and coverage defaults into policy form
  const applyProductToForm = (prod: any, prevForm: typeof form) => {
    const base = Number(prod.minPremium) > 0 ? Number(prod.minPremium) : prevForm.basePremium;
    const disc = Number(prevForm.discount) || 0;
    const gstRate =
      prod.defaultTaxRate !== undefined && prod.defaultTaxRate !== null && prod.defaultTaxRate !== ''
        ? String(prod.defaultTaxRate)
        : prevForm.taxRate || '18';
    const rateNum = !isNaN(Number(gstRate)) ? Number(gstRate) : 18;
    const tax = Math.max(0, Math.round((base - disc) * (rateNum / 100)));
    const total = Math.max(0, base - disc + tax);

    // Sum Insured options: prioritize product slabs, fallback to minSumInsured
    let nextSI = prevForm.sumInsured;
    if (Array.isArray(prod.availableSumInsuredOptions) && prod.availableSumInsuredOptions.length > 0) {
      const numericSlabs = prod.availableSumInsuredOptions.map((o: any) => Number(o)).filter((n: number) => !isNaN(n));
      if (numericSlabs.includes(Number(prevForm.sumInsured))) {
        nextSI = Number(prevForm.sumInsured);
      } else if (prod.minSumInsured && numericSlabs.includes(Number(prod.minSumInsured))) {
        nextSI = Number(prod.minSumInsured);
      } else if (numericSlabs.length > 0) {
        nextSI = numericSlabs[0];
      }
    } else if (Number(prod.minSumInsured) > 0) {
      nextSI = Number(prod.minSumInsured);
    }

    return {
      ...prevForm,
      productId: prod.id,
      insurerId: prod.insurerId || prevForm.insurerId,
      category: (prod.category || prevForm.category) as InsuranceCategory,
      basePremium: base,
      taxRate: gstRate,
      taxAmount: tax,
      totalPremium: total,
      amountPaid: total,
      outstandingAmount: 0,
      sumInsured: nextSI,
    };
  };

  // Tax Rate Options dynamically including the selected product's default tax rate
  const taxRateButtons = useMemo(() => {
    const selProd = db.products.find((p) => p.id === form.productId);
    const rawGst =
      selProd?.defaultTaxRate !== undefined && selProd?.defaultTaxRate !== null && selProd?.defaultTaxRate !== ''
        ? Number(selProd.defaultTaxRate)
        : null;
    const prodGst = rawGst !== null && !isNaN(rawGst) ? String(rawGst) : null;

    const baseRates = ['18', '12', '5', '0'];
    const rates = [...baseRates];
    if (prodGst && !rates.includes(prodGst)) {
      rates.push(prodGst);
      rates.sort((a, b) => Number(b) - Number(a));
    }

    return [
      ...rates.map((r) => ({
        label: prodGst === r ? `${r}% (Product)` : `${r}%`,
        val: r,
      })),
      { label: 'Custom', val: 'custom' },
    ];
  }, [db.products, form.productId]);

  // Financial calculations
  const handleFinancialChange = (updates: Partial<typeof form>) => {
    setForm((prev) => {
      const next = { ...prev, ...updates };
      const base = Number(next.basePremium) || 0;
      const disc = Number(next.discount) || 0;

      let tax = Number(next.taxAmount) || 0;
      if (updates.taxRate !== undefined && updates.taxRate !== 'custom') {
        const rate = !isNaN(Number(updates.taxRate)) ? Number(updates.taxRate) : 0;
        tax = Math.max(0, Math.round((base - disc) * (rate / 100)));
      } else if (updates.basePremium !== undefined || updates.discount !== undefined) {
        if (next.taxRate !== 'custom') {
          const rate = next.taxRate !== '' && !isNaN(Number(next.taxRate)) ? Number(next.taxRate) : 18;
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
    const initialInsurer = db.insurers[0]?.id || 'ins-1';
    const prodsForInsurer = db.products.filter((pr) => pr.insurerId === initialInsurer);
    const initialProd = prodsForInsurer[0] || db.products[0];

    const initialBase = initialProd?.minPremium ? Number(initialProd.minPremium) : 25000;
    const initialTaxRate =
      initialProd?.defaultTaxRate !== undefined && initialProd?.defaultTaxRate !== null && initialProd?.defaultTaxRate !== ''
        ? String(initialProd.defaultTaxRate)
        : '18';
    const rateNum = !isNaN(Number(initialTaxRate)) ? Number(initialTaxRate) : 18;
    const initialTax = Math.round(initialBase * (rateNum / 100));
    const initialTotal = initialBase + initialTax;

    let initialSI = 1000000;
    if (initialProd?.availableSumInsuredOptions && initialProd.availableSumInsuredOptions.length > 0) {
      initialSI = Number(initialProd.availableSumInsuredOptions[0]);
    } else if (initialProd?.minSumInsured) {
      initialSI = Number(initialProd.minSumInsured);
    }

    setForm({
      policyNumber: `POL-${Math.floor(23000 + Math.random() * 6000)}`,
      clientId: visibleClients[0]?.id || '',
      insurerId: initialProd?.insurerId || initialInsurer,
      productId: initialProd?.id || 'prod-1',
      category: (initialProd?.category as InsuranceCategory) || 'Health',
      purchaseDate: new Date().toISOString().slice(0, 10),
      issueDate: new Date().toISOString().slice(0, 10),
      startDate: new Date().toISOString().slice(0, 10),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'Issued',
      basePremium: initialBase,
      discount: 0,
      taxRate: initialTaxRate,
      taxAmount: initialTax,
      totalPremium: initialTotal,
      amountPaid: initialTotal,
      outstandingAmount: 0,
      sumInsured: initialSI,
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
          {(p.outstandingAmount ?? 0) > 0 ? (
            <span className="inline-block text-[10px] text-amber-700 bg-amber-50 font-bold px-1.5 py-0.2 rounded border border-amber-200">
              Due: {formatINR(p.outstandingAmount ?? 0)}
            </span>
          ) : (
            <span className="inline-block text-[10px] text-emerald-700 bg-emerald-50 font-bold px-1.5 py-0.2 rounded border border-emerald-200">
              Paid
            </span>
          )}
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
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
        size="full"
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
                <SearchableSelect
                  label="Policyholder Client"
                  required
                  value={form.clientId}
                  onChange={(val) => setForm({ ...form, clientId: val })}
                  options={visibleClients.map((c) => ({
                    value: c.id,
                    label: c.name,
                    subLabel: `${c.clientCode}${c.phone ? ` • ${c.phone}` : ''}`,
                    badge: c.clientType,
                  }))}
                  placeholder="Search or select client..."
                  searchPlaceholder="Search client name, code, phone..."
                />
              </div>

              <div>
                <SearchableSelect
                  label="Insurer"
                  required
                  value={form.insurerId}
                  onChange={(nextInsurer) => {
                    const prods = db.products.filter((pr) => pr.insurerId === nextInsurer);
                    const firstProd = prods[0] || db.products[0];
                    if (firstProd) {
                      setForm((prev) => applyProductToForm(firstProd, { ...prev, insurerId: nextInsurer }));
                    } else {
                      setForm((prev) => ({ ...prev, insurerId: nextInsurer }));
                    }
                  }}
                  options={db.insurers.map((i) => ({
                    value: i.id,
                    label: i.name,
                    subLabel: i.code || i.email,
                    badge: i.type,
                  }))}
                  placeholder="Search or select insurer..."
                  searchPlaceholder="Search insurer name, code..."
                />
              </div>

              <div>
                <SearchableSelect
                  label="Product"
                  required
                  value={form.productId}
                  onChange={(prodId) => {
                    const prod = db.products.find((pr) => pr.id === prodId);
                    if (prod) {
                      setForm((prev) => applyProductToForm(prod, prev));
                    } else {
                      setForm((prev) => ({ ...prev, productId: prodId }));
                    }
                  }}
                  options={(availableProductsForInsurer.length ? availableProductsForInsurer : db.products).map((pr) => ({
                    value: pr.id,
                    label: pr.name,
                    subLabel: `${pr.productCode || ''}${pr.minPremium ? ` • Min: ₹${Number(pr.minPremium).toLocaleString('en-IN')}` : ''}`,
                    badge: pr.category,
                  }))}
                  placeholder="Search or select product..."
                  searchPlaceholder="Search product name, code, category..."
                />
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
                <FormattedNumberInput
                  label="Base Premium"
                  required
                  value={form.basePremium}
                  onChange={(val) => handleFinancialChange({ basePremium: val })}
                  placeholder="25,000"
                />
                {(() => {
                  const selProd = db.products.find((p) => p.id === form.productId);
                  if (selProd?.minPremium) {
                    return (
                      <p className="text-[10px] text-teal-700 font-medium mt-1">
                        Product Minimum: ₹{Number(selProd.minPremium).toLocaleString('en-IN')}
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>

              <FormattedNumberInput
                label="Discount"
                value={form.discount}
                onChange={(val) => handleFinancialChange({ discount: val })}
                placeholder="0"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tax Amount (GST)</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-semibold text-slate-400 select-none">₹</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.taxAmount > 0 || form.taxAmount === 0 ? formatNumberIN(form.taxAmount) : ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, '');
                      handleFinancialChange({ taxAmount: raw ? Number(raw) : 0, taxRate: 'custom' });
                    }}
                    placeholder="0"
                    className="w-full h-10 pl-8 pr-3 text-sm tabular-nums rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="text-[10px] text-slate-500 font-medium">GST Rate:</span>
                  {taxRateButtons.map((t) => (
                    <button
                      key={t.val}
                      type="button"
                      onClick={() => handleFinancialChange({ taxRate: t.val })}
                      className={`px-2 py-0.5 text-[10px] rounded-lg font-semibold transition-colors cursor-pointer border ${
                        form.taxRate === t.val
                          ? 'bg-[#0D8A7E] text-white border-[#0D8A7E]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Total Premium (₹)</label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-sm font-semibold text-[#0D8A7E] select-none">₹</span>
                  <input
                    type="text"
                    disabled
                    value={formatNumberIN(form.totalPremium)}
                    className="w-full h-10 pl-8 pr-3 text-sm tabular-nums font-bold text-[#0D8A7E] rounded-xl border border-slate-200 bg-slate-100 cursor-not-allowed outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">Base (₹{formatNumberIN(form.basePremium)}) − Disc (₹{formatNumberIN(form.discount)}) + Tax (₹{formatNumberIN(form.taxAmount)})</p>
              </div>

              <FormattedNumberInput
                label="Amount Paid"
                value={form.amountPaid}
                onChange={(val) => handleFinancialChange({ amountPaid: val })}
                placeholder="0"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Outstanding Amount (₹)</label>
                <div className="relative flex items-center">
                  <span className={`absolute left-3 text-sm font-semibold select-none ${
                    form.outstandingAmount > 0 ? 'text-amber-600' : 'text-slate-500'
                  }`}>₹</span>
                  <input
                    type="text"
                    disabled
                    value={formatNumberIN(form.outstandingAmount)}
                    className={`w-full h-10 pl-8 pr-3 text-sm tabular-nums font-bold rounded-xl border border-slate-200 bg-slate-100 cursor-not-allowed outline-none ${
                      form.outstandingAmount > 0 ? 'text-amber-600' : 'text-slate-700'
                    }`}
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">Total Premium − Amount Paid</p>
              </div>

              <div>
                <FormattedNumberInput
                  label="Sum Insured"
                  required
                  value={form.sumInsured}
                  onChange={(val) => setForm({ ...form, sumInsured: val })}
                  placeholder="10,00,000"
                />
                {(() => {
                  const selProd = db.products.find((p) => p.id === form.productId);
                  if (selProd?.availableSumInsuredOptions && selProd.availableSumInsuredOptions.length > 0) {
                    return (
                      <div className="mt-1.5 space-y-1">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          <span className="text-[10px] text-slate-500 font-semibold">Product Slabs:</span>
                          {selProd.availableSumInsuredOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setForm({ ...form, sumInsured: Number(opt) })}
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                                form.sumInsured === Number(opt)
                                  ? 'bg-[#0D8A7E] text-white border-[#0D8A7E] shadow-2xs'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#0D8A7E] hover:text-[#0D8A7E]'
                              }`}
                            >
                              ₹{Number(opt).toLocaleString('en-IN')}
                            </button>
                          ))}
                        </div>
                        {selProd.minSumInsured && selProd.maxSumInsured && (
                          <p className="text-[10px] text-slate-400">
                            Allowed Range: ₹{Number(selProd.minSumInsured).toLocaleString('en-IN')} – ₹{Number(selProd.maxSumInsured).toLocaleString('en-IN')}
                          </p>
                        )}
                      </div>
                    );
                  }
                  if (selProd?.minSumInsured || selProd?.maxSumInsured) {
                    return (
                      <p className="text-[10px] text-slate-400 mt-1">
                        Allowed Range: {selProd.minSumInsured ? `₹${Number(selProd.minSumInsured).toLocaleString('en-IN')}` : '₹0'} – {selProd.maxSumInsured ? `₹${Number(selProd.maxSumInsured).toLocaleString('en-IN')}` : 'Any'}
                      </p>
                    );
                  }
                  return null;
                })()}
              </div>

              <FormattedNumberInput
                label="Deductible"
                value={form.deductible}
                onChange={(val) => setForm({ ...form, deductible: val })}
                placeholder="0"
                helperText="Amount payable by the policyholder before insurer coverage applies, as per policy terms."
              />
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
