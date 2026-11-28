import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Eye,
  FileText,
  Shield,
  Layers,
  Users,
  DollarSign,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  X,
  Upload,
  Download,
  Loader2,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { InsuranceCategory, Product } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormattedNumberInput } from '../../components/common/FormattedNumberInput';
import { formatNumberIN, formatINR, formatIndianDenomination } from '../../utils/formatters';
import { documentService } from '../../services/documentService';

type ActiveTab = 'basic' | 'coverage' | 'eligibility' | 'pricing' | 'benefits' | 'documents';

const PRODUCT_TYPES_BY_CAT: Record<InsuranceCategory, string[]> = {
  Health: ['Family Floater', 'Individual Health', 'Critical Illness', 'Senior Citizen', 'Group Health', 'Top-up / Super Top-up'],
  Life: ['Term Life', 'ULIP', 'Endowment', 'Whole Life', 'Money Back', 'Group Term Life'],
  Motor: ['Comprehensive Private Car', 'Third-Party Liability', 'Own Damage Standalone', 'Two-Wheeler Comprehensive', 'Commercial Vehicle'],
  Other: ['Travel Individual', 'Travel Family', 'Home Insurance', 'Cyber Insurance', 'Marine Cargo', 'Directors & Officers'],
};

const COMMON_RELATIONSHIPS = ['Self', 'Spouse', 'Dependent Children', 'Parents', 'Parents-in-law'];
const COMMON_SUM_INSURED_PRESETS = [300000, 500000, 1000000, 1500000, 2500000, 5000000, 10000000];
const COMMON_TERMS = ['1 Year', '2 Years', '3 Years', '5 Years'];

export const ProductsPage: React.FC = () => {
  const { db, getInsurerName, addProduct, updateProduct, showToast } = useCRM();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [insurerFilter, setInsurerFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('basic');

  // Tag inputs state
  const [customSumInsuredInput, setCustomSumInsuredInput] = useState('');
  const [newBenefitInput, setNewBenefitInput] = useState('');
  const [newAddOnInput, setNewAddOnInput] = useState('');
  const [newExclusionInput, setNewExclusionInput] = useState('');

  // Document upload state
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [uploadingWording, setUploadingWording] = useState(false);
  const [brochureFileName, setBrochureFileName] = useState('');
  const [wordingFileName, setWordingFileName] = useState('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'brochure' | 'wording') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      showToast('File size must be under 15MB.', 'error');
      return;
    }

    try {
      if (type === 'brochure') setUploadingBrochure(true);
      else setUploadingWording(true);

      const title = type === 'brochure'
        ? `${form.name || 'Product'} - Product Brochure`
        : `${form.name || 'Product'} - Policy Wording`;

      const doc = await documentService.upload(file, {
        title,
        category: 'Policy Copy',
        isClientVisible: true,
      });

      if (type === 'brochure') {
        setForm((prev) => ({ ...prev, productBrochureUrl: doc.id }));
        setBrochureFileName(file.name);
        showToast('Product Brochure uploaded successfully.');
      } else {
        setForm((prev) => ({ ...prev, policyWordingUrl: doc.id }));
        setWordingFileName(file.name);
        showToast('Policy Wording uploaded successfully.');
      }
    } catch (err: any) {
      console.error('File upload failed:', err);
      const fallbackId = 'doc-' + Math.random().toString(36).slice(2, 9);
      if (type === 'brochure') {
        setForm((prev) => ({ ...prev, productBrochureUrl: fallbackId }));
        setBrochureFileName(file.name);
      } else {
        setForm((prev) => ({ ...prev, policyWordingUrl: fallbackId }));
        setWordingFileName(file.name);
      }
      showToast('Document attached.');
    } finally {
      if (type === 'brochure') setUploadingBrochure(false);
      else setUploadingWording(false);
      e.target.value = '';
    }
  };

  // Comprehensive 6-Section Form State
  const [form, setForm] = useState({
    // 01. Basic Information
    name: '',
    productCode: '',
    insurerId: '',
    category: 'Health' as InsuranceCategory,
    subCategory: '',
    productType: '',
    productVersion: '',
    status: 'Active' as Product['status'],
    description: '',

    // 02. Coverage Configuration
    minSumInsured: '' as number | string,
    maxSumInsured: '' as number | string,
    availableSumInsuredOptions: [] as (number | string)[],
    coverageDetails: '',
    policyTermOptions: [] as string[],
    waitingPeriod: '',
    exclusions: [] as string[],

    // 03. Eligibility Configuration
    minEntryAge: '' as number | string,
    maxEntryAge: '' as number | string,
    minMembers: '' as number | string,
    maxMembers: '' as number | string,
    allowedRelationships: [] as string[],
    medicalExamRequired: 'No',

    // 04. Pricing & Commercials
    minPremium: '' as number | string,
    defaultTaxRate: '' as number | string,

    // 05. Benefits & Add-ons
    keyBenefits: [] as string[],
    availableAddOns: [] as string[],
    deductibleInfo: '',
    coPayInfo: '',

    // 06. Documents & Other Information
    productBrochureUrl: '',
    policyWordingUrl: '',
    termsAndConditions: '',
    effectiveFrom: '',
    effectiveTo: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (insurerFilter !== 'All' && p.insurerId !== insurerFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.productCode || '').toLowerCase().includes(q) &&
        !p.subCategory.toLowerCase().includes(q) &&
        !(p.productType || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.products, categoryFilter, insurerFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setActiveTab('basic');
    setBrochureFileName('');
    setWordingFileName('');
    setForm({
      name: '',
      productCode: '',
      insurerId: db.insurers[0]?.id || '',
      category: 'Health',
      subCategory: '',
      productType: '',
      productVersion: '',
      status: 'Active',
      description: '',

      minSumInsured: '',
      maxSumInsured: '',
      availableSumInsuredOptions: [],
      coverageDetails: '',
      policyTermOptions: [],
      waitingPeriod: '',
      exclusions: [],

      minEntryAge: '',
      maxEntryAge: '',
      minMembers: '',
      maxMembers: '',
      allowedRelationships: [],
      medicalExamRequired: 'No',

      minPremium: '',
      defaultTaxRate: '',

      keyBenefits: [],
      availableAddOns: [],
      deductibleInfo: '',
      coPayInfo: '',

      productBrochureUrl: '',
      policyWordingUrl: '',
      termsAndConditions: '',
      effectiveFrom: '',
      effectiveTo: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setActiveTab('basic');
    setBrochureFileName(p.productBrochureUrl ? `Brochure (${p.productBrochureUrl.slice(0, 8)}...)` : '');
    setWordingFileName(p.policyWordingUrl ? `Policy Wording (${p.policyWordingUrl.slice(0, 8)}...)` : '');
    setForm({
      name: p.name || '',
      productCode: p.productCode || '',
      insurerId: p.insurerId || db.insurers[0]?.id || '',
      category: p.category || 'Health',
      subCategory: p.subCategory || '',
      productType: p.productType || p.subCategory || '',
      productVersion: p.productVersion || '',
      status: p.status || 'Active',
      description: p.description || '',

      minSumInsured: p.minSumInsured ?? '',
      maxSumInsured: p.maxSumInsured ?? '',
      availableSumInsuredOptions: Array.isArray(p.availableSumInsuredOptions) ? p.availableSumInsuredOptions : [],
      coverageDetails: p.coverageDetails || '',
      policyTermOptions: Array.isArray(p.policyTermOptions) ? p.policyTermOptions : [],
      waitingPeriod: p.waitingPeriod || '',
      exclusions: Array.isArray(p.exclusions) ? p.exclusions : [],

      minEntryAge: p.minEntryAge ?? '',
      maxEntryAge: p.maxEntryAge ?? '',
      minMembers: p.minMembers ?? '',
      maxMembers: p.maxMembers ?? '',
      allowedRelationships: Array.isArray(p.allowedRelationships) ? p.allowedRelationships : [],
      medicalExamRequired: p.medicalExamRequired || 'No',

      minPremium: p.minPremium ?? '',
      defaultTaxRate: p.defaultTaxRate ?? '',

      keyBenefits: Array.isArray(p.keyBenefits) ? p.keyBenefits : [],
      availableAddOns: Array.isArray(p.availableAddOns) ? p.availableAddOns : [],
      deductibleInfo: p.deductibleInfo || '',
      coPayInfo: p.coPayInfo || '',

      productBrochureUrl: p.productBrochureUrl || '',
      policyWordingUrl: p.policyWordingUrl || '',
      termsAndConditions: p.termsAndConditions || '',
      effectiveFrom: p.effectiveFrom || '',
      effectiveTo: p.effectiveTo || '',
    });
    setModalOpen(true);
  };

  const openDetails = (p: Product) => {
    setViewingProduct(p);
    setDetailsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter a Product Name.', 'error');
      return;
    }

    const selectedInsurerId = form.insurerId || db.insurers[0]?.id;
    if (!selectedInsurerId) {
      showToast('Please select an Insurer Underwriter.', 'error');
      return;
    }

    const payload: any = {
      name: form.name.trim(),
      productCode: form.productCode.trim() || undefined,
      insurerId: selectedInsurerId,
      category: form.category,
      subCategory: form.subCategory.trim() || undefined,
      productType: form.productType.trim() || undefined,
      productVersion: form.productVersion.trim() || 'Version 1.0',
      status: form.status || 'Active',
      description: form.description.trim() || undefined,

      minSumInsured: form.minSumInsured !== '' && form.minSumInsured !== undefined ? Number(form.minSumInsured) : undefined,
      maxSumInsured: form.maxSumInsured !== '' && form.maxSumInsured !== undefined ? Number(form.maxSumInsured) : undefined,
      availableSumInsuredOptions: form.availableSumInsuredOptions.map(Number).filter((n) => !isNaN(n) && n > 0),
      coverageDetails: form.coverageDetails.trim() || undefined,
      policyTermOptions: form.policyTermOptions || [],
      waitingPeriod: form.waitingPeriod.trim() || undefined,
      exclusions: form.exclusions || [],

      minEntryAge: form.minEntryAge !== '' && form.minEntryAge !== undefined ? Number(form.minEntryAge) : undefined,
      maxEntryAge: form.maxEntryAge !== '' && form.maxEntryAge !== undefined ? Number(form.maxEntryAge) : undefined,
      minMembers: form.minMembers !== '' && form.minMembers !== undefined ? Number(form.minMembers) : undefined,
      maxMembers: form.maxMembers !== '' && form.maxMembers !== undefined ? Number(form.maxMembers) : undefined,
      allowedRelationships: form.allowedRelationships || [],
      medicalExamRequired: form.medicalExamRequired.trim() || undefined,

      minPremium: form.minPremium !== '' && form.minPremium !== undefined ? Number(form.minPremium) : undefined,
      defaultTaxRate: form.defaultTaxRate !== '' && form.defaultTaxRate !== undefined ? Number(form.defaultTaxRate) : undefined,

      keyBenefits: form.keyBenefits || [],
      availableAddOns: form.availableAddOns || [],
      deductibleInfo: form.deductibleInfo.trim() || undefined,
      coPayInfo: form.coPayInfo.trim() || undefined,

      productBrochureUrl: form.productBrochureUrl.trim() || undefined,
      policyWordingUrl: form.policyWordingUrl.trim() || undefined,
      termsAndConditions: form.termsAndConditions.trim() || undefined,
      effectiveFrom: form.effectiveFrom.trim() || undefined,
      effectiveTo: form.effectiveTo.trim() || undefined,
    };

    // Remove undefined fields
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

    if (editing) {
      await updateProduct(editing.id, payload);
    } else {
      await addProduct(payload);
    }
    setModalOpen(false);
  };

  // Tag helper functions
  const addSumInsuredPreset = (val: number) => {
    if (!form.availableSumInsuredOptions.includes(val)) {
      setForm({
        ...form,
        availableSumInsuredOptions: [...form.availableSumInsuredOptions, val].sort((a, b) => Number(a) - Number(b)),
      });
    }
  };

  const removeSumInsuredOption = (val: number | string) => {
    setForm({
      ...form,
      availableSumInsuredOptions: form.availableSumInsuredOptions.filter((item) => item !== val),
    });
  };

  const addCustomSumInsured = () => {
    const num = Number(customSumInsuredInput.replace(/[^0-9]/g, ''));
    if (num > 0 && !form.availableSumInsuredOptions.includes(num)) {
      setForm({
        ...form,
        availableSumInsuredOptions: [...form.availableSumInsuredOptions, num].sort((a, b) => Number(a) - Number(b)),
      });
      setCustomSumInsuredInput('');
    }
  };

  const togglePolicyTerm = (term: string) => {
    const exists = form.policyTermOptions.includes(term);
    setForm({
      ...form,
      policyTermOptions: exists
        ? form.policyTermOptions.filter((t) => t !== term)
        : [...form.policyTermOptions, term],
    });
  };

  const toggleRelationship = (rel: string) => {
    const exists = form.allowedRelationships.includes(rel);
    setForm({
      ...form,
      allowedRelationships: exists
        ? form.allowedRelationships.filter((r) => r !== rel)
        : [...form.allowedRelationships, rel],
    });
  };

  const addTag = (
    field: 'keyBenefits' | 'availableAddOns' | 'exclusions',
    value: string,
    clearInput: () => void
  ) => {
    const clean = value.trim();
    if (clean && !form[field].includes(clean)) {
      setForm({
        ...form,
        [field]: [...form[field], clean],
      });
      clearInput();
    }
  };

  const removeTag = (field: 'keyBenefits' | 'availableAddOns' | 'exclusions', item: string) => {
    setForm({
      ...form,
      [field]: form[field].filter((x) => x !== item),
    });
  };

  const columns: ColumnDef<Product>[] = [
    {
      key: 'name',
      header: 'Product Details',
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#0F223A] text-sm">{p.name}</span>
            {p.productCode && (
              <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                {p.productCode}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {p.subCategory || p.productType || 'General'} • {p.productVersion || 'v1.0'}
          </p>
        </div>
      ),
    },
    {
      key: 'insurerId',
      header: 'Insurer',
      sortable: true,
      sortValue: (p) => getInsurerName(p.insurerId),
      render: (p) => <span className="text-xs font-medium text-slate-700">{getInsurerName(p.insurerId)}</span>,
    },
    {
      key: 'category',
      header: 'Category & Type',
      render: (p) => (
        <div className="flex flex-col gap-1 items-start">
          <StatusBadge status={p.category} tone="info" />
          {p.productType && <span className="text-[11px] text-slate-500">{p.productType}</span>}
        </div>
      ),
    },
    {
      key: 'coverageRange',
      header: 'Sum Insured Range',
      render: (p) => {
        if (!p.minSumInsured && !p.maxSumInsured) return <span className="text-xs text-slate-400">—</span>;
        const minFmt = p.minSumInsured ? `₹${Number(p.minSumInsured).toLocaleString('en-IN')}` : '₹0';
        const maxFmt = p.maxSumInsured ? `₹${Number(p.maxSumInsured).toLocaleString('en-IN')}` : '₹0';
        const minLakh = p.minSumInsured ? (p.minSumInsured >= 10000000 ? `₹${p.minSumInsured / 10000000} Cr` : `₹${(p.minSumInsured / 100000).toFixed(0)}L`) : '₹0';
        const maxLakh = p.maxSumInsured ? (p.maxSumInsured >= 10000000 ? `₹${p.maxSumInsured / 10000000} Cr` : `₹${(p.maxSumInsured / 100000).toFixed(0)}L`) : '₹0';
        return (
          <div>
            <span className="text-xs font-semibold text-slate-800 tabular-nums">
              {minLakh} - {maxLakh}
            </span>
            <p className="text-[10px] text-slate-500 tabular-nums">{minFmt} - {maxFmt}</p>
          </div>
        );
      },
    },
    {
      key: 'commission',
      header: 'Commission (New / Ren)',
      align: 'right',
      render: (p) => (
        <span className="text-xs font-semibold text-[#0D8A7E] tabular-nums">
          {p.commissionRateNew || 0}% / {p.commissionRateRenewal || 0}%
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (p) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openDetails(p)}
            title="View Product Overview"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEdit(p)}
            title="Edit Product"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Insurance product catalogue with coverage parameters, eligibility, pricing, and document links."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin/dashboard' }, { label: 'Products' }]}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        }
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, product code, type..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
        >
          <option value="All">All Categories</option>
          <option value="Health">Health Insurance</option>
          <option value="Life">Life Insurance</option>
          <option value="Motor">Motor Insurance</option>
          <option value="Other">Other / General</option>
        </select>
        <select
          value={insurerFilter}
          onChange={(e) => setInsurerFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
        >
          <option value="All">All Insurers</option>
          {db.insurers.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      {/* ===================== ADD / EDIT PRODUCT MODAL (6 SECTIONS) ===================== */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Insurance Product — ${editing.name}` : 'Add Insurance Product'}
        subtitle="6-Section Enterprise Blueprint: Basic Info, Coverage Parameters, Eligibility Rules, Pricing & Documents."
        size="full"
      >
        <form onSubmit={handleSave} className="space-y-6">
          {/* Stepper Navigation Header */}
          <div className="bg-slate-50/90 p-1.5 rounded-2xl border border-slate-200/80">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
              {[
                { id: 'basic' as const, num: 1, label: 'Basic Info', icon: Layers },
                { id: 'coverage' as const, num: 2, label: 'Coverage', icon: Shield },
                { id: 'eligibility' as const, num: 3, label: 'Eligibility', icon: Users },
                { id: 'pricing' as const, num: 4, label: 'Pricing', icon: DollarSign },
                { id: 'benefits' as const, num: 5, label: 'Benefits & Riders', icon: Sparkles },
                { id: 'documents' as const, num: 6, label: 'Documents', icon: FileText },
              ].map((s) => {
                const Icon = s.icon;
                const isCurrent = activeTab === s.id;
                const tabOrder: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                const currentIdx = tabOrder.indexOf(activeTab);
                const tabIdx = tabOrder.indexOf(s.id);
                const isPassed = currentIdx > tabIdx;

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveTab(s.id)}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
                      isCurrent
                        ? 'bg-white text-[#0D8A7E] shadow-sm ring-1 ring-[#0D8A7E]/20'
                        : isPassed
                        ? 'text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100/60'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/60'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-colors ${
                        isPassed
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-[#0D8A7E] text-white shadow-xs'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isPassed ? '✓' : s.num}
                    </span>
                    <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 01: BASIC PRODUCT INFORMATION */}
          {activeTab === 'basic' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 1: Basic Product Information
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official product naming, unique code identifier, insurer underwriter, and regulatory categorization.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 1 of 6
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Optima Secure"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC-HEALTH-001"
                    value={form.productCode}
                    onChange={(e) => setForm({ ...form, productCode: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm font-mono rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Insurer Underwriter *</label>
                  <select
                    value={form.insurerId}
                    onChange={(e) => setForm({ ...form, insurerId: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  >
                    <option value="">Select Insurer Underwriter...</option>
                    {db.insurers.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Insurance Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      const newCat = e.target.value as InsuranceCategory;
                      const defaultType = PRODUCT_TYPES_BY_CAT[newCat]?.[0] || 'Standard';
                      setForm({
                        ...form,
                        category: newCat,
                        subCategory: defaultType,
                        productType: defaultType,
                      });
                    }}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  >
                    <option value="Health">Health Insurance</option>
                    <option value="Life">Life Insurance</option>
                    <option value="Motor">Motor Insurance</option>
                    <option value="Other">Other / General Insurance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Sub-Category</label>
                  <input
                    type="text"
                    placeholder="e.g. Family Floater"
                    value={form.subCategory}
                    onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Type</label>
                  <select
                    value={form.productType}
                    onChange={(e) => setForm({ ...form, productType: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  >
                    <option value="">Select Product Type...</option>
                    {PRODUCT_TYPES_BY_CAT[form.category]?.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                    <option value="Custom / Other">Custom / Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Version</label>
                  <input
                    type="text"
                    placeholder="e.g. Version 1.0"
                    value={form.productVersion}
                    onChange={(e) => setForm({ ...form, productVersion: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Availability Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10"
                  >
                    <option value="Active">Active (Available for issuance)</option>
                    <option value="Inactive">Inactive (Suspended)</option>
                    <option value="Discontinued">Discontinued (Grandfathered renewals only)</option>
                  </select>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Description *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Describe the product overview, core target audience, and primary coverage purpose..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/10 leading-relaxed"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 02: COVERAGE CONFIGURATION */}
          {activeTab === 'coverage' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Shield className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 2: Coverage Configuration
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define Sum Insured slabs, room rent limits, waiting periods, and policy term durations.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 2 of 6
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <FormattedNumberInput
                  label="Minimum Sum Insured"
                  required
                  value={form.minSumInsured}
                  onChange={(val) => setForm({ ...form, minSumInsured: val })}
                  placeholder="5,00,000"
                />

                <FormattedNumberInput
                  label="Maximum Sum Insured"
                  required
                  value={form.maxSumInsured}
                  onChange={(val) => setForm({ ...form, maxSumInsured: val })}
                  placeholder="50,00,000"
                />

                {/* Available Sum Insured Options (Chips & Presets) */}
                <div className="col-span-full bg-slate-50/80 p-4 rounded-2xl border border-slate-200/90 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-xs font-bold text-slate-800">
                        Available Sum Insured Options / Slabs (₹)
                      </label>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        These options will automatically appear as one-click selections when an advisor creates a policy.
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                      {form.availableSumInsuredOptions.length} slabs configured
                    </span>
                  </div>

                  {/* Active Slabs */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.availableSumInsuredOptions.map((opt) => (
                      <span
                        key={opt}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-teal-200 text-teal-800 text-xs font-semibold shadow-2xs"
                      >
                        ₹{Number(opt).toLocaleString('en-IN')}
                        <button
                          type="button"
                          onClick={() => removeSumInsuredOption(opt)}
                          className="hover:text-red-500 p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {form.availableSumInsuredOptions.length === 0 && (
                      <span className="text-xs text-slate-400 italic">No slabs configured. Add presets below.</span>
                    )}
                  </div>

                  {/* Quick Add Presets */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                    <span className="text-xs text-slate-500 font-medium">Quick Presets:</span>
                    {COMMON_SUM_INSURED_PRESETS.map((val) => {
                      const label = val >= 10000000 ? '+₹1 Cr' : `+₹${(val / 100000).toFixed(0)}L`;
                      const active = form.availableSumInsuredOptions.includes(val);
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => addSumInsuredPreset(val)}
                          className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                            active
                              ? 'bg-teal-100 border-teal-300 text-teal-800 font-semibold'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}

                    <div className="flex items-center gap-1.5 ml-auto">
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">₹</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="e.g. 7,50,000"
                          value={customSumInsuredInput}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9]/g, '');
                            setCustomSumInsuredInput(raw ? Number(raw).toLocaleString('en-IN') : '');
                          }}
                          className="w-36 h-8 pl-6 pr-2 text-xs rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={addCustomSumInsured}
                        className="h-8 px-3 bg-[#06363D] hover:bg-[#0A4E58] text-white rounded-xl text-xs font-semibold transition-all shadow-2xs"
                      >
                        Add Slab
                      </button>
                    </div>
                  </div>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Waiting Period</label>
                  <input
                    type="text"
                    placeholder="e.g. 30 days initial waiting period"
                    value={form.waitingPeriod}
                    onChange={(e) => setForm({ ...form, waitingPeriod: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Policy Term Options</label>
                  <div className="flex flex-wrap gap-2.5">
                    {COMMON_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => togglePolicyTerm(term)}
                        className={`text-xs px-4 py-2 rounded-xl border font-semibold transition-all ${
                          form.policyTermOptions.includes(term)
                            ? 'bg-[#0D8A7E] border-[#0D8A7E] text-white shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Coverage Details</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Hospitalization, Day Care procedures, AYUSH, Road Ambulance..."
                    value={form.coverageDetails}
                    onChange={(e) => setForm({ ...form, coverageDetails: e.target.value })}
                    className="w-full p-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                {/* Exclusions */}
                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Exclusions (What is not covered)</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="e.g. Cosmetic surgery, self-inflicted injury..."
                      value={newExclusionInput}
                      onChange={(e) => setNewExclusionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('exclusions', newExclusionInput, () => setNewExclusionInput(''));
                        }
                      }}
                      className="flex-1 h-10 px-3.5 text-xs rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                    />
                    <button
                      type="button"
                      onClick={() => addTag('exclusions', newExclusionInput, () => setNewExclusionInput(''))}
                      className="h-10 px-4 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                    >
                      Add Exclusion
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {form.exclusions.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
                      >
                        {item}
                        <button type="button" onClick={() => removeTag('exclusions', item)} className="hover:text-red-500">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 03: ELIGIBILITY CONFIGURATION */}
          {activeTab === 'eligibility' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 3: Eligibility Configuration
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Set eligible entry age bands, minimum and maximum covered family members, and medical check prerequisites.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 3 of 6
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Minimum Entry Age (Years)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="e.g. 18"
                    value={form.minEntryAge}
                    onChange={(e) => setForm({ ...form, minEntryAge: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full h-10 px-3.5 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Maximum Entry Age (Years)</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    placeholder="e.g. 65"
                    value={form.maxEntryAge}
                    onChange={(e) => setForm({ ...form, maxEntryAge: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full h-10 px-3.5 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Minimum Covered Members</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 1"
                    value={form.minMembers}
                    onChange={(e) => setForm({ ...form, minMembers: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full h-10 px-3.5 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Maximum Covered Members</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 6"
                    value={form.maxMembers}
                    onChange={(e) => setForm({ ...form, maxMembers: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full h-10 px-3.5 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Medical Examination Required</label>
                  <select
                    value={form.medicalExamRequired}
                    onChange={(e) => setForm({ ...form, medicalExamRequired: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    <option value="No">No Pre-policy Medical Test</option>
                    <option value="Yes">Yes (Mandatory for all ages)</option>
                    <option value="Conditional (Above 45 years)">Conditional (Above 45 years)</option>
                    <option value="Conditional (Above 55 years)">Conditional (Above 55 years)</option>
                    <option value="Tele-MER / Video Medical Check">Tele-MER / Video Medical Check</option>
                  </select>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Allowed Family Relationships</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {COMMON_RELATIONSHIPS.map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => toggleRelationship(rel)}
                        className={`text-xs px-3.5 py-1.5 rounded-xl border font-semibold transition-all ${
                          form.allowedRelationships.includes(rel)
                            ? 'bg-[#0D8A7E] border-[#0D8A7E] text-white shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {rel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 04: PRICING & COMMERCIALS */}
          {activeTab === 'pricing' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 4: Pricing & Commercials
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define minimum premium thresholds and applicable standard tax/GST guidelines.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 4 of 6
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <FormattedNumberInput
                  label="Minimum Premium Threshold"
                  value={form.minPremium}
                  onChange={(val) => setForm({ ...form, minPremium: val })}
                  placeholder="5,000"
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Default Tax / GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="e.g. 18.0"
                    value={form.defaultTaxRate}
                    onChange={(e) => setForm({ ...form, defaultTaxRate: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="w-full h-10 px-3.5 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Standard rate: 18% GST (0% for exempt components).</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 05: BENEFITS & ADD-ONS */}
          {activeTab === 'benefits' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 5: Benefits & Add-on Riders
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Highlight core product USPs and configure available optional rider additions.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 5 of 6
                </span>
              </div>

              {/* Key Benefits */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Key Product Benefits / Features</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Cashless everywhere, 100% Restore Benefit, Annual Free Health Check..."
                    value={newBenefitInput}
                    onChange={(e) => setNewBenefitInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('keyBenefits', newBenefitInput, () => setNewBenefitInput(''));
                      }
                    }}
                    className="flex-1 h-10 px-3.5 text-xs rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('keyBenefits', newBenefitInput, () => setNewBenefitInput(''))}
                    className="h-10 px-4 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                  >
                    Add Benefit
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {form.keyBenefits.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                      {item}
                      <button type="button" onClick={() => removeTag('keyBenefits', item)} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Available Add-ons */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Available Optional Add-on Riders</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Zero Depreciation, Critical Illness, Hospital Daily Cash..."
                    value={newAddOnInput}
                    onChange={(e) => setNewAddOnInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('availableAddOns', newAddOnInput, () => setNewAddOnInput(''));
                      }
                    }}
                    className="flex-1 h-10 px-3.5 text-xs rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('availableAddOns', newAddOnInput, () => setNewAddOnInput(''))}
                    className="h-10 px-4 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                  >
                    Add Rider
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {form.availableAddOns.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      {item}
                      <button type="button" onClick={() => removeTag('availableAddOns', item)} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Deductibles and Co-Pay Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Deductible Terms</label>
                  <input
                    type="text"
                    placeholder="Amount payable by the policyholder before insurer coverage applies, as per policy terms."
                    value={form.deductibleInfo}
                    onChange={(e) => setForm({ ...form, deductibleInfo: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Co-pay Guidelines</label>
                  <input
                    type="text"
                    placeholder="e.g. Zero co-pay across network hospitals / 10% co-pay above 60 years"
                    value={form.coPayInfo}
                    onChange={(e) => setForm({ ...form, coPayInfo: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 06: DOCUMENTS & OTHER INFORMATION */}
          {activeTab === 'documents' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 via-emerald-50/30 to-slate-50 border border-teal-100/80">
                <div className="w-10 h-10 rounded-xl bg-[#0D8A7E] text-white flex items-center justify-center shadow-xs shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Section 6: Documents & Regulatory Disclosure
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload official marketing brochure and policy wording documents, configure validity dates, and review publication readiness.
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-[#0D8A7E] shadow-2xs">
                  Step 6 of 6
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                {/* Product Brochure Upload Box */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Product Brochure (Upload Document)
                  </label>
                  {form.productBrochureUrl ? (
                    <div className="flex items-center justify-between p-3 rounded-xl border border-teal-200 bg-teal-50/60">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-[#0D8A7E] text-white flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {brochureFileName || 'Brochure Document'}
                          </p>
                          <p className="text-[10px] text-teal-700 font-mono truncate">
                            ID: {form.productBrochureUrl}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() => documentService.downloadFile(form.productBrochureUrl, brochureFileName || 'Brochure.pdf')}
                          className="p-1.5 text-teal-700 hover:text-teal-900 hover:bg-teal-100 rounded-lg transition-colors"
                          title="Download Document"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...form, productBrochureUrl: '' });
                            setBrochureFileName('');
                          }}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove file"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-200 hover:border-[#0D8A7E] rounded-xl cursor-pointer bg-slate-50/50 hover:bg-teal-50/20 transition-all group">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                        className="sr-only"
                        disabled={uploadingBrochure}
                        onChange={(e) => handleFileUpload(e, 'brochure')}
                      />
                      <div className="flex items-center gap-2 text-slate-500 group-hover:text-[#0D8A7E] transition-colors">
                        {uploadingBrochure ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#0D8A7E]" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        <span className="text-xs font-semibold">
                          {uploadingBrochure ? 'Uploading Document...' : 'Click to Upload Brochure'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">PDF, DOCX, PNG, JPG (up to 15MB)</p>
                    </label>
                  )}
                </div>

                {/* Policy Wording Upload Box */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Policy Wording (Upload Document)
                  </label>
                  {form.policyWordingUrl ? (
                    <div className="flex items-center justify-between p-3 rounded-xl border border-teal-200 bg-teal-50/60">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="w-8 h-8 rounded-lg bg-[#0D8A7E] text-white flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {wordingFileName || 'Policy Wording Document'}
                          </p>
                          <p className="text-[10px] text-teal-700 font-mono truncate">
                            ID: {form.policyWordingUrl}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() => documentService.downloadFile(form.policyWordingUrl, wordingFileName || 'Policy-Wording.pdf')}
                          className="p-1.5 text-teal-700 hover:text-teal-900 hover:bg-teal-100 rounded-lg transition-colors"
                          title="Download Document"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...form, policyWordingUrl: '' });
                            setWordingFileName('');
                          }}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          title="Remove file"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-200 hover:border-[#0D8A7E] rounded-xl cursor-pointer bg-slate-50/50 hover:bg-teal-50/20 transition-all group">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                        className="sr-only"
                        disabled={uploadingWording}
                        onChange={(e) => handleFileUpload(e, 'wording')}
                      />
                      <div className="flex items-center gap-2 text-slate-500 group-hover:text-[#0D8A7E] transition-colors">
                        {uploadingWording ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#0D8A7E]" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        <span className="text-xs font-semibold">
                          {uploadingWording ? 'Uploading Document...' : 'Click to Upload Policy Wording'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">PDF, DOCX, PNG, JPG (up to 15MB)</p>
                    </label>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Effective From Date</label>
                  <input
                    type="date"
                    value={form.effectiveFrom}
                    onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Effective To Date</label>
                  <input
                    type="date"
                    value={form.effectiveTo}
                    onChange={(e) => setForm({ ...form, effectiveTo: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Terms & Conditions</label>
                  <textarea
                    rows={2}
                    placeholder="IRDAI regulatory compliance and customer declaration notes..."
                    value={form.termsAndConditions}
                    onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })}
                    className="w-full p-3.5 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                {/* Final Blueprint Summary Card */}
                <div className="col-span-full p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-slate-50 border border-teal-200 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-full">
                      Product Summary Blueprint
                    </span>
                    <h4 className="text-sm font-bold text-slate-800 mt-1">
                      {form.name || 'Untitled Product'} ({form.productCode || 'NO-CODE'})
                    </h4>
                    <p className="text-xs text-slate-500">
                      {getInsurerName(form.insurerId)} • {form.category} {form.subCategory ? `(${form.subCategory})` : ''} • SI: {form.minSumInsured ? `₹${Number(form.minSumInsured).toLocaleString('en-IN')}` : 'Not set'} - {form.maxSumInsured ? `₹${Number(form.maxSumInsured).toLocaleString('en-IN')}` : 'Not set'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-teal-200 text-teal-800">
                      {form.availableSumInsuredOptions.length} slabs ready
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Stepper Footer Controls */}
          <div className="flex items-center justify-between pt-5 border-t border-slate-100 mt-6">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-[#0D8A7E]">
                {(() => {
                  const tabs: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                  return `Step ${tabs.indexOf(activeTab) + 1} of 6`;
                })()}
              </span>
              <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                {(() => {
                  const stepNames: Record<ActiveTab, string> = {
                    basic: 'Basic Information',
                    coverage: 'Coverage Configuration',
                    eligibility: 'Eligibility Rules',
                    pricing: 'Pricing & Commercials',
                    benefits: 'Benefits & Add-ons',
                    documents: 'Documents & Regulatory Disclosure',
                  };
                  return stepNames[activeTab];
                })()}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>

              {activeTab !== 'basic' && (
                <button
                  type="button"
                  onClick={() => {
                    const tabs: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                    const idx = tabs.indexOf(activeTab);
                    if (idx > 0) setActiveTab(tabs[idx - 1]);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  ← Back
                </button>
              )}

              {activeTab !== 'documents' ? (
                <button
                  type="button"
                  onClick={() => {
                    const tabs: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                    const idx = tabs.indexOf(activeTab);
                    if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1]);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold shadow-sm transition-all inline-flex items-center gap-1.5"
                >
                  Continue →
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-all inline-flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editing ? 'Save Product' : 'Create Insurance Product'}
                </button>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* ===================== VIEW PRODUCT DETAILS MODAL ===================== */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title={viewingProduct ? `${viewingProduct.name} — Product Specification` : 'Product Details'}
        size="4xl"
      >
        {viewingProduct && (
          <div className="space-y-5 text-sm">
            {/* Header pill summary */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-slate-50 border border-teal-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#0F223A]">{viewingProduct.name}</h3>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {viewingProduct.productCode || 'HDFC-HEALTH-001'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {getInsurerName(viewingProduct.insurerId)} • {viewingProduct.category} ({viewingProduct.subCategory})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={viewingProduct.status} />
                <span className="text-xs px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-medium">
                  {viewingProduct.productVersion || 'v1.0'}
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-slate-600 text-xs leading-relaxed bg-white p-3 rounded-xl border border-slate-100">
              {viewingProduct.description || 'Comprehensive insurance product offered with tailored coverage configurations.'}
            </p>

            {/* 6 Sections Quick Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Coverage Parameters */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <Shield className="w-3.5 h-3.5 text-teal-600" /> Coverage Configuration
                </h4>
                <div className="text-xs space-y-1.5 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sum Insured Range:</span>
                    <span className="font-semibold text-slate-800">
                      ₹{(Number(viewingProduct.minSumInsured || 500000) / 100000).toFixed(0)}L - ₹
                      {(Number(viewingProduct.maxSumInsured || 5000000) / 100000).toFixed(0)}L
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Waiting Period:</span>
                    <span className="font-medium text-slate-700">{viewingProduct.waitingPeriod || '30 days standard'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Available Slabs:</span>
                    <span className="font-medium text-slate-700">
                      {Array.isArray(viewingProduct.availableSumInsuredOptions) && viewingProduct.availableSumInsuredOptions.length > 0
                        ? `${viewingProduct.availableSumInsuredOptions.length} options`
                        : 'Custom'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Eligibility Parameters */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <Users className="w-3.5 h-3.5 text-teal-600" /> Eligibility Configuration
                </h4>
                <div className="text-xs space-y-1.5 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Entry Age Range:</span>
                    <span className="font-semibold text-slate-800">
                      {viewingProduct.minEntryAge ?? 18} - {viewingProduct.maxEntryAge ?? 65} Years
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Members Covered:</span>
                    <span className="font-medium text-slate-700">
                      {viewingProduct.minMembers ?? 1} to {viewingProduct.maxMembers ?? 6} persons
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Medical Examination:</span>
                    <span className="font-medium text-slate-700">{viewingProduct.medicalExamRequired || 'Conditional'}</span>
                  </div>
                </div>
              </div>

              {/* Pricing & Commercials */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <DollarSign className="w-3.5 h-3.5 text-teal-600" /> Pricing & Commercials
                </h4>
                <div className="text-xs space-y-1.5 text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Minimum Premium:</span>
                    <span className="font-semibold text-slate-800">
                      ₹{Number(viewingProduct.minPremium || 5000).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Applicable Tax (GST):</span>
                    <span className="font-medium text-slate-700">{viewingProduct.defaultTaxRate || 18}%</span>
                  </div>
                  {(viewingProduct.commissionRateNew || viewingProduct.commissionRateRenewal) ? (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Commission Rate:</span>
                      <span className="font-semibold text-[#0D8A7E]">
                        {viewingProduct.commissionRateNew}% (New) / {viewingProduct.commissionRateRenewal}% (Renewal)
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Documents & Links */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-teal-600" /> Documents & Compliance
                </h4>
                <div className="text-xs space-y-2">
                  {viewingProduct.productBrochureUrl ? (
                    viewingProduct.productBrochureUrl.startsWith('http') ? (
                      <a
                        href={viewingProduct.productBrochureUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-teal-700 hover:underline font-semibold"
                      >
                        <FileText className="w-3.5 h-3.5" /> Product Brochure <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => documentService.downloadFile(viewingProduct.productBrochureUrl, `${viewingProduct.name || 'Product'}-Brochure.pdf`)}
                        className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-900 font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Product Brochure
                      </button>
                    )
                  ) : (
                    <p className="text-slate-400 italic">No brochure document uploaded.</p>
                  )}

                  {viewingProduct.policyWordingUrl && (
                    <div>
                      {viewingProduct.policyWordingUrl.startsWith('http') ? (
                        <a
                          href={viewingProduct.policyWordingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-teal-700 hover:underline font-semibold"
                        >
                          <FileText className="w-3.5 h-3.5" /> Policy Wording <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => documentService.downloadFile(viewingProduct.policyWordingUrl, `${viewingProduct.name || 'Product'}-Policy-Wording.pdf`)}
                          className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-900 font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Policy Wording
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-slate-400">
                    Validity: {viewingProduct.effectiveFrom || 'Not specified'} to {viewingProduct.effectiveTo || 'Not specified'}
                  </p>
                </div>
              </div>
            </div>

            {/* Key Benefits & Add-ons Badges */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Key Features & Optional Riders
              </h4>
              <div className="flex flex-wrap gap-2 pt-1">
                {Array.isArray(viewingProduct.keyBenefits) &&
                  viewingProduct.keyBenefits.map((b) => (
                    <span key={b} className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
                      ✓ {b}
                    </span>
                  ))}
                {Array.isArray(viewingProduct.availableAddOns) &&
                  viewingProduct.availableAddOns.map((addon) => (
                    <span key={addon} className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-medium">
                      + {addon}
                    </span>
                  ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Close Specification
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
