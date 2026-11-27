import React, { useState, useMemo, useRef } from 'react';
import { Upload, Download, CheckCircle2, FileSpreadsheet, AlertCircle, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { ComparisonOutcome, RenewalComparisonRecord } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import {
  formatINR,
  parseRenewalCSV,
  exportToCSV,
  getTimestampNow,
} from '../../utils/formatters';

const SAMPLE_CSV_CONTENT = `PolicyNumber,ClientName,Insurer,Premium,ExpiryDate,Status
POL-20481,Rahul Sharma,HDFC ERGO General Insurance,41850,2026-11-28,Renewal Due
POL-19832,Rahul Sharma,Life Insurance Corporation (LIC),24000,2026-12-02,Renewal Due
POL-18904-NEW,Mohammed Khan,ICICI Lombard General Insurance,21500,2026-12-06,Renewal Due
POL-20112,Prakash Verma,Care Health Insurance,66900,2026-12-20,Renewal Due
POL-20112,Prakash Verma,Care Health Insurance,66900,2026-12-20,Duplicate Row
POL-19115,Rohan Kapoor,Tata AIG General Insurance,0,2026-12-18,Incomplete`;

export const RenewalComparisonPage: React.FC = () => {
  const { user } = useAuth();
  const {
    db,
    visibleComparisons,
    getStaffName,
    addRenewalComparisons,
    updateRenewalComparison,
    showToast,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('All');
  const [reviewFilter, setReviewFilter] = useState('All');
  const [parseErrors, setParseErrors] = useState<string[]>([]);

  const [reviewTarget, setReviewTarget] = useState<RenewalComparisonRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<RenewalComparisonRecord['reviewStatus']>('Reviewed & Resolved');
  const [assignedStaff, setAssignedStaff] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const processCSVText = (csvText: string, fileName: string) => {
    setParseErrors([]);
    const { rows, errors } = parseRenewalCSV(csvText);
    if (errors.length > 0 && rows.length === 0) {
      setParseErrors(errors);
      showToast('CSV validation failed. Check required columns.', 'error');
      return;
    }
    if (errors.length > 0) setParseErrors(errors);

    const seenPolicies = new Set<string>();
    const newRecords: Omit<RenewalComparisonRecord, 'id'>[] = rows.map((row) => {
      const normalizedPol = row.policyNumber.trim().toUpperCase();
      const isDuplicateInFile = seenPolicies.has(normalizedPol);
      seenPolicies.add(normalizedPol);

      const exactPol = db.policies.find(
        (p) => p.policyNumber.toUpperCase() === normalizedPol
      );
      const clientMatchPol =
        exactPol ||
        db.policies.find(
          (p) => p.policyholderName.toLowerCase() === row.clientName.trim().toLowerCase()
        );

      let outcome: ComparisonOutcome = 'Matched';
      let discrepancyDetails = 'Policy number, client, and premium match existing CRM record.';

      if (isDuplicateInFile) {
        outcome = 'Possible Duplicate';
        discrepancyDetails = `Duplicate row detected for policy ${row.policyNumber} inside ${fileName}.`;
      } else if (!row.premium || row.premium <= 0) {
        outcome = 'Incomplete Data';
        discrepancyDetails = 'Imported file row has missing or zero premium value.';
      } else if (!exactPol && clientMatchPol) {
        outcome = 'Policy Number Changed';
        discrepancyDetails = `Client matched (${clientMatchPol.policyholderName}), but insurer policy number changed from ${clientMatchPol.policyNumber} to ${row.policyNumber}.`;
      } else if (!exactPol && !clientMatchPol) {
        outcome = 'Missing Current Record';
        discrepancyDetails = 'No matching existing policy found in CRM; manual reconciliation required.';
      } else if (exactPol && Math.abs(exactPol.premium - row.premium) > 0) {
        const diff = row.premium - exactPol.premium;
        outcome = 'Premium Difference';
        discrepancyDetails = `Premium changed by ${diff > 0 ? '+' : ''}${formatINR(diff)} compared to prior term (${formatINR(exactPol.premium)} → ${formatINR(row.premium)}).`;
      }

      return {
        batchName: fileName,
        importedAt: getTimestampNow(),
        insurerName: row.insurerName,
        existingPolicyNumber: exactPol?.policyNumber || clientMatchPol?.policyNumber || 'Not Found',
        importedPolicyNumber: row.policyNumber,
        clientName: row.clientName,
        existingPremium: exactPol?.premium || clientMatchPol?.premium || 0,
        importedPremium: row.premium,
        expiryDate: row.expiryDate,
        outcome,
        discrepancyDetails,
        assignedStaffId: exactPol?.assignedStaffId || user?.staffId || 'staff-2',
        reviewStatus: outcome === 'Matched' ? 'Reviewed & Resolved' : 'Pending Review',
        resolutionNotes: outcome === 'Matched' ? 'Auto-matched cleanly on import.' : '',
      };
    });

    addRenewalComparisons(newRecords);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processCSVText(String(reader.result || ''), file.name);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Sample_Insurer_Renewal_Template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Downloaded sample renewal CSV template.');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleComparisons.filter((rc) => {
      if (outcomeFilter !== 'All' && rc.outcome !== outcomeFilter) return false;
      if (reviewFilter !== 'All' && rc.reviewStatus !== reviewFilter) return false;
      if (
        q &&
        !rc.clientName.toLowerCase().includes(q) &&
        !rc.existingPolicyNumber.toLowerCase().includes(q) &&
        !rc.importedPolicyNumber.toLowerCase().includes(q) &&
        !rc.insurerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleComparisons, outcomeFilter, reviewFilter, search]);

  const openReview = (rc: RenewalComparisonRecord) => {
    setReviewTarget(rc);
    setReviewStatus(rc.reviewStatus);
    setAssignedStaff(rc.assignedStaffId);
    setResolutionNotes(rc.resolutionNotes);
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    updateRenewalComparison(reviewTarget.id, {
      reviewStatus,
      assignedStaffId: isAdmin ? assignedStaff : reviewTarget.assignedStaffId,
      resolutionNotes,
    });
    setReviewTarget(null);
  };

  const columns: ColumnDef<RenewalComparisonRecord>[] = [
    {
      key: 'clientName',
      header: 'Client & Insurer',
      sortable: true,
      sortValue: (rc) => rc.clientName,
      render: (rc) => (
        <div>
          <p className="font-semibold text-[#0F223A]">{rc.clientName}</p>
          <p className="text-xs text-slate-500">{rc.insurerName}</p>
        </div>
      ),
    },
    {
      key: 'policyCompare',
      header: 'CRM Policy → Imported Policy',
      render: (rc) => {
        const changed = rc.existingPolicyNumber !== rc.importedPolicyNumber;
        return (
          <div className="font-mono text-xs">
            <span className="text-slate-600">{rc.existingPolicyNumber}</span>
            <span className="mx-1.5 text-slate-400">→</span>
            <span className={changed ? 'font-bold text-amber-700' : 'text-[#0F223A]'}>
              {rc.importedPolicyNumber}
            </span>
          </div>
        );
      },
    },
    {
      key: 'premiumCompare',
      header: 'Premium Comparison',
      align: 'right',
      render: (rc) => {
        const diff = rc.importedPremium - rc.existingPremium;
        return (
          <div>
            <p className="text-xs tabular-nums text-[#0F223A]">
              {formatINR(rc.existingPremium)} → <strong>{formatINR(rc.importedPremium)}</strong>
            </p>
            {rc.importedPremium > 0 && diff !== 0 && (
              <p className={`text-[11px] font-semibold tabular-nums ${diff > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                {diff > 0 ? '+' : ''}
                {formatINR(diff)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'outcome',
      header: 'Comparison Outcome',
      sortable: true,
      sortValue: (rc) => rc.outcome,
      render: (rc) => (
        <div className="max-w-xs">
          <StatusBadge status={rc.outcome} />
          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{rc.discrepancyDetails}</p>
        </div>
      ),
    },
    {
      key: 'reviewStatus',
      header: 'Review & Owner',
      render: (rc) => (
        <div>
          <StatusBadge status={rc.reviewStatus} />
          <p className="text-[11px] text-slate-500 mt-1">{getStaffName(rc.assignedStaffId)}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (rc) => (
        <button
          type="button"
          onClick={() => openReview(rc)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0D8A7E] text-xs font-semibold text-[#0F223A] inline-flex items-center gap-1"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#0D8A7E]" />
          Review
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Renewal Comparison"
        subtitle="Import insurer CSV files to compare prior-term policies against current insurer extracts and flag discrepancies."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Renewal Comparison' }]}
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Sample CSV Template
            </button>
            <button
              type="button"
              onClick={() =>
                exportToCSV(
                  filtered.map((rc) => ({
                    Batch: rc.batchName,
                    Client: rc.clientName,
                    ExistingPolicy: rc.existingPolicyNumber,
                    ImportedPolicy: rc.importedPolicyNumber,
                    ExistingPremium: rc.existingPremium,
                    ImportedPremium: rc.importedPremium,
                    Outcome: rc.outcome,
                    ReviewStatus: rc.reviewStatus,
                  })),
                  'Renewal_Discrepancy_Report.csv'
                )
              }
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Discrepancies
            </button>
          </>
        }
      />

      {/* Import & Comparison Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#0F223A]">Import Insurer Renewal Extract (CSV)</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Upload a CSV file containing <code className="font-mono text-slate-700">PolicyNumber, ClientName, Insurer, Premium, ExpiryDate</code>.
              Imported rows are compared against existing CRM policies without overwriting approved records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Upload CSV File
            </button>
            <button
              type="button"
              onClick={() => processCSVText(SAMPLE_CSV_CONTENT, 'Demo_Insurer_Batch_Nov2026.csv')}
              className="h-10 px-4 rounded-xl border border-[#0D8A7E] text-[#0D8A7E] hover:bg-[#EDF9F4] text-sm font-semibold transition-colors"
            >
              Run Sample Import Demo
            </button>
          </div>
        </div>

        {parseErrors.length > 0 && (
          <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              Validation issues detected:
            </p>
            {parseErrors.map((err, i) => (
              <p key={i}>• {err}</p>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policy, client, insurer..."
            className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none focus:border-[#0D8A7E]"
          />
        </div>
        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Comparison Outcomes</option>
          {[
            'Matched',
            'Premium Difference',
            'Policy Number Changed',
            'Missing Current Record',
            'Client Details Changed',
            'Possible Duplicate',
            'Refund / Lapsed',
            'Incomplete Data',
          ].map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <select
          value={reviewFilter}
          onChange={(e) => setReviewFilter(e.target.value)}
          className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
        >
          <option value="All">All Review Statuses</option>
          <option value="Pending Review">Pending Review</option>
          <option value="Follow-up Assigned">Follow-up Assigned</option>
          <option value="Reviewed & Resolved">Reviewed & Resolved</option>
        </select>
      </div>

      <DataTable data={filtered} columns={columns} pageSize={8} />

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review Discrepancy — ${reviewTarget?.existingPolicyNumber}`}
        subtitle={`${reviewTarget?.clientName} · Outcome: ${reviewTarget?.outcome}`}
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <strong>Discrepancy Summary:</strong> {reviewTarget?.discrepancyDetails}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Review Status</label>
              <select
                value={reviewStatus}
                onChange={(e) =>
                  setReviewStatus(e.target.value as RenewalComparisonRecord['reviewStatus'])
                }
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Pending Review">Pending Review</option>
                <option value="Follow-up Assigned">Follow-up Assigned</option>
                <option value="Reviewed & Resolved">Reviewed & Resolved</option>
              </select>
            </div>
            {isAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Follow-Up Staff</label>
                <select
                  value={assignedStaff}
                  onChange={(e) => setAssignedStaff(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
                >
                  {db.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Resolution / Follow-Up Notes</label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Document verification findings or insurer RM follow-up..."
              className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold"
            >
              Save Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
