import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  AlertTriangle,
  User,
  Users,
  FileText,
  Shield,
  Check,
  ChevronRight,
  ChevronLeft,
  Plus,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import {
  Client,
  ClientStatus,
  KYCStatus,
  FamilyRelation,
  DocumentCategory,
  InsuranceCategory,
} from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { hasPermission } from '../../config/permissions';
import { exportToCSV } from '../../utils/formatters';
import { clientService } from '../../services/clientService';
import { documentService } from '../../services/documentService';
import { policyService } from '../../services/policyService';

const EMPTY_CLIENT_FORM = {
  name: '',
  email: '',
  phone: '',
  dob: '1988-01-01',
  gender: 'Male' as Client['gender'],
  panNumber: '',
  aadhaarNumber: '',
  aadhaarMasked: '',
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

interface StagedFamilyMember {
  id: string;
  name: string;
  relationship: FamilyRelation;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  medicalNotes?: string;
}

interface StagedDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  fileType: string;
  fileSizeKB: number;
  file?: File;
}

export const ClientsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    visibleClients,
    getStaffName,
    addClient,
    updateClient,
    deleteClient,
    addFamilyMember,
    addDocument,
    addPolicy,
    refreshData,
    showToast,
  } = useCRM();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kycFilter, setKycFilter] = useState('All');
  const [staffFilter, setStaffFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [step1Attempted, setStep1Attempted] = useState(false);
  const [form, setForm] = useState(EMPTY_CLIENT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Staged multi-step data
  const [stagedFamilyMembers, setStagedFamilyMembers] = useState<StagedFamilyMember[]>([]);
  const [newMember, setNewMember] = useState({
    name: '',
    relationship: 'Spouse' as FamilyRelation,
    dob: '1990-01-01',
    gender: 'Female' as 'Male' | 'Female' | 'Other',
    medicalNotes: '',
  });

  const [stagedDocuments, setStagedDocuments] = useState<StagedDocument[]>([]);
  const [newDoc, setNewDoc] = useState<{
    category: DocumentCategory;
    title: string;
    fileName: string;
    fileSizeKB: number;
    file?: File;
  }>({
    category: 'Aadhaar' as DocumentCategory,
    title: 'Aadhaar Card Copy',
    fileName: '',
    fileSizeKB: 250,
  });

  const [planForm, setPlanForm] = useState({
    enabled: false,
    category: 'Health' as InsuranceCategory,
    insurerId: '',
    productId: '',
    policyNumber: '',
    sumInsured: 500000,
    premium: 16500,
    paymentFrequency: 'Annual' as 'Annual' | 'Semi-Annual' | 'Quarterly' | 'Monthly',
  });

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const availableProducts = useMemo(() => {
    return db.products.filter(
      (p) =>
        (!planForm.insurerId || p.insurerId === planForm.insurerId) &&
        (!planForm.category || p.category === planForm.category),
    );
  }, [db.products, planForm.insurerId, planForm.category]);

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

  // Real-time validation states for personal information
  const nameValidation = useMemo(() => {
    const trimmed = form.name.trim();
    if (!trimmed) return { status: 'empty', message: 'Full Name is required.' };
    if (trimmed.length < 2) return { status: 'invalid', message: 'Full Name must be at least 2 characters.' };
    return { status: 'valid', message: 'Looks good' };
  }, [form.name]);

  const emailValidation = useMemo(() => {
    const trimmed = form.email.trim();
    if (!trimmed) return { status: 'empty', message: 'Email Address is required.' };
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(trimmed)) {
      return { status: 'invalid', message: 'Please enter a valid email address (e.g. client@example.com).' };
    }
    return { status: 'valid', message: 'Valid email address' };
  }, [form.email]);

  // Real-time validation states for mobile, aadhaar, and pan
  const phoneDigits = useMemo(() => {
    let clean = form.phone.replace(/\D/g, '');
    if (clean.length === 12 && clean.startsWith('91')) clean = clean.slice(2);
    if (clean.length === 11 && clean.startsWith('0')) clean = clean.slice(1);
    return clean;
  }, [form.phone]);

  const phoneValidation = useMemo(() => {
    if (!form.phone.trim()) return { status: 'empty', message: '' };
    if (phoneDigits.length < 10) {
      return {
        status: 'invalid',
        message: `Must be a 10-digit mobile number (currently ${phoneDigits.length}/10 digits).`,
      };
    }
    if (phoneDigits.length > 10) {
      return {
        status: 'invalid',
        message: `Exceeds 10 digits (${phoneDigits.length} digits entered).`,
      };
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      return {
        status: 'invalid',
        message: 'Must start with 6, 7, 8, or 9 (standard Indian mobile format).',
      };
    }
    return { status: 'valid', message: 'Valid 10-digit mobile number' };
  }, [form.phone, phoneDigits]);

  const aadhaarDigits = useMemo(() => {
    return form.aadhaarNumber.replace(/\D/g, '');
  }, [form.aadhaarNumber]);

  const aadhaarValidation = useMemo(() => {
    if (!aadhaarDigits) return { status: 'empty', message: '' };
    if (aadhaarDigits.length < 12) {
      return {
        status: 'invalid',
        message: `Aadhaar must be exactly 12 digits (currently ${aadhaarDigits.length}/12 digits).`,
      };
    }
    if (aadhaarDigits.length === 12) {
      return { status: 'valid', message: 'Valid 12-digit Aadhaar number' };
    }
    return { status: 'invalid', message: 'Aadhaar cannot exceed 12 digits.' };
  }, [aadhaarDigits]);

  const panClean = useMemo(() => {
    return form.panNumber.trim().toUpperCase();
  }, [form.panNumber]);

  const panValidation = useMemo(() => {
    if (!panClean) return { status: 'empty', message: '' };
    if (panClean.length < 10) {
      return {
        status: 'invalid',
        message: `PAN must be 10 characters (currently ${panClean.length}/10). Format: ABCDE1234F`,
      };
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panClean)) {
      return {
        status: 'invalid',
        message: 'Invalid PAN. Must be 5 letters, 4 numbers, 1 letter (e.g. ABCDE1234F).',
      };
    }
    return { status: 'valid', message: 'Valid PAN format' };
  }, [panClean]);

  // Duplicate check while typing in Add modal
  const potentialDuplicate = useMemo(() => {
    if (editingClient) return null;
    const emailTrim = form.email.trim().toLowerCase();
    if (!phoneDigits && !emailTrim) return null;

    const match = db.clients.find(
      (c) =>
        (emailTrim && c.email.toLowerCase() === emailTrim) ||
        (phoneDigits.length === 10 && c.phone.replace(/\D/g, '').endsWith(phoneDigits))
    );

    if (!match) return null;

    const emailMatched = Boolean(emailTrim && match.email.toLowerCase() === emailTrim);
    const phoneMatched = Boolean(
      phoneDigits.length === 10 && match.phone.replace(/\D/g, '').endsWith(phoneDigits)
    );

    let reason = 'email or phone number';
    if (emailMatched && phoneMatched) {
      reason = `both this email address (${match.email}) and mobile number (${match.phone})`;
    } else if (emailMatched) {
      reason = `this email address (${match.email})`;
    } else if (phoneMatched) {
      reason = `this mobile number (${match.phone})`;
    }

    return { client: match, reason };
  }, [db.clients, editingClient, phoneDigits, form.email]);

  const openAddModal = () => {
    setEditingClient(null);
    setFormError(null);
    setStep1Attempted(false);
    setActiveStep(1);
    setForm({
      ...EMPTY_CLIENT_FORM,
      assignedStaffId: user?.staffId || 'staff-2',
      familyGroupId: '',
    });
    setStagedFamilyMembers([]);
    setStagedDocuments([]);
    setPlanForm({
      enabled: false,
      category: 'Health',
      insurerId: db.insurers[0]?.id || '',
      productId: '',
      policyNumber: '',
      sumInsured: 500000,
      premium: 16500,
      paymentFrequency: 'Annual',
    });
    setModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setFormError(null);
    setStep1Attempted(false);
    setActiveStep(1);

    let rawPhone = (client.phone || '').replace(/\D/g, '');
    if (rawPhone.length === 12 && rawPhone.startsWith('91')) rawPhone = rawPhone.slice(2);
    if (rawPhone.length === 11 && rawPhone.startsWith('0')) rawPhone = rawPhone.slice(1);

    const rawAadhaar = (client.aadhaarNumber || client.aadhaarMasked || '').replace(/\D/g, '').slice(0, 12);
    const formattedAadhaar = rawAadhaar.replace(/(\d{4})(?=\d)/g, '$1 ');

    setForm({
      name: client.name,
      email: client.email,
      phone: rawPhone || client.phone || '',
      dob: client.dob,
      gender: client.gender,
      panNumber: client.panNumber || '',
      aadhaarNumber: formattedAadhaar || client.aadhaarMasked || '',
      aadhaarMasked: client.aadhaarMasked || '',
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

  const validateStep1 = () => {
    setStep1Attempted(true);

    if (nameValidation.status !== 'valid') {
      setFormError(nameValidation.message);
      return false;
    }
    if (emailValidation.status !== 'valid') {
      setFormError(emailValidation.message);
      return false;
    }
    if (phoneValidation.status !== 'valid') {
      setFormError(phoneValidation.message);
      return false;
    }
    if (aadhaarValidation.status === 'invalid') {
      setFormError(aadhaarValidation.message);
      return false;
    }
    if (panValidation.status === 'invalid') {
      setFormError(panValidation.message);
      return false;
    }

    setFormError(null);
    return true;
  };

  const handleNextStep = () => {
    if (activeStep === 1) {
      if (!validateStep1()) {
        return;
      }
      setFormError(null);
      setActiveStep(2);
    } else if (activeStep === 2) {
      setFormError(null);
      setActiveStep(3);
    }
  };

  const handlePrevStep = () => {
    if (activeStep > 1) {
      setActiveStep((prev) => (prev - 1) as 1 | 2 | 3);
    }
  };

  const handleAddFamilyMember = () => {
    if (!newMember.name.trim()) {
      setFormError('Family member name is required.');
      return;
    }
    setFormError(null);
    const member: StagedFamilyMember = {
      id: `fm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: newMember.name.trim(),
      relationship: newMember.relationship,
      dob: newMember.dob,
      gender: newMember.gender,
      medicalNotes: newMember.medicalNotes.trim() || undefined,
    };
    setStagedFamilyMembers((prev) => [...prev, member]);
    setNewMember({
      name: '',
      relationship: 'Spouse',
      dob: '1990-01-01',
      gender: 'Female',
      medicalNotes: '',
    });
  };

  const handleRemoveFamilyMember = (id: string) => {
    setStagedFamilyMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddDocument = () => {
    if (!newDoc.fileName) {
      setFormError('Please choose a file to attach before clicking Attach Document.');
      return;
    }
    setFormError(null);
    const doc: StagedDocument = {
      id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      title: newDoc.title.trim() || `${newDoc.category} Document`,
      category: newDoc.category,
      fileName: newDoc.fileName.trim(),
      fileType: newDoc.file?.type || 'application/pdf',
      fileSizeKB: newDoc.fileSizeKB || 350,
      file: newDoc.file,
    };
    setStagedDocuments((prev) => [...prev, doc]);
    setNewDoc({
      category: 'PAN',
      title: 'PAN Card Copy',
      fileName: '',
      fileSizeKB: 0,
      file: undefined,
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveDocument = (id: string) => {
    setStagedDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError(null);

    if (!validateStep1()) {
      setActiveStep(1);
      return;
    }

    const formattedPhone = phoneDigits.length === 10 ? `+91 ${phoneDigits}` : form.phone.trim();
    const cleanAadhaar = form.aadhaarNumber.replace(/\D/g, '').slice(0, 12);
    const fullAadhaar =
      cleanAadhaar.length === 12
        ? cleanAadhaar.replace(/(\d{4})(?=\d)/g, '$1 ')
        : form.aadhaarNumber.trim() || form.aadhaarMasked || '';
    const cleanPan = form.panNumber.trim().toUpperCase();

    if (editingClient) {
      updateClient(editingClient.id, {
        ...form,
        phone: formattedPhone,
        whatsappNumber: formattedPhone,
        panNumber: cleanPan,
        aadhaarNumber: fullAadhaar,
        aadhaarMasked: fullAadhaar,
      });
      setModalOpen(false);
      return;
    }

    setSaving(true);
    try {
      // 1. Create client in backend
      const clientPayload: any = {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        phone: formattedPhone,
        whatsappNumber: formattedPhone,
        pan: cleanPan || undefined,
        panNumber: cleanPan || undefined,
        aadhaarMasked: fullAadhaar,
        dob: form.dob || '1988-01-01',
        gender: form.gender,
        city: form.city.trim(),
        state: form.state.trim(),
        address: form.address.trim(),
        pincode: form.pincode ? String(form.pincode).trim() : '',
        kycStatus: form.kycStatus,
        status: form.status,
        preferredLanguage: form.preferredLanguage,
        referralSource: form.referralSource,
        notes: form.notes,
      };

      const savedClient = await clientService.create(clientPayload);
      if (!savedClient || !savedClient.id) {
        throw new Error('Failed to create client record on backend.');
      }

      // 2. Add staged family members with REAL savedClient.id
      for (const fm of stagedFamilyMembers) {
        try {
          await clientService.addFamilyMember({
            primaryClientId: savedClient.id,
            familyGroupId: savedClient.familyGroupId,
            name: fm.name.trim(),
            relationship: fm.relationship,
            dob: fm.dob || '1990-01-01',
            gender: fm.gender,
            kycStatus: 'Pending',
            isPrimaryClient: false,
            medicalNotes: fm.medicalNotes || '',
          });
        } catch (fmErr: any) {
          console.warn('Failed saving family member:', fm.name, fmErr?.response?.data || fmErr?.message);
        }
      }

      // 3. Upload staged documents with REAL savedClient.id
      for (const doc of stagedDocuments) {
        try {
          const fileToUpload = doc.file || new File(
            [new Blob([`${doc.title} sample content`], { type: doc.fileType || 'application/pdf' })],
            doc.fileName || `${doc.title.replace(/\s+/g, '_')}.pdf`,
            { type: doc.fileType || 'application/pdf' }
          );
          await documentService.upload(fileToUpload, {
            title: doc.title,
            category: doc.category as any,
            clientId: savedClient.id,
            isClientVisible: true,
          });
        } catch (docErr: any) {
          console.warn('Failed uploading document:', doc.title, docErr?.response?.data || docErr?.message);
        }
      }

      // 4. Add initial insurance plan if enabled
      if (planForm.enabled && planForm.insurerId && planForm.productId) {
        try {
          const prem = Number(planForm.premium) || 15000;
          const gst = Math.round(prem * 0.18);
          await policyService.create({
            policyNumber: planForm.policyNumber.trim() || `POL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            clientId: savedClient.id,
            insurerId: planForm.insurerId,
            productId: planForm.productId,
            category: planForm.category,
            policyholderName: form.name.trim(),
            coveredMembers: [
              { memberId: savedClient.id, memberName: form.name.trim(), role: 'Policyholder' },
            ],
            startDate: new Date().toISOString().slice(0, 10),
            expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            premium: prem,
            gstAmount: gst,
            totalPremium: prem + gst,
            sumInsured: Number(planForm.sumInsured) || 500000,
            paymentFrequency: planForm.paymentFrequency || 'Annual',
            status: 'Active',
          });
        } catch (polErr: any) {
          console.warn('Failed creating initial policy:', polErr?.response?.data || polErr?.message);
        }
      }

      await refreshData();
      setModalOpen(false);
      showToast(`Client ${form.name} registered with full onboarding profile!`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to complete client onboarding.';
      const formatted = Array.isArray(msg) ? msg.join(', ') : msg;
      setFormError(formatted);
      showToast(formatted, 'error');
    } finally {
      setSaving(false);
    }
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
    ...(db.staff.length > 0
      ? [
          {
            key: 'assignedStaffId',
            header: 'Assigned Staff',
            sortable: true,
            sortValue: (c: Client) => getStaffName(c.assignedStaffId),
            render: (c: Client) => (
              <span className="text-xs font-medium text-slate-700">{getStaffName(c.assignedStaffId)}</span>
            ),
          },
        ]
      : []),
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

        {isAdmin && db.staff.length > 0 ? (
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
        ) : !isAdmin ? (
          <div className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center text-xs text-slate-600">
            Showing {filteredClients.length} assigned client(s)
          </div>
        ) : null}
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
        subtitle={
          editingClient
            ? 'Update personal, contact, and assignment details for this client.'
            : '3-Step Onboarding: Personal Details, Family Members, and Documents.'
        }
        size="xl"
      >
        {/* Multi-step Header Stepper (Only on Add New Client) */}
        {!editingClient && (
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5 overflow-x-auto gap-2">
            {[
              { num: 1 as const, label: 'Personal Information', icon: User },
              { num: 2 as const, label: 'Family Information', icon: Users, badge: stagedFamilyMembers.length },
              { num: 3 as const, label: 'Documents', icon: FileText, badge: stagedDocuments.length },
            ].map((s) => {
              const Icon = s.icon;
              const isCurrent = activeStep === s.num;
              const isPassed = activeStep > s.num;

              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => {
                    if (s.num < activeStep || validateStep1()) {
                      setActiveStep(s.num);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isCurrent
                      ? 'bg-[#EDF9F4] text-[#0D8A7E] ring-1 ring-[#0D8A7E]/30'
                      : isPassed
                      ? 'text-emerald-700 bg-emerald-50/60 hover:bg-emerald-50'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      isPassed
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-[#0D8A7E] text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isPassed ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                  {s.badge !== undefined && s.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#0D8A7E] text-white">
                      {s.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {formError && (
          <div className="p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {formError}
          </div>
        )}

        {potentialDuplicate && (
          <div className="flex items-start gap-2 p-3 mb-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Potential duplicate: <strong>{potentialDuplicate.client.name}</strong> ({potentialDuplicate.client.clientCode}) already
              uses {potentialDuplicate.reason}.
            </span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          {/* STEP 1: PERSONAL INFORMATION */}
          {(editingClient || activeStep === 1) && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Rajesh Kumar"
                      className={`w-full h-10 px-3 pr-8 text-sm rounded-xl border outline-none transition-colors ${
                        (step1Attempted && nameValidation.status !== 'valid') || (form.name && nameValidation.status === 'invalid')
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : nameValidation.status === 'valid'
                          ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-[#0D8A7E]'
                      }`}
                    />
                    {nameValidation.status === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                    {((step1Attempted && nameValidation.status !== 'valid') || (form.name && nameValidation.status === 'invalid')) && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  {((step1Attempted && nameValidation.status !== 'valid') || (form.name && nameValidation.status === 'invalid')) && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{nameValidation.message}</span>
                    </p>
                  )}
                  {nameValidation.status === 'valid' && (
                    <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{nameValidation.message}</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      onBlur={(e) => setForm({ ...form, email: e.target.value.trim() })}
                      placeholder="e.g. rajesh.kumar@example.com"
                      className={`w-full h-10 px-3 pr-8 text-sm rounded-xl border outline-none transition-colors ${
                        (step1Attempted && emailValidation.status !== 'valid') || (form.email && emailValidation.status === 'invalid')
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : emailValidation.status === 'valid'
                          ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-[#0D8A7E]'
                      }`}
                    />
                    {emailValidation.status === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                    {((step1Attempted && emailValidation.status !== 'valid') || (form.email && emailValidation.status === 'invalid')) && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  {((step1Attempted && emailValidation.status !== 'valid') || (form.email && emailValidation.status === 'invalid')) && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{emailValidation.message}</span>
                    </p>
                  )}
                  {emailValidation.status === 'valid' && (
                    <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{emailValidation.message}</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Phone *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 select-none">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => {
                        let digits = e.target.value.replace(/\D/g, '');
                        if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
                        if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
                        setForm({ ...form, phone: digits.slice(0, 10) });
                      }}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`w-full h-10 pl-11 pr-8 text-sm font-mono tracking-wider rounded-xl border outline-none transition-colors ${
                        (step1Attempted && phoneValidation.status !== 'valid') || phoneValidation.status === 'invalid'
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : phoneValidation.status === 'valid'
                          ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-[#0D8A7E]'
                      }`}
                    />
                    {phoneValidation.status === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                    {((step1Attempted && phoneValidation.status !== 'valid') || phoneValidation.status === 'invalid') && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  {((step1Attempted && phoneValidation.status !== 'valid') || phoneValidation.status === 'invalid') && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{phoneValidation.message || 'Mobile Phone number is required.'}</span>
                    </p>
                  )}
                  {phoneValidation.status === 'valid' && (
                    <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{phoneValidation.message}</span>
                    </p>
                  )}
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as Client['gender'] })}
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">Aadhaar Card Number</label>
                    <span className="text-[10px] text-slate-400">12 digits</span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.aadhaarNumber}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                        setForm({ ...form, aadhaarNumber: formatted });
                      }}
                      placeholder="1234 5678 9012"
                      maxLength={14}
                      className={`w-full h-10 px-3 pr-8 text-sm font-mono tracking-wider rounded-xl border outline-none transition-colors ${
                        aadhaarValidation.status === 'invalid'
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : aadhaarValidation.status === 'valid'
                          ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-[#0D8A7E]'
                      }`}
                    />
                    {aadhaarValidation.status === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                    {aadhaarValidation.status === 'invalid' && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  {aadhaarValidation.status === 'invalid' && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{aadhaarValidation.message}</span>
                    </p>
                  )}
                  {aadhaarValidation.status === 'valid' && (
                    <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{aadhaarValidation.message}</span>
                    </p>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">PAN Number</label>
                    <span className="text-[10px] text-slate-400">10 characters</span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      value={form.panNumber}
                      onChange={(e) => {
                        const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                        setForm({ ...form, panNumber: clean });
                      }}
                      placeholder="ABCDE1234F"
                      maxLength={10}
                      className={`w-full h-10 px-3 pr-8 text-sm font-mono tracking-wider rounded-xl border outline-none transition-colors ${
                        panValidation.status === 'invalid'
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                          : panValidation.status === 'valid'
                          ? 'border-emerald-400 bg-emerald-50/20 focus:border-emerald-500'
                          : 'border-slate-200 focus:border-[#0D8A7E]'
                      }`}
                    />
                    {panValidation.status === 'valid' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                    {panValidation.status === 'invalid' && (
                      <AlertCircle className="w-4 h-4 text-red-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  {panValidation.status === 'invalid' && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{panValidation.message}</span>
                    </p>
                  )}
                  {panValidation.status === 'valid' && (
                    <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                      <span>{panValidation.message}</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Mumbai"
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="Maharashtra"
                    className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    placeholder="400001"
                    maxLength={6}
                    className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Apartment, building, and street name"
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
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Advisory Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Important client background, referral notes, or portfolio preferences..."
                    className="w-full p-3 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: FAMILY INFORMATION */}
          {!editingClient && activeStep === 2 && (
            <div className="space-y-5">
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#0F223A]">Household & Family Dependents</h4>
                  <p className="text-xs text-slate-500">
                    Add family members to associate with this client's household group for multi-member floaters.
                  </p>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-[#0D8A7E]">
                  {stagedFamilyMembers.length} member(s) added
                </span>
              </div>

              {/* Add Member Subform */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-xs">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Add a Family Member
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Member Name *</label>
                    <input
                      type="text"
                      value={newMember.name}
                      onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                      placeholder="e.g. Pooja Sharma"
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Relationship</label>
                    <select
                      value={newMember.relationship}
                      onChange={(e) => setNewMember({ ...newMember, relationship: e.target.value as FamilyRelation })}
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                    >
                      <option value="Spouse">Spouse</option>
                      <option value="Son">Son</option>
                      <option value="Daughter">Daughter</option>
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Brother">Brother</option>
                      <option value="Sister">Sister</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={newMember.dob}
                      onChange={(e) => setNewMember({ ...newMember, dob: e.target.value })}
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gender</label>
                    <select
                      value={newMember.gender}
                      onChange={(e) => setNewMember({ ...newMember, gender: e.target.value as any })}
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <input
                    type="text"
                    value={newMember.medicalNotes}
                    onChange={(e) => setNewMember({ ...newMember, medicalNotes: e.target.value })}
                    placeholder="Medical history / pre-existing notes (optional)"
                    className="flex-1 max-w-md h-9 px-3 text-xs rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none mr-2"
                  />
                  <button
                    type="button"
                    onClick={handleAddFamilyMember}
                    className="h-9 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Member
                  </button>
                </div>
              </div>

              {/* List of Added Members */}
              {stagedFamilyMembers.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-600 font-medium">No family members added yet.</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    You can add family members now or manage them anytime later from the client profile.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stagedFamilyMembers.map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-50 text-[#0D8A7E] flex items-center justify-center text-xs font-bold">
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{m.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                              {m.relationship}
                            </span>
                            <span className="text-[11px] text-slate-400">DOB: {m.dob}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFamilyMember(m.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                        title="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: DOCUMENT */}
          {!editingClient && activeStep === 3 && (
            <div className="space-y-5">
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-[#0F223A]">KYC & Identification Documents</h4>
                  <p className="text-xs text-slate-500">
                    Attach initial identity, address proof, or existing policy copies to the secure document vault.
                  </p>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-[#0D8A7E]">
                  {stagedDocuments.length} document(s) staged
                </span>
              </div>

              {/* Add Document Subform */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 shadow-xs">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Stage a Document
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Type *</label>
                    <select
                      value={newDoc.category}
                      onChange={(e) => {
                        const cat = e.target.value as DocumentCategory;
                        setNewDoc({
                          ...newDoc,
                          category: cat,
                          title: `${cat} Document`,
                        });
                      }}
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
                    >
                      <option value="Aadhaar">Aadhaar Card</option>
                      <option value="PAN">PAN Card</option>
                      <option value="Passport">Passport</option>
                      <option value="Policy Copy">Existing Policy Copy</option>
                      <option value="Financial / Bank">Financial / Bank Proof</option>
                      <option value="Requested KYC">Requested KYC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Title *</label>
                    <input
                      type="text"
                      value={newDoc.title}
                      onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                      placeholder="e.g. Aadhaar Card Front & Back"
                      className="w-full h-9 px-3 text-xs rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Select File (PDF / Image)</label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setNewDoc({
                            ...newDoc,
                            fileName: file.name,
                            fileSizeKB: Math.round(file.size / 1024),
                            file,
                          });
                        }
                      }}
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="h-9 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Attach Document
                  </button>
                </div>
              </div>

              {/* Staged Docs List */}
              {stagedDocuments.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs text-slate-600 font-medium">No documents attached yet.</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Documents are optional right now and can be uploaded anytime into the KYC Document Vault.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {stagedDocuments.map((d) => (
                    <div
                      key={d.id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{d.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                              {d.category}
                            </span>
                            <span className="text-[11px] text-slate-400">{d.fileName} ({d.fileSizeKB} KB)</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDocument(d.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                        title="Remove document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <div>
              {!editingClient && activeStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>

              {!editingClient && activeStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  Next Step
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  {editingClient
                    ? 'Save Changes'
                    : saving
                      ? 'Saving Client & Documents...'
                      : 'Complete Client Registration'}
                </button>
              )}
            </div>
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
