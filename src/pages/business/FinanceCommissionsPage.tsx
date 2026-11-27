import React, { useState, useMemo } from 'react';
import {
  BadgeIndianRupee,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Plus,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { CommissionRecord, CommissionStatus, FinanceRecord, FinanceRecordType } from '../../types';
import { PageHeader, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { DataTable, ColumnDef } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { formatINR, formatShortDate, exportToCSV } from '../../utils/formatters';

export const FinanceCommissionsPage: React.FC = () => {
  const {
    db,
    getClientName,
    getInsurerName,
    addCommission,
    updateCommission,
    addFinanceRecord,
    updateFinanceRecord,
    showToast,
  } = useCRM();

  const [tab, setTab] = useState<'commissions' | 'ledger'>('commissions');
  const [commInsurerFilter, setCommInsurerFilter] = useState('All');
  const [commStatusFilter, setCommStatusFilter] = useState('All');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('All');

  const [addCommOpen, setAddCommOpen] = useState(false);
  const [addLedgerOpen, setAddLedgerOpen] = useState(false);

  const [commForm, setCommForm] = useState({
    policyId: db.policies[0]?.id || '',
    businessType: 'Renewal' as CommissionRecord['businessType'],
    expectedAmount: 5000,
    receivedAmount: 0,
    status: 'Expected' as CommissionStatus,
    statementMonth: '2026-11',
    notes: '',
  });

  const [ledgerForm, setLedgerForm] = useState({
    type: 'Expense' as FinanceRecordType,
    category: 'Office & Utilities',
    description: '',
    amount: 5000,
    date: '2026-11-23',
    referenceNo: '',
    financialYear: 'FY 2026-27',
    reconciled: false,
  });

  const summary = useMemo(() => {
    const receivedComm = db.commissions.reduce((s, c) => s + c.receivedAmount, 0);
    const pendingComm = db.commissions
      .filter((c) => c.status === 'Pending' || c.status === 'Expected')
      .reduce((s, c) => s + c.expectedAmount, 0);
    const disputedComm = db.commissions
      .filter((c) => c.status === 'Disputed')
      .reduce((s, c) => s + Math.max(0, c.expectedAmount - c.receivedAmount), 0);
    const totalIncome = db.expenses.filter((e) => e.type === 'Income').reduce((s, e) => s + e.amount, 0);
    const totalExpenses = db.expenses.filter((e) => e.type === 'Expense').reduce((s, e) => s + e.amount, 0);
    const totalRefunds = db.expenses.filter((e) => e.type === 'Refund').reduce((s, e) => s + e.amount, 0);
    const totalOutstanding = db.expenses
      .filter((e) => e.type === 'Outstanding')
      .reduce((s, e) => s + e.amount, 0);
    return {
      receivedComm,
      pendingComm,
      disputedComm,
      totalIncome,
      totalExpenses,
      totalRefunds,
      totalOutstanding,
    };
  }, [db.commissions, db.expenses]);

  const filteredCommissions = useMemo(
    () =>
      db.commissions.filter(
        (c) =>
          (commInsurerFilter === 'All' || c.insurerId === commInsurerFilter) &&
          (commStatusFilter === 'All' || c.status === commStatusFilter)
      ),
    [db.commissions, commInsurerFilter, commStatusFilter]
  );

  const filteredLedger = useMemo(
    () =>
      db.expenses.filter((e) => ledgerTypeFilter === 'All' || e.type === ledgerTypeFilter),
    [db.expenses, ledgerTypeFilter]
  );

  const handleSaveComm = (e: React.FormEvent) => {
    e.preventDefault();
    const policy = db.policies.find((p) => p.id === commForm.policyId);
    if (!policy) return;
    addCommission({
      policyId: policy.id,
      policyNumber: policy.policyNumber,
      clientId: policy.clientId,
      insurerId: policy.insurerId,
      businessType: commForm.businessType,
      expectedAmount: Number(commForm.expectedAmount),
      receivedAmount: Number(commForm.receivedAmount),
      status: commForm.status,
      statementMonth: commForm.statementMonth,
      notes: commForm.notes,
    });
    setAddCommOpen(false);
  };

  const handleSaveLedger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ledgerForm.description.trim()) return;
    addFinanceRecord({
      ...ledgerForm,
      amount: Number(ledgerForm.amount),
      referenceNo: ledgerForm.referenceNo || `REF-${Date.now().toString().slice(-5)}`,
    });
    setAddLedgerOpen(false);
    setLedgerForm({ ...ledgerForm, description: '', referenceNo: '' });
  };

  const commColumns: ColumnDef<CommissionRecord>[] = [
    {
      key: 'policyNumber',
      header: 'Policy & Client',
      sortable: true,
      sortValue: (c) => c.policyNumber,
      render: (c) => (
        <div>
          <p className="font-mono font-bold text-[#0F223A]">{c.policyNumber}</p>
          <p className="text-xs text-slate-500">{getClientName(c.clientId)} · {c.businessType}</p>
        </div>
      ),
    },
    {
      key: 'insurer',
      header: 'Insurer & Cycle',
      render: (c) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{getInsurerName(c.insurerId)}</p>
          <p className="text-xs text-slate-500 font-mono">{c.statementMonth}</p>
        </div>
      ),
    },
    {
      key: 'expected',
      header: 'Expected',
      align: 'right',
      sortable: true,
      sortValue: (c) => c.expectedAmount,
      render: (c) => <span className="font-semibold tabular-nums">{formatINR(c.expectedAmount)}</span>,
    },
    {
      key: 'received',
      header: 'Received',
      align: 'right',
      sortable: true,
      sortValue: (c) => c.receivedAmount,
      render: (c) => (
        <span className="font-semibold text-emerald-700 tabular-nums">{formatINR(c.receivedAmount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.status} />,
    },
    {
      key: 'action',
      header: 'Update',
      align: 'right',
      render: (c) =>
        c.status !== 'Received' ? (
          <button
            type="button"
            onClick={() =>
              updateCommission(c.id, {
                status: 'Received',
                receivedAmount: c.expectedAmount,
                payoutDate: new Date().toISOString().slice(0, 10),
              })
            }
            className="px-2.5 py-1 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] hover:bg-[#D5EFE4] text-xs font-semibold inline-flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Mark Received
          </button>
        ) : (
          <span className="text-xs text-slate-400">Settled</span>
        ),
    },
  ];

  const ledgerColumns: ColumnDef<FinanceRecord>[] = [
    {
      key: 'date',
      header: 'Date & Ref',
      sortable: true,
      sortValue: (f) => f.date,
      render: (f) => (
        <div>
          <p className="text-xs font-semibold text-[#0F223A] tabular-nums">{formatShortDate(f.date)}</p>
          <p className="text-[11px] font-mono text-slate-500">{f.referenceNo}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type & Category',
      render: (f) => (
        <div>
          <StatusBadge
            status={f.type}
            tone={f.type === 'Income' ? 'success' : f.type === 'Expense' ? 'warning' : 'danger'}
          />
          <p className="text-xs text-slate-600 mt-1">{f.category}</p>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (f) => <p className="text-xs text-slate-700 max-w-xs">{f.description}</p>,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      sortable: true,
      sortValue: (f) => f.amount,
      render: (f) => <span className="font-bold text-[#0F223A] tabular-nums">{formatINR(f.amount)}</span>,
    },
    {
      key: 'reconciled',
      header: 'Reconciliation',
      align: 'right',
      render: (f) => (
        <button
          type="button"
          onClick={() => updateFinanceRecord(f.id, { reconciled: !f.reconciled })}
          className="cursor-pointer"
          title="Toggle bank reconciliation status"
        >
          <StatusBadge status={f.reconciled ? 'Reconciled' : 'Unreconciled'} tone={f.reconciled ? 'success' : 'warning'} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Finance & Commissions"
        subtitle="Track expected, received, pending, and disputed insurer commissions alongside agency income, expenses, and refunds."
        breadcrumbs={[{ label: 'Dashboard', to: '/admin/dashboard' }, { label: 'Finance & Commissions' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                if (tab === 'commissions') {
                  exportToCSV(
                    filteredCommissions.map((c) => ({
                      Policy: c.policyNumber,
                      Insurer: getInsurerName(c.insurerId),
                      Type: c.businessType,
                      ExpectedINR: c.expectedAmount,
                      ReceivedINR: c.receivedAmount,
                      Status: c.status,
                    })),
                    'Commissions_CA_Export.csv'
                  );
                } else {
                  exportToCSV(
                    filteredLedger.map((f) => ({
                      Date: f.date,
                      Type: f.type,
                      Category: f.category,
                      Description: f.description,
                      AmountINR: f.amount,
                      Reconciled: f.reconciled ? 'Yes' : 'No',
                    })),
                    'Finance_Ledger_CA_Export.csv'
                  );
                }
                showToast('Exported financial records CSV for Accountant / CA.');
              }}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export CA CSV
            </button>
            <button
              type="button"
              onClick={() => (tab === 'commissions' ? setAddCommOpen(true) : setAddLedgerOpen(true))}
              className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              {tab === 'commissions' ? 'Add Commission' : 'Add Entry'}
            </button>
          </>
        }
      />

      <div className="mb-5 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600">
        <strong>Tracking Scope Notice:</strong> This module is a prototype financial & commission tracking interface
        for management visibility and CA exports — not a statutory accounting or tax-filing system.
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <StatCard
          title="Received Commissions"
          value={formatINR(summary.receivedComm)}
          subtitle={`Pending / Expected: ${formatINR(summary.pendingComm)}`}
          tone="mint"
          icon={<BadgeIndianRupee className="w-6 h-6" />}
        />
        <StatCard
          title="Total Recorded Income"
          value={formatINR(summary.totalIncome)}
          subtitle="FY 2026-27 agency payouts"
          tone="sky"
          icon={<TrendingUp className="w-6 h-6" />}
        />
        <StatCard
          title="Operating Expenses"
          value={formatINR(summary.totalExpenses)}
          subtitle={`Refund adjustments: ${formatINR(summary.totalRefunds)}`}
          tone="amber"
          icon={<TrendingDown className="w-6 h-6" />}
        />
        <StatCard
          title="Disputed & Outstanding"
          value={formatINR(summary.disputedComm + summary.totalOutstanding)}
          subtitle={`Short-credits disputed: ${formatINR(summary.disputedComm)}`}
          tone="lavender"
          icon={<AlertTriangle className="w-6 h-6" />}
        />
      </div>

      {/* Tab & Filter Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('commissions')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'commissions' ? 'bg-white text-[#0F223A] shadow-xs' : 'text-slate-600'
            }`}
          >
            Commission Register ({db.commissions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'ledger' ? 'bg-white text-[#0F223A] shadow-xs' : 'text-slate-600'
            }`}
          >
            Income, Expenses & Refunds ({db.expenses.length})
          </button>
        </div>

        {tab === 'commissions' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by insurer"
              value={commInsurerFilter}
              onChange={(e) => setCommInsurerFilter(e.target.value)}
              className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
            >
              <option value="All">All Insurers</option>
              {db.insurers.map((ins) => (
                <option key={ins.id} value={ins.id}>
                  {ins.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by commission status"
              value={commStatusFilter}
              onChange={(e) => setCommStatusFilter(e.target.value)}
              className="h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:border-[#0D8A7E] outline-none"
            >
              <option value="All">All Commission Statuses</option>
              <option value="Expected">Expected</option>
              <option value="Received">Received</option>
              <option value="Pending">Pending</option>
              <option value="Disputed">Disputed</option>
            </select>
          </div>
        ) : (
          <select
            value={ledgerTypeFilter}
            onChange={(e) => setLedgerTypeFilter(e.target.value)}
            className="h-9 px-3 text-xs rounded-xl border border-slate-200 bg-white outline-none"
          >
            <option value="All">All Financial Types</option>
            <option value="Income">Income</option>
            <option value="Expense">Expense</option>
            <option value="Refund">Refund</option>
            <option value="Outstanding">Outstanding</option>
          </select>
        )}
      </div>

      {tab === 'commissions' ? (
        <DataTable data={filteredCommissions} columns={commColumns} pageSize={8} />
      ) : (
        <DataTable data={filteredLedger} columns={ledgerColumns} pageSize={8} />
      )}

      {/* Add Commission Modal */}
      <Modal isOpen={addCommOpen} onClose={() => setAddCommOpen(false)} title="Record Commission Entry">
        <form onSubmit={handleSaveComm} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Policy</label>
            <select
              value={commForm.policyId}
              onChange={(e) => setCommForm({ ...commForm, policyId: e.target.value })}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
            >
              {db.policies.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.policyNumber} — {p.policyholderName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected (₹)</label>
              <input
                type="number"
                value={commForm.expectedAmount}
                onChange={(e) => setCommForm({ ...commForm, expectedAmount: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Received (₹)</label>
              <input
                type="number"
                value={commForm.receivedAmount}
                onChange={(e) => setCommForm({ ...commForm, receivedAmount: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={commForm.status}
                onChange={(e) => setCommForm({ ...commForm, status: e.target.value as CommissionStatus })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Expected">Expected</option>
                <option value="Received">Received</option>
                <option value="Pending">Pending</option>
                <option value="Disputed">Disputed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Type</label>
              <select
                value={commForm.businessType}
                onChange={(e) =>
                  setCommForm({ ...commForm, businessType: e.target.value as CommissionRecord['businessType'] })
                }
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Renewal">Renewal</option>
                <option value="New Business">New Business</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddCommOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Save Commission
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Financial Ledger Modal */}
      <Modal isOpen={addLedgerOpen} onClose={() => setAddLedgerOpen(false)} title="Record Financial Entry">
        <form onSubmit={handleSaveLedger} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select
                value={ledgerForm.type}
                onChange={(e) => setLedgerForm({ ...ledgerForm, type: e.target.value as FinanceRecordType })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
                <option value="Refund">Refund</option>
                <option value="Outstanding">Outstanding</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                required
                value={ledgerForm.amount}
                onChange={(e) => setLedgerForm({ ...ledgerForm, amount: Number(e.target.value) })}
                className="w-full h-10 px-3 text-sm tabular-nums rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                type="text"
                value={ledgerForm.category}
                onChange={(e) => setLedgerForm({ ...ledgerForm, category: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={ledgerForm.date}
                onChange={(e) => setLedgerForm({ ...ledgerForm, date: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <input
              type="text"
              required
              value={ledgerForm.description}
              onChange={(e) => setLedgerForm({ ...ledgerForm, description: e.target.value })}
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddLedgerOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Save Entry
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
