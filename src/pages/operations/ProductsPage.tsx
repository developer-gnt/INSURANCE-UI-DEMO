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
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { InsuranceCategory, Product } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { FormattedNumberInput } from '../../components/common/FormattedNumberInput';
import { formatNumberIN, formatINR, formatIndianDenomination } from '../../utils/formatters';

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
  const { db, getInsurerName, addProduct, updateProduct } = useCRM();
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

  // Comprehensive 6-Section Form State
  const [form, setForm] = useState({
    // 01. Basic Information
    name: '',
    productCode: '',
    insurerId: db.insurers[0]?.id || 'ins-1',
    category: 'Health' as InsuranceCategory,
    subCategory: 'Family Floater',
    productType: 'Family Floater',
    productVersion: 'Version 1.0',
    status: 'Active' as Product['status'],
    description: '',

    // 02. Coverage Configuration
    minSumInsured: 500000,
    maxSumInsured: 5000000,
    availableSumInsuredOptions: [500000, 1000000, 1500000, 2500000, 5000000] as (number | string)[],
    coverageDetails: 'In-patient hospitalization, pre & post hospitalization, day care treatments, AYUSH treatments, ambulance charges.',
    policyTermOptions: ['1 Year', '2 Years', '3 Years'] as string[],
    waitingPeriod: '30 days initial waiting period',
    pedWaitingPeriod: '36 months for pre-existing diseases',
    roomRentLimit: 'No Room Rent Capping (Single Private AC Room)',
    coPayment: 'Zero co-pay (10% co-pay above 60 years)',
    exclusions: ['Cosmetic surgery', 'Self-inflicted injuries', 'Adventure sports without rider'] as string[],

    // 03. Eligibility Configuration
    minEntryAge: 18,
    maxEntryAge: 65,
    minMembers: 1,
    maxMembers: 6,
    allowedRelationships: ['Self', 'Spouse', 'Dependent Children'] as string[],
    medicalExamRequired: 'Conditional (Above 45 years)',
    preExistingRules: 'Subject to underwriting review; tele-mer or medical exam for declared PED.',

    // 04. Pricing & Commercials
    minPremium: 6500,
    defaultTaxRate: 18.0,
    commissionRateNew: 15,
    commissionRateRenewal: 15,

    // 05. Benefits & Add-ons
    keyBenefits: ['Cashless Hospitalization Across 10,000+ Hospitals', 'Restore Benefit (100% Reload)', 'No Claim Bonus up to 100%'] as string[],
    availableAddOns: ['Critical Illness Cover', 'Hospital Daily Cash', 'Consumables Cover', 'Global Health Cover'] as string[],
    deductibleInfo: 'Zero deductible standard. Optional voluntary deductible of ₹10,000 / ₹25,000 for discount.',
    coPayInfo: 'Zero co-pay under age 60.',

    // 06. Documents & Other Information
    productBrochureUrl: '',
    policyWordingUrl: '',
    benefitIllustrationUrl: '',
    termsAndConditions: 'Governed by IRDAI regulations and insurer standard policy wording.',
    officialProductUrl: 'https://www.hdfcergo.com/health-insurance/optima-secure',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2027-12-31',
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
    setForm({
      name: '',
      productCode: `PROD-${Math.floor(1000 + Math.random() * 9000)}`,
      insurerId: db.insurers[0]?.id || 'ins-1',
      category: 'Health',
      subCategory: 'Family Floater',
      productType: 'Family Floater',
      productVersion: 'Version 1.0',
      status: 'Active',
      description: '',

      minSumInsured: 500000,
      maxSumInsured: 5000000,
      availableSumInsuredOptions: [500000, 1000000, 1500000, 2500000, 5000000],
      coverageDetails: 'Hospitalization and comprehensive medical coverage.',
      policyTermOptions: ['1 Year', '2 Years', '3 Years'],
      waitingPeriod: '30 days initial waiting period',
      pedWaitingPeriod: '36 months for pre-existing diseases',
      roomRentLimit: 'Single Private Room',
      coPayment: 'Zero co-pay',
      exclusions: ['Cosmetic treatments', 'Self-inflicted injuries'],

      minEntryAge: 18,
      maxEntryAge: 65,
      minMembers: 1,
      maxMembers: 6,
      allowedRelationships: ['Self', 'Spouse', 'Dependent Children'],
      medicalExamRequired: 'Conditional (Above 45 years)',
      preExistingRules: 'As per insurer underwriting guidelines.',

      minPremium: 5000,
      defaultTaxRate: 18.0,
      commissionRateNew: 15,
      commissionRateRenewal: 15,

      keyBenefits: ['Cashless Hospitalization', 'Quick Settlement'],
      availableAddOns: ['Critical Illness Cover', 'Hospital Daily Cash'],
      deductibleInfo: 'Zero deductible standard.',
      coPayInfo: 'Zero co-pay',

      productBrochureUrl: '',
      policyWordingUrl: '',
      benefitIllustrationUrl: '',
      termsAndConditions: 'Standard policy terms and IRDAI rules apply.',
      officialProductUrl: '',
      effectiveFrom: new Date().toISOString().slice(0, 10),
      effectiveTo: '2028-12-31',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setActiveTab('basic');
    setForm({
      name: p.name || '',
      productCode: p.productCode || `PROD-${p.id.slice(0, 6).toUpperCase()}`,
      insurerId: p.insurerId || db.insurers[0]?.id || 'ins-1',
      category: p.category || 'Health',
      subCategory: p.subCategory || 'Family Floater',
      productType: p.productType || p.subCategory || 'Family Floater',
      productVersion: p.productVersion || 'Version 1.0',
      status: p.status || 'Active',
      description: p.description || '',

      minSumInsured: p.minSumInsured ?? 500000,
      maxSumInsured: p.maxSumInsured ?? 5000000,
      availableSumInsuredOptions: Array.isArray(p.availableSumInsuredOptions) && p.availableSumInsuredOptions.length > 0
        ? p.availableSumInsuredOptions
        : [500000, 1000000, 2000000, 5000000],
      coverageDetails: p.coverageDetails || 'Standard hospitalization and medical coverage.',
      policyTermOptions: Array.isArray(p.policyTermOptions) && p.policyTermOptions.length > 0 ? p.policyTermOptions : ['1 Year', '2 Years', '3 Years'],
      waitingPeriod: p.waitingPeriod || '30 days initial waiting period',
      pedWaitingPeriod: p.pedWaitingPeriod || '36 months for pre-existing conditions',
      roomRentLimit: p.roomRentLimit || 'Single Private AC Room',
      coPayment: p.coPayment || p.coPayInfo || 'Zero co-pay',
      exclusions: Array.isArray(p.exclusions) ? p.exclusions : ['Cosmetic surgery', 'Self-inflicted injuries'],

      minEntryAge: p.minEntryAge ?? 18,
      maxEntryAge: p.maxEntryAge ?? 65,
      minMembers: p.minMembers ?? 1,
      maxMembers: p.maxMembers ?? 6,
      allowedRelationships: Array.isArray(p.allowedRelationships) && p.allowedRelationships.length > 0
        ? p.allowedRelationships
        : ['Self', 'Spouse', 'Dependent Children'],
      medicalExamRequired: p.medicalExamRequired || 'Conditional (Above 45 years)',
      preExistingRules: p.preExistingRules || 'Underwriting review applies for declared medical history.',

      minPremium: p.minPremium ?? 6500,
      defaultTaxRate: p.defaultTaxRate ?? 18.0,
      commissionRateNew: p.commissionRateNew ?? 15,
      commissionRateRenewal: p.commissionRateRenewal ?? 15,

      keyBenefits: Array.isArray(p.keyBenefits) ? p.keyBenefits : ['Cashless claim processing'],
      availableAddOns: Array.isArray(p.availableAddOns) ? p.availableAddOns : ['Critical Illness Rider'],
      deductibleInfo: p.deductibleInfo || 'Zero deductible standard.',
      coPayInfo: p.coPayInfo || 'Zero co-pay',

      productBrochureUrl: p.productBrochureUrl || '',
      policyWordingUrl: p.policyWordingUrl || '',
      benefitIllustrationUrl: p.benefitIllustrationUrl || '',
      termsAndConditions: p.termsAndConditions || 'Standard IRDAI terms and conditions apply.',
      officialProductUrl: p.officialProductUrl || '',
      effectiveFrom: p.effectiveFrom || '2026-01-01',
      effectiveTo: p.effectiveTo || '2028-12-31',
    });
    setModalOpen(true);
  };

  const openDetails = (p: Product) => {
    setViewingProduct(p);
    setDetailsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const payload: Omit<Product, 'id'> = {
      ...form,
      name: form.name.trim(),
      productCode: form.productCode.trim(),
      minSumInsured: Number(form.minSumInsured) || 0,
      maxSumInsured: Number(form.maxSumInsured) || 0,
      minPremium: Number(form.minPremium) || 0,
      defaultTaxRate: Number(form.defaultTaxRate) || 18,
      commissionRateNew: Number(form.commissionRateNew) || 0,
      commissionRateRenewal: Number(form.commissionRateRenewal) || 0,
    };

    if (editing) {
      updateProduct(editing.id, payload);
    } else {
      addProduct(payload);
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
        size="2xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* Section Navigation Tabs */}
          <div className="flex border-b border-slate-200 overflow-x-auto gap-1 pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('basic')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'basic' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              01. Basic Info
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coverage')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'coverage' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              02. Coverage
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('eligibility')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'eligibility' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              03. Eligibility
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pricing')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'pricing' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              04. Pricing
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('benefits')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'benefits' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              05. Benefits & Add-ons
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                activeTab === 'documents' ? 'bg-[#EDF9F4] text-[#0D8A7E]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              06. Documents & Links
            </button>
          </div>

          {/* TAB 01: BASIC PRODUCT INFORMATION */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 1: Basic Product Information</span> — Primary identifiers, insurer partner, and categorization.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Optima Secure"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HDFC-HEALTH-001"
                    value={form.productCode}
                    onChange={(e) => setForm({ ...form, productCode: e.target.value })}
                    className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Insurer *</label>
                  <select
                    value={form.insurerId}
                    onChange={(e) => setForm({ ...form, insurerId: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    {db.insurers.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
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
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    <option value="Health">Health</option>
                    <option value="Life">Life</option>
                    <option value="Motor">Motor</option>
                    <option value="Other">Other / General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sub-Category</label>
                  <input
                    type="text"
                    placeholder="e.g. Family Floater"
                    value={form.subCategory}
                    onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Type</label>
                  <select
                    value={form.productType}
                    onChange={(e) => setForm({ ...form, productType: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    {PRODUCT_TYPES_BY_CAT[form.category]?.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                    <option value="Custom / Other">Custom / Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Version</label>
                  <input
                    type="text"
                    placeholder="e.g. Version 1.0"
                    value={form.productVersion}
                    onChange={(e) => setForm({ ...form, productVersion: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Discontinued">Discontinued</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Description *</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Describe the insurance product overview and primary objective..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 02: COVERAGE CONFIGURATION */}
          {activeTab === 'coverage' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 2: Coverage Configuration</span> — Define what coverage options the insurer offers. Slabs defined here automatically link to Policy creation.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <div className="sm:col-span-2 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200">
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Available Sum Insured Options / Slabs (₹)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    These options automatically populate the Sum Insured dropdown during policy creation.
                  </p>

                  {/* Active Slabs */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {form.availableSumInsuredOptions.map((opt) => (
                      <span
                        key={opt}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold"
                      >
                        ₹{Number(opt).toLocaleString('en-IN')}
                        <button
                          type="button"
                          onClick={() => removeSumInsuredOption(opt)}
                          className="hover:text-red-500"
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
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200">
                    <span className="text-[11px] text-slate-500 mr-1 font-medium">Quick Presets:</span>
                    {COMMON_SUM_INSURED_PRESETS.map((val) => {
                      const label = val >= 10000000 ? '+₹1 Cr' : `+₹${(val / 100000).toFixed(0)}L`;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => addSumInsuredPreset(val)}
                          className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                            form.availableSumInsuredOptions.includes(val)
                              ? 'bg-teal-100 border-teal-300 text-teal-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}

                    <div className="flex items-center gap-1 ml-auto">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">₹</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="e.g. 7,50,000"
                          value={customSumInsuredInput}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9]/g, '');
                            setCustomSumInsuredInput(raw ? Number(raw).toLocaleString('en-IN') : '');
                          }}
                          className="w-32 h-7 pl-5 pr-2 text-xs rounded border border-slate-200 outline-none focus:border-[#0D8A7E]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={addCustomSumInsured}
                        className="h-7 px-2.5 bg-slate-700 hover:bg-slate-800 text-white rounded text-xs font-medium"
                      >
                        Add Slabs
                      </button>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Coverage Details</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Hospitalization, Day Care procedures, AYUSH, Road Ambulance..."
                    value={form.coverageDetails}
                    onChange={(e) => setForm({ ...form, coverageDetails: e.target.value })}
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                {/* Policy Term Options */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Term Options</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {COMMON_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => togglePolicyTerm(term)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                          form.policyTermOptions.includes(term)
                            ? 'bg-[#0D8A7E] border-[#0D8A7E] text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Room Rent Limit</label>
                  <input
                    type="text"
                    placeholder="e.g. No Capping / Single Private Room"
                    value={form.roomRentLimit}
                    onChange={(e) => setForm({ ...form, roomRentLimit: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Waiting Period</label>
                  <input
                    type="text"
                    placeholder="e.g. 30 days initial waiting period"
                    value={form.waitingPeriod}
                    onChange={(e) => setForm({ ...form, waitingPeriod: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pre-existing Disease (PED) Waiting Period</label>
                  <input
                    type="text"
                    placeholder="e.g. 36 months for pre-existing diseases"
                    value={form.pedWaitingPeriod}
                    onChange={(e) => setForm({ ...form, pedWaitingPeriod: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Co-payment Terms</label>
                  <input
                    type="text"
                    placeholder="e.g. Zero co-pay (10% co-pay above 60 years)"
                    value={form.coPayment}
                    onChange={(e) => setForm({ ...form, coPayment: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                {/* Exclusions */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Exclusions (What is not covered)</label>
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
                      className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#0D8A7E]"
                    />
                    <button
                      type="button"
                      onClick={() => addTag('exclusions', newExclusionInput, () => setNewExclusionInput(''))}
                      className="h-9 px-3 bg-slate-700 text-white rounded-lg text-xs font-medium"
                    >
                      Add Exclusion
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {form.exclusions.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs"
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
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 3: Eligibility Configuration</span> — Age limits, covered members, relationships, and medical underwriting prerequisites.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Minimum Entry Age (Years)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.minEntryAge}
                    onChange={(e) => setForm({ ...form, minEntryAge: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Maximum Entry Age (Years)</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={form.maxEntryAge}
                    onChange={(e) => setForm({ ...form, maxEntryAge: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Minimum Covered Members</label>
                  <input
                    type="number"
                    min="1"
                    value={form.minMembers}
                    onChange={(e) => setForm({ ...form, minMembers: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Maximum Covered Members</label>
                  <input
                    type="number"
                    min="1"
                    value={form.maxMembers}
                    onChange={(e) => setForm({ ...form, maxMembers: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Allowed Family Relationships</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {COMMON_RELATIONSHIPS.map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => toggleRelationship(rel)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                          form.allowedRelationships.includes(rel)
                            ? 'bg-[#0D8A7E] border-[#0D8A7E] text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {rel}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Medical Examination Required</label>
                  <select
                    value={form.medicalExamRequired}
                    onChange={(e) => setForm({ ...form, medicalExamRequired: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  >
                    <option value="No">No Pre-policy Medical Test</option>
                    <option value="Yes">Yes (Mandatory for all ages)</option>
                    <option value="Conditional (Above 45 years)">Conditional (Above 45 years)</option>
                    <option value="Conditional (Above 55 years)">Conditional (Above 55 years)</option>
                    <option value="Tele-MER / Video Medical Check">Tele-MER / Video Medical Check</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pre-existing Conditions Underwriting</label>
                  <input
                    type="text"
                    placeholder="e.g. Underwriting review required for declared history"
                    value={form.preExistingRules}
                    onChange={(e) => setForm({ ...form, preExistingRules: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 04: PRICING & COMMERCIALS */}
          {activeTab === 'pricing' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 4: Pricing & Commercials</span> — Minimum premium thresholds, default tax guidelines, and commission splits.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormattedNumberInput
                  label="Minimum Premium Threshold"
                  value={form.minPremium}
                  onChange={(val) => setForm({ ...form, minPremium: val })}
                  placeholder="5,000"
                />

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Default Applicable Tax / GST Rate (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.defaultTaxRate}
                    onChange={(e) => setForm({ ...form, defaultTaxRate: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Standard rate: 18% GST (0% for exempt/life savings components).</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">New Business Commission (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.commissionRateNew}
                    onChange={(e) => setForm({ ...form, commissionRateNew: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Commission (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.commissionRateRenewal}
                    onChange={(e) => setForm({ ...form, commissionRateRenewal: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 05: BENEFITS & ADD-ONS */}
          {activeTab === 'benefits' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 5: Benefits & Add-on Riders</span> — Highlighted product USPs and add-on coverage riders.
              </div>

              {/* Key Benefits */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Key Product Benefits / Features</label>
                <div className="flex gap-2 mb-2">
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
                    className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('keyBenefits', newBenefitInput, () => setNewBenefitInput(''))}
                    className="h-9 px-3 bg-slate-700 text-white rounded-lg text-xs font-medium"
                  >
                    Add Benefit
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.keyBenefits.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium"
                    >
                      <CheckCircle2 className="w-3 h-3 text-teal-600" />
                      {item}
                      <button type="button" onClick={() => removeTag('keyBenefits', item)} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Available Add-ons */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Available Optional Add-on Riders</label>
                <div className="flex gap-2 mb-2">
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
                    className="flex-1 h-9 px-3 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('availableAddOns', newAddOnInput, () => setNewAddOnInput(''))}
                    className="h-9 px-3 bg-slate-700 text-white rounded-lg text-xs font-medium"
                  >
                    Add Rider
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.availableAddOns.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-medium"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-600" />
                      {item}
                      <button type="button" onClick={() => removeTag('availableAddOns', item)} className="hover:text-red-500">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Deductibles and Co-Pay Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Deductible Terms</label>
                  <input
                    type="text"
                    placeholder="e.g. Zero deductible standard; voluntary deductible available"
                    value={form.deductibleInfo}
                    onChange={(e) => setForm({ ...form, deductibleInfo: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Co-pay Guidelines</label>
                  <input
                    type="text"
                    placeholder="e.g. Zero co-pay across network hospitals"
                    value={form.coPayInfo}
                    onChange={(e) => setForm({ ...form, coPayInfo: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 06: DOCUMENTS & OTHER INFORMATION */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Section 6: Documents & Other Information</span> — Upload or link brochures, policy wording, illustration, and validity horizons.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Product Brochure URL / Doc</label>
                  <input
                    type="text"
                    placeholder="https://.../brochure.pdf"
                    value={form.productBrochureUrl}
                    onChange={(e) => setForm({ ...form, productBrochureUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Policy Wording URL / Doc</label>
                  <input
                    type="text"
                    placeholder="https://.../policy-wording.pdf"
                    value={form.policyWordingUrl}
                    onChange={(e) => setForm({ ...form, policyWordingUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Benefit Illustration URL</label>
                  <input
                    type="text"
                    placeholder="https://.../benefit-illustration.pdf"
                    value={form.benefitIllustrationUrl}
                    onChange={(e) => setForm({ ...form, benefitIllustrationUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Official Insurer Product URL</label>
                  <input
                    type="text"
                    placeholder="https://www.hdfcergo.com/health-insurance/..."
                    value={form.officialProductUrl}
                    onChange={(e) => setForm({ ...form, officialProductUrl: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Effective From Date</label>
                  <input
                    type="date"
                    value={form.effectiveFrom}
                    onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Effective To Date</label>
                  <input
                    type="date"
                    value={form.effectiveTo}
                    onChange={(e) => setForm({ ...form, effectiveTo: e.target.value })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none focus:border-[#0D8A7E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Terms & Conditions</label>
                  <textarea
                    rows={2}
                    placeholder="IRDAI regulatory compliance and customer declaration notes..."
                    value={form.termsAndConditions}
                    onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })}
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div className="flex items-center gap-1.5">
              {activeTab !== 'basic' && (
                <button
                  type="button"
                  onClick={() => {
                    const tabs: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                    const idx = tabs.indexOf(activeTab);
                    if (idx > 0) setActiveTab(tabs[idx - 1]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  ← Previous Section
                </button>
              )}
              {activeTab !== 'documents' && (
                <button
                  type="button"
                  onClick={() => {
                    const tabs: ActiveTab[] = ['basic', 'coverage', 'eligibility', 'pricing', 'benefits', 'documents'];
                    const idx = tabs.indexOf(activeTab);
                    if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1]);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-teal-200 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  Next Section →
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold shadow-sm transition-all"
              >
                {editing ? 'Save Product' : 'Create Insurance Product'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* ===================== VIEW PRODUCT DETAILS MODAL ===================== */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title={viewingProduct ? `${viewingProduct.name} — Product Specification` : 'Product Details'}
        size="xl"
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
                    <span className="text-slate-500">Room Rent Limit:</span>
                    <span className="font-medium text-slate-700">{viewingProduct.roomRentLimit || 'Single Private AC Room'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PED Waiting Period:</span>
                    <span className="font-medium text-slate-700">{viewingProduct.pedWaitingPeriod || '36 months'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Co-payment:</span>
                    <span className="font-medium text-slate-700">{viewingProduct.coPayment || viewingProduct.coPayInfo || 'Zero co-pay'}</span>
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
                  <div className="flex justify-between">
                    <span className="text-slate-500">Commission Rate:</span>
                    <span className="font-semibold text-[#0D8A7E]">
                      {viewingProduct.commissionRateNew}% (New) / {viewingProduct.commissionRateRenewal}% (Renewal)
                    </span>
                  </div>
                </div>
              </div>

              {/* Documents & Links */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                  <FileText className="w-3.5 h-3.5 text-teal-600" /> Documents & Portals
                </h4>
                <div className="text-xs space-y-1.5">
                  {viewingProduct.officialProductUrl && (
                    <a
                      href={viewingProduct.officialProductUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-teal-700 hover:underline font-medium"
                    >
                      Official Product Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {viewingProduct.productBrochureUrl ? (
                    <a
                      href={viewingProduct.productBrochureUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-slate-600 hover:text-teal-700 truncate"
                    >
                      📄 Product Brochure
                    </a>
                  ) : (
                    <p className="text-slate-400 italic">No brochure link uploaded.</p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Validity: {viewingProduct.effectiveFrom || '2026-01-01'} to {viewingProduct.effectiveTo || '2028-12-31'}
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
