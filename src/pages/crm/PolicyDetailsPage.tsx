import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Shield, UsersRound, History, FolderOpen, FileText, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { policyService } from '../../services/policyService';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { AccessDeniedPage } from '../shared/AccessDeniedPage';
import { formatINR, formatShortDate } from '../../utils/formatters';

export const PolicyDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    db,
    visiblePolicies,
    canAccessPolicy,
    getClientName,
    getInsurerName,
    getProductName,
    getStaffName,
    updatePolicy,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const existsInDb = id ? db.policies.some((p) => p.id === id) : false;
  if (id && existsInDb && !canAccessPolicy(id)) {
    return (
      <AccessDeniedPage reason="You do not have permission to view this policy because it belongs to an unassigned client." />
    );
  }

  const [selectedId, setSelectedId] = useState(
    id && canAccessPolicy(id) ? id : visiblePolicies[0]?.id || ''
  );
  const [endorsementInput, setEndorsementInput] = useState('');
  const [fetchedPolicy, setFetchedPolicy] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      setLoading(true);
      policyService
        .getById(id)
        .then((p) => {
          if (p) setFetchedPolicy(p);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  useEffect(() => {
    if (!selectedId && visiblePolicies.length > 0) {
      setSelectedId(visiblePolicies[0].id);
    }
  }, [selectedId, visiblePolicies]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-[#0D8A7E] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeId = id && canAccessPolicy(id) ? id : (selectedId || visiblePolicies[0]?.id || '');
  const policy = (id && fetchedPolicy) || visiblePolicies.find((p) => p.id === activeId) || visiblePolicies[0] || fetchedPolicy;

  if (!policy) {
    return (
      <EmptyState
        icon={<Shield className="w-6 h-6" />}
        title="No accessible policy found"
        description="Create or select a policy to view full coverage and renewal history."
      />
    );
  }

  const relatedDocs = (db.documents || []).filter((d) => d.policyId === policy.id);
  const relatedRenewals = (db.renewals || []).filter((r) => r.policyId === policy.id);

  const handleAddEndorsement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!endorsementInput.trim()) return;
    const stamped = `${new Date().toISOString().slice(0, 10)}: ${endorsementInput.trim()}`;
    updatePolicy(policy.id, { endorsements: [stamped, ...(policy.endorsements || [])] });
    setEndorsementInput('');
  };

  return (
    <div>
      <PageHeader
        title="Policy Details"
        subtitle="Coverage breakdown, insured family members, documents, and preserved prior policy periods."
        breadcrumbs={[
          { label: 'Dashboard', to: `${basePrefix}/dashboard` },
          { label: 'Policies', to: `${basePrefix}/policies` },
          { label: policy.policyNumber },
        ]}
        actions={
          <select
            aria-label="Select policy"
            value={policy.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              navigate(`${basePrefix}/policies/${e.target.value}`);
            }}
            className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-[#0F223A] outline-none"
          >
            {visiblePolicies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.policyNumber} — {p.policyholderName}
              </option>
            ))}
          </select>
        }
      />

      {/* Top Policy Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-extrabold font-mono text-[#0F223A]">{policy.policyNumber}</h2>
                <StatusBadge status={policy.category} tone="info" />
                <StatusBadge status={policy.status} />
              </div>
              <p className="text-sm text-slate-600 mt-1">
                {getInsurerName(policy.insurerId)} · <strong>{getProductName(policy.productId)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`${basePrefix}/clients/${policy.clientId}`)}
              className="text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              Open Client 360 →
            </button>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Policyholder</dt>
              <dd className="font-semibold text-[#0F223A] mt-0.5">{getClientName(policy.clientId)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sum Insured</dt>
              <dd className="font-bold text-[#0D8A7E] tabular-nums mt-0.5">{formatINR(policy.sumInsured)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Deductible</dt>
              <dd className="font-semibold text-[#0F223A] tabular-nums mt-0.5">
                {formatINR(policy.deductible ?? 0)}
              </dd>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                Payable before insurer coverage applies
              </p>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Assigned Advisor</dt>
              <dd className="font-medium text-slate-700 mt-0.5">{getStaffName(policy.assignedStaffId)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Start Date</dt>
              <dd className="font-medium text-[#0F223A] tabular-nums mt-0.5">{formatShortDate(policy.startDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Expiry Date</dt>
              <dd className="font-bold text-[#0F223A] tabular-nums mt-0.5">{formatShortDate(policy.expiryDate)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Base Premium + Tax</dt>
              <dd className="font-medium text-slate-700 tabular-nums mt-0.5">
                {formatINR(policy.premium)} + {formatINR(policy.gstAmount || policy.taxAmount || 0)}
              </dd>
              {(policy.discount ?? 0) > 0 && (
                <p className="text-[10px] text-emerald-600 font-medium">
                  Discount: −{formatINR(policy.discount ?? 0)}
                </p>
              )}
            </div>
            <div>
              <dt className="text-xs text-slate-500">Total Premium</dt>
              <dd className="font-bold text-[#0F223A] tabular-nums mt-0.5">{formatINR(policy.totalPremium)}</dd>
              {(policy.outstandingAmount ?? 0) > 0 ? (
                <p className="text-[10px] text-amber-600 font-medium">
                  Outstanding: {formatINR(policy.outstandingAmount ?? 0)}
                </p>
              ) : (
                <p className="text-[10px] text-emerald-600 font-medium">Fully Paid</p>
              )}
            </div>
          </dl>

          {(policy.purchaseDate || policy.issueDate || policy.previousPolicyNumber) && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 mt-4 border-t border-slate-100 text-xs">
              {policy.purchaseDate && (
                <div>
                  <span className="text-slate-400">Purchase Date:</span>{' '}
                  <span className="font-medium text-slate-700">{formatShortDate(policy.purchaseDate)}</span>
                </div>
              )}
              {policy.issueDate && (
                <div>
                  <span className="text-slate-400">Issue Date:</span>{' '}
                  <span className="font-medium text-slate-700">{formatShortDate(policy.issueDate)}</span>
                </div>
              )}
              {policy.previousPolicyNumber && (
                <div>
                  <span className="text-slate-400">Prev Policy:</span>{' '}
                  <span className="font-mono font-medium text-slate-700">{policy.previousPolicyNumber}</span>
                </div>
              )}
            </div>
          )}

          {(policy.addOns || []).length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 mb-2">Active Riders & Add-Ons</p>
              <div className="flex flex-wrap gap-1.5">
                {(policy.addOns || []).map((addon: string) => (
                  <span
                    key={addon}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-[#0D8A7E] text-xs font-medium"
                  >
                    {addon}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Covered Members Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <UsersRound className="w-4 h-4 text-[#0D8A7E]" />
            Covered Members ({(policy.coveredMembers || []).length})
          </h3>
          <div className="space-y-2.5">
            {(policy.coveredMembers || []).map((m: any, idx: number) => (
              <div
                key={`${m.memberId}-${idx}`}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] border border-slate-100"
              >
                <span className="text-sm font-semibold text-[#0F223A]">{m.memberName}</span>
                <StatusBadge status={m.role} tone={m.role === 'Policyholder' ? 'success' : 'info'} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preserved Policy Period History (Core BRD Rule) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2">
              <History className="w-4 h-4 text-[#0D8A7E]" />
              Historical Policy Periods ({(policy.periodHistory || []).length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Prior policy periods are preserved automatically whenever a renewal is completed.
            </p>
          </div>
          {(policy.periodHistory || []).length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Initial policy term active. Completing a renewal will archive the current term here.
            </p>
          ) : (
            <div className="space-y-3">
              {(policy.periodHistory || []).map((per: any) => (
                <div key={per.periodId} className="p-4 rounded-xl border border-slate-200/80 bg-[#FAFBFD]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#0F223A]">{per.policyNumber}</span>
                    <StatusBadge status={per.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 tabular-nums">
                    {formatShortDate(per.startDate)} → {formatShortDate(per.endDate)} · Premium:{' '}
                    <strong>{formatINR(per.premium + per.gstAmount)}</strong> · SI: {formatINR(per.sumInsured)}
                  </p>
                  {per.notes && <p className="text-xs text-slate-500 mt-1">{per.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Endorsements & Policy Documents */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#0D8A7E]" />
              Endorsements & Policy Notes
            </h3>
            <form onSubmit={handleAddEndorsement} className="flex gap-2 mb-4">
              <input
                type="text"
                value={endorsementInput}
                onChange={(e) => setEndorsementInput(e.target.value)}
                placeholder="Record a policy endorsement or change..."
                className="flex-1 h-9 px-3 text-xs rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Log
              </button>
            </form>
            {(policy.endorsements || []).length === 0 ? (
              <p className="text-xs text-slate-500">No endorsements recorded.</p>
            ) : (
              <ul className="space-y-2 text-xs text-slate-700">
                {(policy.endorsements || []).map((end: any, i: number) => (
                  <li key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    {end}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-3">
              <FolderOpen className="w-4 h-4 text-[#0D8A7E]" />
              Attached Documents ({relatedDocs.length}) & Renewals ({relatedRenewals.length})
            </h3>
            {relatedDocs.length === 0 ? (
              <p className="text-xs text-slate-500">No policy documents linked yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {relatedDocs.map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-[#0F223A]">{d.title}</p>
                      <p className="text-slate-500">{d.fileName}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
