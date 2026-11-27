import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { Client, ClientStatus, KYCStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { hasPermission } from '../../config/permissions';
import { exportToCSV } from '../../utils/formatters';

const EMPTY_CLIENT_FORM = {
  name: '',
  email: '',
  phone: '',
  whatsappNumber: '',
  dob: '1988-01-01',
  gender: 'Male' as Client['gender'],
  panNumber: '',
  aadhaarMasked: 'XXXX-XXXX-',
  address: '',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '',
  kycStatus: 'Pending' as KYCStatus,
  status: 'Active' as ClientStatus,
  assignedStaffId: 'staff-2',
  referralSource: 'Direct Inquiry',
  familyGroupId: '',
  preferredLanguage: 'English' as 'English' | 'Hindi',
  notes: '',
};

export const ClientsPage: React.FC = () => {
  const { user } = useAuth();
  const { db, visibleClients, getStaffName, addClient, updateClient, deleteClient, showToast } = useCRM();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kycFilter, setKycFilter] = useState('All');
  const [staffFilter, setStaffFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [form, setForm] = useState(EMPTY_CLIENT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEditingClient(null);
      setForm({
        ...EMPTY_CLIENT_FORM,
        assignedStaffId: user?.staffId || 'staff-2',
      });
      setModalOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, user?.staffId]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleClients.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (kycFilter !== 'All' && c.kycStatus !== kycFilter) return false;
      if (isAdmin && staffFilter !== 'All' && c.assignedStaffId !== staffFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.clientCode.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q) &&
        !c.phone.toLowerCase().includes(q) &&
        !c.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleClients, search, statusFilter, kycFilter, staffFilter, isAdmin]);

  // Duplicate check while typing in Add modal
  const potentialDuplicate = useMemo(() => {
    if (editingClient) return null;
    const phoneTrim = form.phone.trim();
    const emailTrim = form.email.trim().toLowerCase();
    if (!phoneTrim && !emailTrim) return null;
    return db.clients.find(
      (c) =>
        (emailTrim && c.email.toLowerCase() === emailTrim) ||
        (phoneTrim.length >= 8 && c.phone.replace(/\s+/g, '') === phoneTrim.replace(/\s+/g, ''))
    );
  }, [db.clients, editingClient, form.phone, form.email]);

  const openAddModal = () => {
    setEditingClient(null);
    setFormError(null);
    setForm({
      ...EMPTY_CLIENT_FORM,
      assignedStaffId: user?.staffId || 'staff-2',
      familyGroupId: `fam-${Date.now().toString(36)}`,
    });
    setModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setFormError(null);
    setForm({
      name: client.name,
      email: client.email,
      phone: client.phone,
      whatsappNumber: client.whatsappNumber,
      dob: client.dob,
      gender: client.gender,
      panNumber: client.panNumber,
      aadhaarMasked: client.aadhaarMasked,
      address: client.address,
      city: client.city,
      state: client.state,
      pincode: client.pincode,
      kycStatus: client.kycStatus,
      status: client.status,
      assignedStaffId: client.assignedStaffId,
      referralSource: client.referralSource,
      familyGroupId: client.familyGroupId,
      preferredLanguage: client.preferredLanguage,
      notes: client.notes,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.phone.trim() || !form.email.trim()) {
      setFormError('Client name, email, and phone number are required.');
      return;
    }
    if (editingClient) {
      updateClient(editingClient.id, form);
    } else {
      addClient({
        ...form,
        whatsappNumber: form.whatsappNumber.trim() || form.phone.trim(),
        familyGroupId: form.familyGroupId || `fam-${Date.now().toString(36)}`,
      });
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    exportToCSV(
      filteredClients.map((c) => ({
        Code: c.clientCode,
        Name: c.name,
        Email: c.email,
        Phone: c.phone,
        City: c.city,
        KYCStatus: c.kycStatus,
        Status: c.status,
        AssignedStaff: getStaffName(c.assignedStaffId),
        Language: c.preferredLanguage,
      })),
      'Clients_Export.csv'
    );
    showToast(`Exported ${filteredClients.length} client records to CSV.`);
  };

  const columns: ColumnDef<Client>[] = [
    {
      key: 'name',
      header: 'Client',
      sortable: true,
      sortValue: (c) => c.name,
      render: (c) => (
        <div>
          <p className="font-semibold text-[#0F223A]">{c.name}</p>
          <p className="text-xs text-slate-500 font-mono">{c.clientCode} · {c.city}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (c) => (
        <div>
          <p className="text-xs text-slate-700 tabular-nums">{c.phone}</p>
          <p className="text-xs text-slate-500 truncate max-w-[180px]">{c.email}</p>
        </div>
      ),
    },
    {
      key: 'policies',
      header: 'Policies',
      align: 'center',
      sortable: true,
      sortValue: (c) => db.policies.filter((p) => p.clientId === c.id).length,
      render: (c) => {
        const count = db.policies.filter((p) => p.clientId === c.id).length;
        return <span className="font-semibold text-[#0F223A] tabular-nums">{count}</span>;
      },
    },
    {
      key: 'kycStatus',
      header: 'KYC Status',
      sortable: true,
      sortValue: (c) => c.kycStatus,
      render: (c) => <StatusBadge status={c.kycStatus} />,
    },
    {
      key: 'assignedStaffId',
      header: 'Assigned Staff',
      sortable: true,
      sortValue: (c) => getStaffName(c.assignedStaffId),
      render: (c) => <span className="text-xs font-medium text-slate-700">{getStaffName(c.assignedStaffId)}</span>,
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
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`${basePrefix}/clients/${c.id}`)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4] transition-colors"
            title="View Client 360"
          >
            <Eye className="w-4 h-4" />
          </button>
          {hasPermission(user?.role, 'clients:edit') && (
            <button
              type="button"
              onClick={() => openEditModal(c)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors"
              title="Edit Client"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {hasPermission(user?.role, 'clients:delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(c)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Delete Client"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Clients' : 'My Clients'}
        subtitle={
          isAdmin
            ? 'Central directory of all individual and family advisory clients.'
            : 'Clients assigned to you for policy servicing, renewals, and claims.'
        }
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: isAdmin ? 'Clients' : 'My Clients' }]}
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            {hasPermission(user?.role, 'clients:create') && (
              <button
                type="button"
                onClick={openAddModal}
                className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Add Client
              </button>
            )}
          </>
        }
      />

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, code, phone, city..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Prospect">Prospect</option>
        </select>

        <select
          aria-label="Filter by KYC"
          value={kycFilter}
          onChange={(e) => setKycFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
        >
          <option value="All">All KYC States</option>
          <option value="Verified">Verified</option>
          <option value="Pending">Pending</option>
          <option value="Incomplete">Incomplete</option>
        </select>

        {isAdmin ? (
          <select
            aria-label="Filter by assigned staff"
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
          >
            <option value="All">All Assigned Staff</option>
            {db.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center text-xs text-slate-600">
            Showing {filteredClients.length} assigned client(s)
          </div>
        )}
      </div>

      <DataTable
        data={filteredClients}
        columns={columns}
        pageSize={8}
        onRowClick={(c) => navigate(`${basePrefix}/clients/${c.id}`)}
      />

      {/* Add / Edit Client Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingClient ? `Edit Client — ${editingClient.name}` : 'Add New Client'}
        subtitle="Maintain centralized personal, contact, KYC, and assignment details."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{formError}</div>
          )}
          {potentialDuplicate && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Potential duplicate detected: <strong>{potentialDuplicate.name}</strong> ({potentialDuplicate.clientCode}) already has this email or phone.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98XXX XXXXX"
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="Same as mobile if blank"
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">PAN Number</label>
              <input
                type="text"
                value={form.panNumber}
                onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                placeholder="ABCDE1234F"
                className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Client Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ClientStatus })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Prospect">Prospect</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as 'English' | 'Hindi' })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Staff</label>
                <select
                  value={form.assignedStaffId}
                  onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                >
                  {db.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.department})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Advisory Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold"
            >
              {editingClient ? 'Save Changes' : 'Create Client'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteClient(deleteTarget.id)}
        title="Delete Client Record?"
        description={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.clientCode})? This action cannot be undone unless demo data is reset.`}
        confirmLabel="Delete Client"
      />
    </div>
  );
};
