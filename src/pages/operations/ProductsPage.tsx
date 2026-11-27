import React, { useState, useMemo } from 'react';
import { Plus, Search, Pencil } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { InsuranceCategory, Product } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';

export const ProductsPage: React.FC = () => {
  const { db, getInsurerName, addProduct, updateProduct } = useCRM();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [insurerFilter, setInsurerFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({
    insurerId: db.insurers[0]?.id || 'ins-1',
    name: '',
    category: 'Health' as InsuranceCategory,
    subCategory: 'Family Floater',
    description: '',
    deductibleInfo: 'Zero deductible',
    coPayInfo: 'Zero co-pay',
    commissionRateNew: 15,
    commissionRateRenewal: 15,
    status: 'Active' as Product['status'],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (insurerFilter !== 'All' && p.insurerId !== insurerFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.subCategory.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.products, categoryFilter, insurerFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      insurerId: db.insurers[0]?.id || 'ins-1',
      name: '',
      category: 'Health',
      subCategory: 'Family Floater',
      description: '',
      deductibleInfo: 'Zero deductible',
      coPayInfo: 'Zero co-pay',
      commissionRateNew: 15,
      commissionRateRenewal: 15,
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      insurerId: p.insurerId,
      name: p.name,
      category: p.category,
      subCategory: p.subCategory,
      description: p.description,
      deductibleInfo: p.deductibleInfo,
      coPayInfo: p.coPayInfo,
      commissionRateNew: p.commissionRateNew,
      commissionRateRenewal: p.commissionRateRenewal,
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateProduct(editing.id, form);
    } else {
      addProduct({
        ...form,
        keyBenefits: ['Cashless support', 'Standard coverage'],
        exclusions: ['Standard waiting periods apply'],
      });
    }
    setModalOpen(false);
  };

  const columns: ColumnDef<Product>[] = [
    {
      key: 'name',
      header: 'Product Name',
      sortable: true,
      sortValue: (p) => p.name,
      render: (p) => (
        <div>
          <p className="font-semibold text-[#0F223A]">{p.name}</p>
          <p className="text-xs text-slate-500">{p.subCategory}</p>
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
      header: 'Category',
      render: (p) => <StatusBadge status={p.category} tone="info" />,
    },
    {
      key: 'commission',
      header: 'Commission (New / Ren)',
      align: 'right',
      render: (p) => (
        <span className="text-xs font-semibold text-[#0F223A] tabular-nums">
          {p.commissionRateNew}% / {p.commissionRateRenewal}%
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
      header: 'Edit',
      align: 'right',
      render: (p) => (
        <button
          type="button"
          onClick={() => openEdit(p)}
          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
        >
          <Pencil className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Insurance product catalogue with coverage parameters and commission slabs."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin/dashboard' }, { label: 'Products' }]}
        actions={
          <button
            type="button"
            onClick={openAdd}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Product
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
            placeholder="Search product or sub-category..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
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
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Product — ${editing.name}` : 'Add Insurance Product'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Insurer</label>
              <select
                value={form.insurerId}
                onChange={(e) => setForm({ ...form, insurerId: e.target.value })}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as InsuranceCategory })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Health">Health</option>
                <option value="Life">Life</option>
                <option value="Motor">Motor</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sub-Category</label>
              <input
                type="text"
                value={form.subCategory}
                onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Business Commission (%)</label>
              <input
                type="number"
                value={form.commissionRateNew}
                onChange={(e) => setForm({ ...form, commissionRateNew: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Renewal Commission (%)</label>
              <input
                type="number"
                value={form.commissionRateRenewal}
                onChange={(e) => setForm({ ...form, commissionRateRenewal: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Product Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              {editing ? 'Save Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
