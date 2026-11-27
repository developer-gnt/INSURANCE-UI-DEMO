import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UploadCloud, Search, Eye, Download, Trash2, FileText, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { DocumentCategory, DocumentRecord, DocumentStatus } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal, ConfirmationDialog } from '../../components/common/Modal';
import { FileUploadField } from '../../components/common/FileUploadField';
import { hasPermission } from '../../config/permissions';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Aadhaar',
  'PAN',
  'Passport',
  'Policy Copy',
  'Renewal Notice',
  'Claim Document',
  'Requested KYC',
  'Financial / Bank',
  'Legal / Business',
];

export const DocumentsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    visibleClients,
    visiblePolicies,
    visibleDocuments,
    getClientName,
    addDocument,
    updateDocument,
    deleteDocument,
    showToast,
  } = useCRM();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Policy Copy');
  const [clientId, setClientId] = useState(visibleClients[0]?.id || '');
  const [policyId, setPolicyId] = useState('');
  const [status, setStatus] = useState<DocumentStatus>('Verified');
  const [isClientVisible, setIsClientVisible] = useState(true);
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    fileType: string;
    fileSizeKB: number;
    previewDataUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setUploadOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleDocuments.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !d.fileName.toLowerCase().includes(q) &&
        !getClientName(d.clientId).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleDocuments, categoryFilter, statusFilter, search, getClientName]);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addDocument({
      title: title.trim(),
      fileName: selectedFile?.fileName || `${title.trim().replace(/\s+/g, '_')}.pdf`,
      fileType: selectedFile?.fileType || 'application/pdf',
      fileSizeKB: selectedFile?.fileSizeKB || 120,
      category,
      clientId: clientId || undefined,
      policyId: policyId || undefined,
      uploadedBy: user?.name || 'Staff',
      status,
      version: 1,
      isClientVisible: category === 'Legal / Business' || category === 'Financial / Bank' ? false : isClientVisible,
      previewDataUrl: selectedFile?.previewDataUrl,
    });
    setUploadOpen(false);
    setTitle('');
    setSelectedFile(null);
  };

  const handleDownloadDemo = (doc: DocumentRecord) => {
    if (doc.previewDataUrl) {
      const a = document.createElement('a');
      a.href = doc.previewDataUrl;
      a.download = doc.fileName;
      a.click();
      return;
    }
    const content = `Insurance Advisor CRM — Demo Document Record\nTitle: ${doc.title}\nFile: ${doc.fileName}\nCategory: ${doc.category}\nClient: ${getClientName(doc.clientId)}\nStatus: ${doc.status}\nUploaded: ${doc.uploadedAt} by ${doc.uploadedBy}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.fileName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Downloaded demo metadata copy for ${doc.fileName}.`, 'info');
  };

  const allowedCategories = isAdmin
    ? DOC_CATEGORIES
    : DOC_CATEGORIES.filter((c) => c !== 'Legal / Business' && c !== 'Financial / Bank');

  const columns: ColumnDef<DocumentRecord>[] = [
    {
      key: 'title',
      header: 'Document',
      sortable: true,
      sortValue: (d) => d.title,
      render: (d) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-[#0F223A] truncate max-w-[260px]">{d.title}</p>
            <p className="text-xs text-slate-500 font-mono truncate max-w-[260px]">
              {d.fileName} · {d.fileSizeKB > 0 ? `${d.fileSizeKB} KB` : 'Pending upload'} · v{d.version}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      sortValue: (d) => d.category,
      render: (d) => <StatusBadge status={d.category} tone="neutral" />,
    },
    {
      key: 'client',
      header: 'Client',
      render: (d) => <span className="text-xs font-medium text-slate-700">{getClientName(d.clientId)}</span>,
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      sortable: true,
      sortValue: (d) => d.uploadedAt,
      render: (d) => (
        <div className="text-xs">
          <p className="text-slate-700 tabular-nums">{d.uploadedAt}</p>
          <p className="text-slate-400">by {d.uploadedBy}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (d) => d.status,
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (d) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPreviewDoc(d)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0D8A7E] hover:bg-[#EDF9F4]"
            title="Preview Document"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDownloadDemo(d)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 hover:bg-sky-50"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          {d.status !== 'Verified' && (
            <button
              type="button"
              onClick={() => updateDocument(d.id, { status: 'Verified' })}
              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
              title="Mark Verified"
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
          {hasPermission(user?.role, 'documents:delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(d)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
              title="Delete Document"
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
        title="Documents"
        subtitle="Centralized KYC, policy schedule, renewal notice, and claim document repository."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Documents' }]}
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" />
            Upload Document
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
            placeholder="Search title, filename, client..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Document Categories</option>
          {allowedCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Verified">Verified</option>
          <option value="Pending Verification">Pending Verification</option>
          <option value="Requested">Requested</option>
          <option value="Expired">Expired</option>
        </select>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      {/* Upload Modal */}
      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document"
        subtitle="Files are stored locally in browser demo storage (no external cloud upload)."
        size="md"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Rahul Sharma — Renewed Policy Copy"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                {allowedCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Verified">Verified</option>
                <option value="Pending Verification">Pending Verification</option>
                <option value="Requested">Requested from Client</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Associate Client</label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="">None / General</option>
                {visibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Associate Policy</label>
              <select
                value={policyId}
                onChange={(e) => setPolicyId(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="">None</option>
                {visiblePolicies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.policyNumber} ({p.policyholderName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <FileUploadField onFileSelected={setSelectedFile} />

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={isClientVisible}
              onChange={(e) => setIsClientVisible(e.target.checked)}
              className="rounded border-slate-300 text-[#0D8A7E]"
            />
            Visible to policyholder in Client Portal
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Save Document
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        isOpen={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Document Preview'}
        subtitle={`${previewDoc?.fileName} · ${previewDoc?.category}`}
        size="md"
      >
        {previewDoc && (
          <div className="space-y-4">
            {previewDoc.previewDataUrl ? (
              <img
                src={previewDoc.previewDataUrl}
                alt={previewDoc.title}
                className="w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-slate-50"
              />
            ) : (
              <div className="p-8 rounded-xl border border-slate-200 bg-[#F8FAFC] text-center">
                <FileText className="w-10 h-10 text-[#0D8A7E] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#0F223A]">{previewDoc.fileName}</p>
                <p className="text-xs text-slate-500 mt-1">
                  Demo metadata record ({previewDoc.fileSizeKB} KB · {previewDoc.fileType})
                </p>
              </div>
            )}
            <dl className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl">
              <div>
                <dt className="text-slate-500">Client</dt>
                <dd className="font-semibold text-[#0F223A]">{getClientName(previewDoc.clientId)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="mt-0.5"><StatusBadge status={previewDoc.status} /></dd>
              </div>
              <div>
                <dt className="text-slate-500">Uploaded By</dt>
                <dd className="font-semibold text-[#0F223A]">{previewDoc.uploadedBy}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Timestamp</dt>
                <dd className="font-mono text-slate-700">{previewDoc.uploadedAt}</dd>
              </div>
            </dl>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleDownloadDemo(previewDoc)}
                className="px-4 py-2 rounded-xl bg-[#0D8A7E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download Copy
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteDocument(deleteTarget.id)}
        title="Delete Document?"
        description={`Remove "${deleteTarget?.title}" from the document repository?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
