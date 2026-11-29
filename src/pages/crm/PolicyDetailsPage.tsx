import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Shield,
  UsersRound,
  History,
  FolderOpen,
  FileText,
  Plus,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Receipt,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { policyService } from '../../services/policyService';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { AccessDeniedPage } from '../shared/AccessDeniedPage';
import { Modal } from '../../components/common/Modal';
import { FormattedNumberInput } from '../../components/common/FormattedNumberInput';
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
    addFinanceRecord,
    showToast,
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

  // Payment Recording State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [referenceNo, setReferenceNo] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState<boolean>(false);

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

  const activeId = id && canAccessPolicy(id) ? id : (selectedId || visiblePolicies[0]?.id || '');
  const policy = (id && fetchedPolicy) || visiblePolicies.find((p) => p.id === activeId) || visiblePolicies[0] || fetchedPolicy;

  const policyTransactions = useMemo(() => {
    if (!policy) return [];
    const list: any[] = [];

    // Subsequent installment records from db.expenses / finance records matching this policy
    const relatedFinance = (db.expenses || []).filter(
      (e) =>
        e.referenceNo?.includes(policy.policyNumber) ||
        e.description?.includes(policy.policyNumber) ||
        (e.notes && e.notes.includes(policy.id))
    );

    const sumInstallments = relatedFinance.reduce((s, e) => s + Number(e.amount || 0), 0);
    const initialPaid = Math.max(0, Number(policy.amountPaid ?? policy.totalPremium) - sumInstallments);

    if (initialPaid > 0) {
      list.push({
        id: `init-${policy.id}`,
        date: policy.issueDate || policy.purchaseDate || policy.startDate,
        referenceNo: `${policy.policyNumber}-INIT`,
        description: `Initial Premium Collection (${policy.policyholderName})`,
        method: 'Initial Payment',
        amount: initialPaid,
        status: 'Success',
      });
    }

    relatedFinance.forEach((f) => {
      const methodMatch = f.notes?.match(/via\s+([A-Za-z\s/]+)/i);
      list.push({
        id: f.id,
        date: f.date,
        referenceNo: f.referenceNo || `TXN-${f.id.slice(-6)}`,
        description: f.description,
        method: methodMatch ? methodMatch[1].trim() : 'Bank Transfer',
        amount: Number(f.amount),
        status: 'Success',
      });
    });

    return list;
  }, [policy, db.expenses]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 border-3 border-[#0D8A7E] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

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

  const openPaymentModal = () => {
    setPaymentAmount(policy?.outstandingAmount ?? 0);
    setReferenceNo(`UTR-${Date.now().toString().slice(-6)}`);
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentNotes('');
    setPaymentModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policy || paymentAmount <= 0) return;

    setIsSubmittingPayment(true);
    try {
      const currentPaid = Number(policy.amountPaid ?? policy.totalPremium);
      const newAmountPaid = currentPaid + Number(paymentAmount);
      const newOutstanding = Math.max(0, Number(policy.totalPremium) - newAmountPaid);

      const refNumber = referenceNo.trim() || `TXN-${Date.now().toString().slice(-6)}`;
      const stamp = `${paymentDate}: Collected ${formatINR(Number(paymentAmount))} via ${paymentMethod} (Ref: ${refNumber}). Remaining balance: ${formatINR(newOutstanding)}.`;

      // 1. Update policy in backend & frontend state
      await updatePolicy(policy.id, {
        amountPaid: newAmountPaid,
        endorsements: [stamp, ...(policy.endorsements || [])],
      });

      // 2. Record finance income entry
      await addFinanceRecord({
        type: 'Income',
        category: 'Policy Premium Payment',
        description: `Premium payment for policy ${policy.policyNumber} (${policy.policyholderName})`,
        amount: Number(paymentAmount),
        date: paymentDate,
        referenceNo: refNumber,
        financialYear: '2026-27',
        reconciled: true,
        notes: `Policy ID: ${policy.id} via ${paymentMethod}. ${paymentNotes.trim()}`,
      });

      // 3. Update local fetchedPolicy state if active
      setFetchedPolicy((prev: any) =>
        prev
          ? {
              ...prev,
              amountPaid: newAmountPaid,
              outstandingAmount: newOutstanding,
              endorsements: [stamp, ...(prev.endorsements || [])],
            }
          : prev
      );

      showToast(`Recorded payment of ${formatINR(Number(paymentAmount))} for ${policy.policyNumber}.`);
      setPaymentModalOpen(false);
    } catch (err: any) {
      console.error('Failed to record payment:', err);
      showToast('Failed to record payment. Please try again.', 'error');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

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
              <p className="text-[11px] text-slate-600 font-medium tabular-nums mt-0.5">
                Paid: {formatINR(policy.amountPaid ?? policy.totalPremium)}
              </p>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Payment Status</dt>
              {(policy.outstandingAmount ?? 0) > 0 ? (
                <div className="mt-0.5 space-y-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertCircle className="w-3 h-3 text-amber-600" />
                    Due: {formatINR(policy.outstandingAmount ?? 0)}
                  </span>
                  {isAdmin && (
                    <div>
                      <button
                        type="button"
                        onClick={openPaymentModal}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold shadow-xs transition-colors"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Pay Outstanding
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-0.5 space-y-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Fully Paid
                  </span>
                </div>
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

      {/* Premium Collection & Transaction Statement Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#0D8A7E]" />
              Premium Payments & Transaction Statement
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete statement of collections, installments, and payment receipts for this policy.
            </p>
          </div>
          {(policy.outstandingAmount ?? 0) > 0 && isAdmin && (
            <button
              type="button"
              onClick={openPaymentModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Record Payment
            </button>
          )}
        </div>

        {/* 3 Summary Metric Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-xs text-slate-500 font-medium">Total Premium Due</span>
            <p className="text-base font-bold text-[#0F223A] tabular-nums mt-0.5">{formatINR(policy.totalPremium)}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Base: {formatINR(policy.premium)} + GST: {formatINR(policy.gstAmount || policy.taxAmount || 0)}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
            <span className="text-xs text-emerald-800 font-medium">Total Amount Collected</span>
            <p className="text-base font-bold text-emerald-700 tabular-nums mt-0.5">
              {formatINR(policy.amountPaid ?? policy.totalPremium)}
            </p>
            <p className="text-[10px] text-emerald-600 mt-0.5">
              {Math.min(100, Math.round(((policy.amountPaid ?? policy.totalPremium) / (policy.totalPremium || 1)) * 100))}% of total premium settled
            </p>
          </div>

          <div className={`p-3.5 rounded-xl border ${
            (policy.outstandingAmount ?? 0) > 0
              ? 'bg-amber-50/70 border-amber-200/80'
              : 'bg-slate-50 border-slate-200/70'
          }`}>
            <span className={`text-xs font-medium ${
              (policy.outstandingAmount ?? 0) > 0 ? 'text-amber-800' : 'text-slate-500'
            }`}>
              Pending Outstanding Balance
            </span>
            <p className={`text-base font-bold tabular-nums mt-0.5 ${
              (policy.outstandingAmount ?? 0) > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}>
              {formatINR(policy.outstandingAmount ?? 0)}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {(policy.outstandingAmount ?? 0) > 0
                ? 'Action Required: Collect remaining balance'
                : 'All premium installments fully cleared'}
            </p>
          </div>
        </div>

        {/* Transaction History Statement Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFBFD] border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Receipt / Ref No.</th>
                <th className="py-2.5 px-3">Transaction Description</th>
                <th className="py-2.5 px-3">Payment Mode</th>
                <th className="py-2.5 px-3 text-right">Amount Paid</th>
                <th className="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {policyTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                policyTransactions.map((tx, idx) => (
                  <tr key={tx.id || idx} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#0F223A] whitespace-nowrap">
                      {tx.referenceNo}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{tx.description}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {tx.method || 'Online'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-700 tabular-nums text-right whitespace-nowrap">
                      {formatINR(tx.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                        Success
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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

      {/* Record Premium Payment Modal */}
      <Modal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title={`Record Premium Payment — ${policy.policyNumber}`}
        subtitle={`Collect pending outstanding premium for ${policy.policyholderName}`}
        size="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Total Policy Premium:</span>
              <strong className="text-slate-800">{formatINR(policy.totalPremium)}</strong>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Already Collected:</span>
              <strong>{formatINR(policy.amountPaid ?? policy.totalPremium)}</strong>
            </div>
            <div className="flex justify-between text-amber-700 font-bold border-t border-slate-200/80 pt-1.5">
              <span>Current Outstanding:</span>
              <span>{formatINR(policy.outstandingAmount ?? 0)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Amount (₹) *
            </label>
            <FormattedNumberInput
              value={paymentAmount}
              onChange={(val) => setPaymentAmount(val)}
              placeholder="0"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Enter amount to collect (installment or full pending balance of {formatINR(policy.outstandingAmount ?? 0)}).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date *</label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
              >
                <option value="UPI">UPI / QR Code</option>
                <option value="Net Banking">Net Banking</option>
                <option value="NEFT / RTGS">NEFT / RTGS</option>
                <option value="Cheque / DD">Cheque / Demand Draft</option>
                <option value="Credit / Debit Card">Credit / Debit Card</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Transaction / UTR / Cheque Reference No.
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. UTR-9821387612 or CHQ-001294"
              className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Narration</label>
            <textarea
              rows={2}
              value={paymentNotes}
              onChange={(e) => setPaymentNotes(e.target.value)}
              placeholder="e.g. Second installment paid via client's HDFC bank account..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingPayment || paymentAmount <= 0}
              className="px-5 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {isSubmittingPayment ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Recording...
                </>
              ) : (
                'Confirm & Record Payment'
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
