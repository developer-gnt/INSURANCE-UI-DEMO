import React, { useMemo, useState } from 'react';
import {
  Shield,
  Calendar,
  FileText,
  Download,
  Users,
  Clock,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Policy } from '../../types';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { Modal } from '../../components/common/Modal';
import {
  formatINR,
  formatShortDate,
  getExpiryCountdownLabel,
  getCoverageProgressPercent,
} from '../../utils/formatters';

export const ClientPoliciesPage: React.FC = () => {
  const { visiblePolicies, visibleDocuments, getInsurerName, getProductName, showToast } = useCRM();
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);

  const filteredPolicies = useMemo(() => {
    if (categoryFilter === 'All') return visiblePolicies;
    return visiblePolicies.filter((p) => p.category === categoryFilter);
  }, [visiblePolicies, categoryFilter]);

  const linkedDocsForSelected = useMemo(() => {
    if (!selectedPolicy) return [];
    return visibleDocuments.filter((d) => d.policyId === selectedPolicy.id);
  }, [selectedPolicy, visibleDocuments]);

  const handleDownloadDemoSummary = (policy: Policy) => {
    const content = [
      `POLICY SCHEDULE SUMMARY (DEMO EXPORT)`,
      `Policy Number: ${policy.policyNumber}`,
      `Category: ${policy.category}`,
      `Insurer: ${getInsurerName(policy.insurerId)}`,
      `Product: ${getProductName(policy.productId)}`,
      `Policyholder: ${policy.policyholderName}`,
      `Coverage Period: ${policy.startDate} to ${policy.expiryDate}`,
      `Original Sum Insured: ${formatINR(policy.originalSumInsured ?? policy.sumInsured + (policy.deductible ?? 0))}`,
      `Deductible: ${formatINR(policy.deductible ?? 0)}`,
      `Effective Sum Insured: ${formatINR(policy.sumInsured)}`,
      `Premium: ${formatINR(Number(policy.premium || 0))}`,
      `GST: ${formatINR(Number(policy.gstAmount || 0))}`,
      `Total Premium: ${formatINR(Number(policy.totalPremium || 0))}`,
      `Covered Members: ${(policy.coveredMembers || []).map((m) => `${m.memberName} (${m.role})`).join(', ')}`,
      `Add-Ons: ${(policy.addOns || []).join(', ') || 'None'}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${policy.policyNumber}_summary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded summary for ${policy.policyNumber}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Policies"
        subtitle="Complete overview of your active insurance policies, covered members, and renewal history"
        breadcrumbs={[{ label: 'Client Portal', to: '/client/dashboard' }, { label: 'My Policies' }]}
      />

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Health', 'Life', 'Motor', 'Other'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
              categoryFilter === cat
                ? 'bg-[#0D8A7E] text-white border-[#0D8A7E] shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat === 'All' ? `All Policies (${visiblePolicies.length})` : cat}
          </button>
        ))}
      </div>

      {filteredPolicies.length === 0 ? (
        <EmptyState
          icon={<Shield className="w-6 h-6" />}
          title="No policies in this category"
          description="Switch to All Policies to view your complete insurance portfolio."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredPolicies.map((policy) => {
            const countdown = getExpiryCountdownLabel(policy.expiryDate);
            const progress = getCoverageProgressPercent(policy.startDate, policy.expiryDate);
            return (
              <div
                key={policy.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,34,58,0.03)] hover:border-[#0D8A7E]/40 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#E8F6F4] text-[#0D8A7E]">
                          {policy.category} Insurance
                        </span>
                        <span className="text-xs font-mono text-slate-500">{policy.policyNumber}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#0F223A] mt-1.5">
                        {getProductName(policy.productId)}
                      </h3>
                      <p className="text-xs text-slate-500">{getInsurerName(policy.insurerId)}</p>
                    </div>
                    <StatusBadge status={policy.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div>
                      <p className="text-[11px] text-slate-500">Sum Insured</p>
                      <p className="text-sm font-bold text-[#0F223A] tabular-nums mt-0.5">
                        {formatINR(policy.sumInsured)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Annual Premium</p>
                      <p className="text-sm font-bold text-[#0F223A] tabular-nums mt-0.5">
                        {formatINR(policy.totalPremium)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500">Expires On</p>
                      <p className="text-sm font-bold text-[#0F223A] mt-0.5">
                        {formatShortDate(policy.expiryDate)}
                      </p>
                    </div>
                  </div>

                  {/* Coverage Progress */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Term Progress ({formatShortDate(policy.startDate)} – {formatShortDate(policy.expiryDate)})
                      </span>
                      <span
                        className={`font-semibold ${
                          countdown.tone === 'danger'
                            ? 'text-red-700'
                            : countdown.tone === 'warning'
                            ? 'text-amber-700'
                            : 'text-[#0D8A7E]'
                        }`}
                      >
                        {countdown.label}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0D8A7E] transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Covered Members */}
                  <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-500">Covered:</span>
                    {(policy.coveredMembers || []).map((cm) => (
                      <span
                        key={`${policy.id}-${cm.memberId}-${cm.memberName}`}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium"
                      >
                        {cm.memberName} ({cm.role})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSelectedPolicy(policy)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EDF9F4] hover:bg-[#D7F3E6] text-[#0D8A7E] text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Details & Period History
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadDemoSummary(policy)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Summary
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Policy Details & Period History Modal */}
      <Modal
        isOpen={Boolean(selectedPolicy)}
        onClose={() => setSelectedPolicy(null)}
        title={selectedPolicy ? `${selectedPolicy.policyNumber} — Policy Details` : ''}
        subtitle={
          selectedPolicy
            ? `${getProductName(selectedPolicy.productId)} · ${getInsurerName(selectedPolicy.insurerId)}`
            : undefined
        }
        size="lg"
      >
        {selectedPolicy && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Effective Sum Insured</p>
                <p className="text-sm font-bold text-[#0D8A7E] tabular-nums">{formatINR(selectedPolicy.sumInsured)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Deductible</p>
                <p className="text-sm font-bold text-[#0F223A] tabular-nums">{formatINR(selectedPolicy.deductible ?? 0)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Premium</p>
                <p className="text-sm font-bold text-[#0F223A] tabular-nums">{formatINR(selectedPolicy.premium)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">GST</p>
                <p className="text-sm font-bold text-[#0F223A] tabular-nums">{formatINR(selectedPolicy.gstAmount)}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50">
                <p className="text-[11px] text-slate-500">Frequency</p>
                <p className="text-sm font-bold text-[#0F223A]">{selectedPolicy.paymentFrequency}</p>
              </div>
            </div>

            {(selectedPolicy.addOns || []).length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Included Add-Ons</h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedPolicy.addOns || []).map((addon) => (
                    <span
                      key={addon}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {addon}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Preserved Policy Period History */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Historical Policy Periods ({(selectedPolicy.periodHistory || []).length})
              </h4>
              {(selectedPolicy.periodHistory || []).length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
                  This is the first recorded term for this policy. Past periods are automatically archived here upon renewal.
                </p>
              ) : (
                <div className="space-y-2">
                  {(selectedPolicy.periodHistory || []).map((per) => (
                    <div key={per.periodId} className="p-3 rounded-xl border border-slate-200/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0F223A]">
                          {formatShortDate(per.startDate)} – {formatShortDate(per.endDate)}
                        </p>
                        <p className="text-slate-500 mt-0.5">{per.notes}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-[#0F223A] tabular-nums">{formatINR(per.premium + per.gstAmount)}</p>
                        <StatusBadge status={per.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Policy Documents */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Linked Documents ({linkedDocsForSelected.length})
              </h4>
              {linkedDocsForSelected.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
                  No documents uploaded directly for this policy yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {linkedDocsForSelected.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0F223A]">{doc.title}</p>
                        <p className="text-slate-500">
                          {doc.fileName} · {doc.fileSizeKB} KB · v{doc.version}
                        </p>
                      </div>
                      <StatusBadge status={doc.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
