import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  FolderOpen,
  Plus,
  Upload,
  CheckCircle2,
  Clock,
  FileText,
  AlertCircle,
  Download,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { useAuth } from '../../context/AuthContext';
import { ClaimType, DocumentCategory, DocumentRecord } from '../../types';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { Modal } from '../../components/common/Modal';
import { FileUploadField } from '../../components/common/FileUploadField';
import { formatINR, formatShortDate } from '../../utils/formatters';

export const ClientClaimsDocumentsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    visibleClients,
    visiblePolicies,
    visibleClaims,
    visibleDocuments,
    getInsurerName,
    addClaim,
    addDocument,
    updateDocument,
    showToast,
  } = useCRM();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'claims' | 'documents'>('claims');

  // Claim modal state
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [claimPolicyId, setClaimPolicyId] = useState(visiblePolicies[0]?.id || '');
  const [claimType, setClaimType] = useState<ClaimType>('Reimbursement');
  const [provider, setProvider] = useState('');
  const [incidentDate, setIncidentDate] = useState('2026-11-20');
  const [claimedAmount, setClaimedAmount] = useState('');
  const [claimNotes, setClaimNotes] = useState('');

  // Upload document modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [fulfillingDoc, setFulfillingDoc] = useState<DocumentRecord | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<DocumentCategory>('Requested KYC');
  const [docPolicyId, setDocPolicyId] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    fileType: string;
    fileSizeKB: number;
    previewDataUrl?: string;
  } | null>(null);

  const client = visibleClients[0];
  const requestedDocs = visibleDocuments.filter((d) => d.status === 'Requested');

  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'claim') {
      setActiveTab('claims');
      setClaimModalOpen(true);
      setSearchParams({}, { replace: true });
    } else if (action === 'upload') {
      setActiveTab('documents');
      setUploadModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleOpenFulfillUpload = (doc: DocumentRecord) => {
    setFulfillingDoc(doc);
    setDocTitle(doc.title);
    setDocCategory(doc.category);
    setDocPolicyId(doc.policyId || '');
    setSelectedFile(null);
    setUploadModalOpen(true);
  };

  const handleOpenNewUpload = () => {
    setFulfillingDoc(null);
    setDocTitle('');
    setDocCategory('Claim Document');
    setDocPolicyId(visiblePolicies[0]?.id || '');
    setSelectedFile(null);
    setUploadModalOpen(true);
  };

  const handleRaiseClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    const pol = visiblePolicies.find((p) => p.id === claimPolicyId) || visiblePolicies[0];
    if (!pol) {
      showToast('No active policy found to attach this claim.', 'error');
      return;
    }

    addClaim({
      clientId: client.id,
      policyId: pol.id,
      insurerId: pol.insurerId,
      claimType,
      hospitalOrProvider: provider.trim(),
      incidentDate,
      filedDate: new Date().toISOString().slice(0, 10),
      claimedAmount: Number(claimedAmount) || 0,
      approvedAmount: 0,
      settledAmount: 0,
      status: 'New',
      assignedStaffId: pol.assignedStaffId,
      checklist: [
        { id: 'chk-1', label: 'Signed Claim Form', received: false },
        { id: 'chk-2', label: 'Hospital / Provider Bills & Receipts', received: false },
        { id: 'chk-3', label: 'Discharge Summary / Incident Report', received: false },
        { id: 'chk-4', label: 'KYC & Cancelled Cheque Copy', received: false },
      ],
      followUpNotes: claimNotes.trim() || 'Claim request submitted via Client Portal.',
    });

    setClaimModalOpen(false);
    setProvider('');
    setClaimedAmount('');
    setClaimNotes('');
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    if (!selectedFile) {
      showToast('Please select a file from your device before saving.', 'warning');
      return;
    }

    if (fulfillingDoc) {
      updateDocument(fulfillingDoc.id, {
        fileName: selectedFile.fileName,
        fileType: selectedFile.fileType,
        fileSizeKB: selectedFile.fileSizeKB,
        previewDataUrl: selectedFile.previewDataUrl,
        uploadedBy: user?.name || client.name,
        status: 'Pending Verification',
        version: fulfillingDoc.version + 1,
        notes: 'Uploaded by client to fulfill advisor document request.',
      });
    } else {
      addDocument({
        title: docTitle.trim() || selectedFile.fileName,
        fileName: selectedFile.fileName,
        fileType: selectedFile.fileType,
        fileSizeKB: selectedFile.fileSizeKB,
        category: docCategory,
        clientId: client.id,
        policyId: docPolicyId || undefined,
        uploadedBy: user?.name || client.name,
        status: 'Pending Verification',
        version: 1,
        isClientVisible: true,
        previewDataUrl: selectedFile.previewDataUrl,
        notes: 'Uploaded via Client Portal (Local browser demo storage).',
      });
    }

    setUploadModalOpen(false);
    setFulfillingDoc(null);
    setSelectedFile(null);
    setDocTitle('');
  };

  const handleDownloadDemoDoc = (doc: DocumentRecord) => {
    if (doc.previewDataUrl) {
      const a = document.createElement('a');
      a.href = doc.previewDataUrl;
      a.download = doc.fileName;
      a.click();
      return;
    }
    const blob = new Blob(
      [
        `DEMO DOCUMENT METADATA\nTitle: ${doc.title}\nFile: ${doc.fileName}\nCategory: ${doc.category}\nStatus: ${doc.status}\nUploaded By: ${doc.uploadedBy} on ${doc.uploadedAt}\nNote: Demo prototype uses local metadata storage rather than cloud object storage.`,
      ],
      { type: 'text/plain;charset=utf-8;' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.fileName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded demo metadata for "${doc.title}".`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Claims & Documents"
        subtitle="Track your active claim requests, view policy documents, and upload files requested by your advisor"
        breadcrumbs={[{ label: 'Client Portal', to: '/client/dashboard' }, { label: 'Claims & Documents' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenNewUpload}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F223A] text-sm font-medium transition-colors"
            >
              <Upload className="w-4 h-4 text-[#0D8A7E]" />
              Upload Document
            </button>
            <button
              type="button"
              onClick={() => setClaimModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Raise a Claim
            </button>
          </div>
        }
      />

      {/* Requested Documents Alert Banner */}
      {requestedDocs.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                {requestedDocs.length} Document Request{requestedDocs.length > 1 ? 's' : ''} Pending Your Upload
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {requestedDocs.map((d) => d.title).join(', ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('documents');
              handleOpenFulfillUpload(requestedDocs[0]);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Now
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 inline-flex gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('claims')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            activeTab === 'claims'
              ? 'bg-[#0D8A7E] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          My Claims ({visibleClaims.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            activeTab === 'documents'
              ? 'bg-[#0D8A7E] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          My Documents ({visibleDocuments.length})
        </button>
      </div>

      {/* Claims Tab */}
      {activeTab === 'claims' && (
        <div className="space-y-4">
          {visibleClaims.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title="No claims filed"
              description="If you need assistance with a cashless or reimbursement claim, click 'Raise a Claim' above."
            />
          ) : (
            visibleClaims.map((clm) => {
              const receivedCount = clm.checklist.filter((i) => i.received).length;
              const totalChecklist = clm.checklist.length || 1;
              return (
                <div
                  key={clm.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-[0_1px_2px_rgba(15,34,58,0.03)]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-bold text-[#0F223A]">{clm.claimNumber}</span>
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                          {clm.claimType}
                        </span>
                        <StatusBadge status={clm.status} />
                      </div>
                      <h3 className="text-base font-bold text-[#0F223A] mt-1">{clm.hospitalOrProvider}</h3>
                      <p className="text-xs text-slate-500">
                        {getInsurerName(clm.insurerId)} · Incident: {formatShortDate(clm.incidentDate)} · Filed:{' '}
                        {formatShortDate(clm.filedDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-5 shrink-0">
                      <div>
                        <p className="text-[11px] text-slate-500">Claimed</p>
                        <p className="text-sm font-bold text-[#0F223A] tabular-nums">{formatINR(clm.claimedAmount)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Approved</p>
                        <p className="text-sm font-bold text-emerald-700 tabular-nums">
                          {formatINR(clm.approvedAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Settled</p>
                        <p className="text-sm font-bold text-[#0D8A7E] tabular-nums">
                          {formatINR(clm.settledAmount)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Checklist Progress */}
                  <div className="pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-slate-600">
                        Required Document Checklist ({receivedCount}/{clm.checklist.length} received)
                      </span>
                      <span className="text-slate-500">
                        {Math.round((receivedCount / totalChecklist) * 100)}% complete
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {clm.checklist.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs border ${
                            item.received
                              ? 'bg-emerald-50/60 border-emerald-200/70 text-emerald-800'
                              : 'bg-slate-50 border-slate-200/70 text-slate-600'
                          }`}
                        >
                          {item.received ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          )}
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </div>
                    {clm.followUpNotes && (
                      <p className="text-xs text-slate-500 mt-3">
                        <strong className="text-slate-700">Advisor Update:</strong> {clm.followUpNotes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {visibleDocuments.length === 0 ? (
            <EmptyState
              icon={<FolderOpen className="w-6 h-6" />}
              title="No documents available"
              description="Your policy copies, renewal notices, and KYC files will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className={`bg-white rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                    doc.status === 'Requested' ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        doc.status === 'Requested'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-[#E8F6F4] text-[#0D8A7E]'
                      }`}
                    >
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#0F223A] truncate">{doc.title}</h3>
                        <StatusBadge status={doc.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {doc.category} · {doc.fileName} {doc.fileSizeKB > 0 ? `(${doc.fileSizeKB} KB)` : ''}
                      </p>
                      {doc.notes && <p className="text-xs text-slate-500 mt-1">{doc.notes}</p>}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {doc.status === 'Requested' ? (
                      <button
                        type="button"
                        onClick={() => handleOpenFulfillUpload(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadDemoDoc(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Raise a Claim Modal */}
      <Modal
        isOpen={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        title="Raise a Claim Request"
        subtitle="Your advisor will review details, collect supporting documents, and coordinate with the insurer"
        size="md"
      >
        <form onSubmit={handleRaiseClaim} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Select Policy</label>
            <select
              value={claimPolicyId}
              onChange={(e) => setClaimPolicyId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              {visiblePolicies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.policyNumber} — {p.category} ({getInsurerName(p.insurerId)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Claim Type</label>
              <select
                value={claimType}
                onChange={(e) => setClaimType(e.target.value as ClaimType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Cashless">Cashless</option>
                <option value="Reimbursement">Reimbursement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Incident / Admission Date</label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Hospital / Garage / Service Provider
            </label>
            <input
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="e.g. Kokilaben Dhirubhai Ambani Hospital, Mumbai"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Estimated Claim Amount (₹)</label>
            <input
              type="number"
              min={500}
              value={claimedAmount}
              onChange={(e) => setClaimedAmount(e.target.value)}
              placeholder="e.g. 65000"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Additional Details</label>
            <textarea
              rows={2}
              value={claimNotes}
              onChange={(e) => setClaimNotes(e.target.value)}
              placeholder="Briefly describe the hospitalization or incident..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setClaimModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium"
            >
              Submit Claim Request
            </button>
          </div>
        </form>
      </Modal>

      {/* Upload Document Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => {
          setUploadModalOpen(false);
          setFulfillingDoc(null);
        }}
        title={fulfillingDoc ? `Upload Requested: ${fulfillingDoc.title}` : 'Upload Document'}
        subtitle="Files are stored locally in browser demo storage (max 2 MB)"
        size="md"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          {!fulfillingDoc && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Document Title</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Hospital Discharge Summary"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
                  <select
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value as DocumentCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Claim Document">Claim Document</option>
                    <option value="Requested KYC">Requested KYC</option>
                    <option value="Aadhaar">Aadhaar</option>
                    <option value="PAN">PAN</option>
                    <option value="Policy Copy">Policy Copy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Related Policy</label>
                  <select
                    value={docPolicyId}
                    onChange={(e) => setDocPolicyId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="">General / KYC</option>
                    {visiblePolicies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.policyNumber} ({p.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <FileUploadField
            onFileSelected={setSelectedFile}
            label="Choose File to Upload"
          />

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setUploadModalOpen(false);
                setFulfillingDoc(null);
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium"
            >
              Save Upload
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
