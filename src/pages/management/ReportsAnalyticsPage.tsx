import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Users,
  Shield,
  RefreshCw,
  ClipboardList,
  BadgeIndianRupee,
  Wallet,
  UserCheck,
  Building2,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import {
  exportToCSV,
  formatINR,
  formatINRLakhs,
  formatShortDate,
} from '../../utils/formatters';

type ReportTab =
  | 'clients'
  | 'policies'
  | 'renewals'
  | 'claims'
  | 'commissions'
  | 'finance'
  | 'staff'
  | 'insurers';

type DateRangeKey = '30d' | '90d' | 'fy26' | 'all';

const CHART_COLORS = ['#0D8A7E', '#2B7DE9', '#F59E0B', '#7C3AED', '#E11D48', '#0284C7'];

const REPORT_TABS: { key: ReportTab; label: string; icon: React.ReactNode }[] = [
  { key: 'clients', label: 'Client Report', icon: <Users className="w-4 h-4" /> },
  { key: 'policies', label: 'Policy Report', icon: <Shield className="w-4 h-4" /> },
  { key: 'renewals', label: 'Renewal Report', icon: <RefreshCw className="w-4 h-4" /> },
  { key: 'claims', label: 'Claims Report', icon: <ClipboardList className="w-4 h-4" /> },
  { key: 'commissions', label: 'Commission Report', icon: <BadgeIndianRupee className="w-4 h-4" /> },
  { key: 'finance', label: 'Finance Report', icon: <Wallet className="w-4 h-4" /> },
  { key: 'staff', label: 'Staff Performance', icon: <UserCheck className="w-4 h-4" /> },
  { key: 'insurers', label: 'Insurer Performance', icon: <Building2 className="w-4 h-4" /> },
];

export const ReportsAnalyticsPage: React.FC = () => {
  const { db, getClientName, getInsurerName, getStaffName, showToast } = useCRM();
  const [activeTab, setActiveTab] = useState<ReportTab>('policies');
  const [dateRange, setDateRange] = useState<DateRangeKey>('fy26');

  // Aggregations
  const clientsByCity = useMemo(() => {
    const map = new Map<string, number>();
    db.clients.forEach((c) => {
      map.set(c.city, (map.get(c.city) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([city, count]) => ({ name: city, value: count }))
      .sort((a, b) => b.value - a.value);
  }, [db.clients]);

  const clientsByKYC = useMemo(() => {
    const counts = { Verified: 0, Pending: 0, Incomplete: 0 };
    db.clients.forEach((c) => {
      counts[c.kycStatus] = (counts[c.kycStatus] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [db.clients]);

  const policiesByCategory = useMemo(() => {
    const map = new Map<string, { category: string; count: number; premium: number }>();
    db.policies.forEach((p) => {
      const existing = map.get(p.category) || { category: p.category, count: 0, premium: 0 };
      existing.count += 1;
      existing.premium += p.totalPremium;
      map.set(p.category, existing);
    });
    return Array.from(map.values());
  }, [db.policies]);

  const renewalByStatus = useMemo(() => {
    const map = new Map<string, { status: string; count: number; premium: number }>();
    db.renewals.forEach((r) => {
      const curr = map.get(r.status) || { status: r.status, count: 0, premium: 0 };
      curr.count += 1;
      curr.premium += r.renewalPremium;
      map.set(r.status, curr);
    });
    return Array.from(map.values());
  }, [db.renewals]);

  const claimsByStatus = useMemo(() => {
    const map = new Map<string, { status: string; count: number; claimed: number; settled: number }>();
    db.claims.forEach((c) => {
      const curr = map.get(c.status) || { status: c.status, count: 0, claimed: 0, settled: 0 };
      curr.count += 1;
      curr.claimed += c.claimedAmount;
      curr.settled += c.settledAmount;
      map.set(c.status, curr);
    });
    return Array.from(map.values());
  }, [db.claims]);

  const commissionByInsurer = useMemo(() => {
    const map = new Map<string, { insurer: string; expected: number; received: number; pending: number }>();
    db.commissions.forEach((cm) => {
      const name = getInsurerName(cm.insurerId);
      const curr = map.get(name) || { insurer: name, expected: 0, received: 0, pending: 0 };
      curr.expected += cm.expectedAmount;
      curr.received += cm.receivedAmount;
      curr.pending += Math.max(0, cm.expectedAmount - cm.receivedAmount);
      map.set(name, curr);
    });
    return Array.from(map.values()).sort((a, b) => b.expected - a.expected);
  }, [db.commissions, getInsurerName]);

  const financeSummary = useMemo(() => {
    const totals = { Income: 0, Expense: 0, Refund: 0, Outstanding: 0 };
    db.expenses.forEach((e) => {
      totals[e.type] = (totals[e.type] || 0) + e.amount;
    });
    const chartData = Object.entries(totals).map(([name, amount]) => ({ name, amount }));
    const monthlyTrend = [
      { month: 'Jun', income: 185000, expense: 64000 },
      { month: 'Jul', income: 214000, expense: 71000 },
      { month: 'Aug', income: 198000, expense: 68500 },
      { month: 'Sep', income: 245000, expense: 76000 },
      { month: 'Oct', income: 262000, expense: 79000 },
      { month: 'Nov', income: Math.max(280000, totals.Income), expense: Math.max(82000, totals.Expense) },
    ];
    return { totals, chartData, monthlyTrend };
  }, [db.expenses]);

  const staffPerformance = useMemo(() => {
    return db.staff.map((s) => {
      const assignedClients = db.clients.filter((c) => c.assignedStaffId === s.id).length;
      const assignedPolicies = db.policies.filter((p) => p.assignedStaffId === s.id);
      const totalPremium = assignedPolicies.reduce((sum, p) => sum + p.totalPremium, 0);
      const completedRenewals = db.renewals.filter(
        (r) => r.assignedStaffId === s.id && r.status === 'Completed'
      ).length;
      const openTasks = db.tasks.filter(
        (t) => t.assignedStaffId === s.id && t.status !== 'Completed'
      ).length;
      return {
        id: s.id,
        name: s.name,
        department: s.department,
        status: s.status,
        clients: assignedClients,
        policies: assignedPolicies.length,
        handledDisplay: s.policiesHandledDisplay,
        target: s.targetPolicies,
        premium: totalPremium,
        completedRenewals,
        openTasks,
      };
    });
  }, [db.staff, db.clients, db.policies, db.renewals, db.tasks]);

  const insurerPerformance = useMemo(() => {
    return db.insurers.map((ins) => {
      const policies = db.policies.filter((p) => p.insurerId === ins.id);
      const totalPremium = policies.reduce((sum, p) => sum + p.totalPremium, 0);
      const claims = db.claims.filter((c) => c.insurerId === ins.id);
      const commissions = db.commissions.filter((cm) => cm.insurerId === ins.id);
      const expectedCommission = commissions.reduce((sum, c) => sum + c.expectedAmount, 0);
      return {
        id: ins.id,
        name: ins.name,
        code: ins.code,
        portalStatus: ins.portalStatus,
        policyCount: policies.length,
        totalPremium,
        claimCount: claims.length,
        expectedCommission,
      };
    });
  }, [db.insurers, db.policies, db.claims, db.commissions]);

  const totalPremium = useMemo(
    () => db.policies.reduce((sum, p) => sum + p.totalPremium, 0),
    [db.policies]
  );

  const totalCommissionExpected = useMemo(
    () => db.commissions.reduce((sum, c) => sum + c.expectedAmount, 0),
    [db.commissions]
  );

  const totalCommissionReceived = useMemo(
    () => db.commissions.reduce((sum, c) => sum + c.receivedAmount, 0),
    [db.commissions]
  );

  const handleExportActiveReport = () => {
    const suffix = `${activeTab}_${dateRange}`;
    if (activeTab === 'clients') {
      exportToCSV(
        db.clients.map((c) => ({
          ClientCode: c.clientCode,
          Name: c.name,
          City: c.city,
          KYCStatus: c.kycStatus,
          Status: c.status,
          AssignedStaff: getStaffName(c.assignedStaffId),
          ReferralSource: c.referralSource,
          CreatedAt: c.createdAt,
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'policies') {
      exportToCSV(
        db.policies.map((p) => ({
          PolicyNumber: p.policyNumber,
          Client: getClientName(p.clientId),
          Insurer: getInsurerName(p.insurerId),
          Category: p.category,
          SumInsured: p.sumInsured,
          TotalPremium: p.totalPremium,
          ExpiryDate: p.expiryDate,
          Status: p.status,
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'renewals') {
      exportToCSV(
        db.renewals.map((r) => ({
          PolicyNumber: r.policyNumber,
          Client: getClientName(r.clientId),
          Category: r.category,
          ExpiryDate: r.expiryDate,
          PreviousPremium: r.previousPremium,
          RenewalPremium: r.renewalPremium,
          Status: r.status,
          AssignedStaff: getStaffName(r.assignedStaffId),
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'claims') {
      exportToCSV(
        db.claims.map((c) => ({
          ClaimNumber: c.claimNumber,
          Client: getClientName(c.clientId),
          Insurer: getInsurerName(c.insurerId),
          Type: c.claimType,
          Provider: c.hospitalOrProvider,
          ClaimedAmount: c.claimedAmount,
          ApprovedAmount: c.approvedAmount,
          SettledAmount: c.settledAmount,
          Status: c.status,
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'commissions') {
      exportToCSV(
        db.commissions.map((cm) => ({
          PolicyNumber: cm.policyNumber,
          Client: getClientName(cm.clientId),
          Insurer: getInsurerName(cm.insurerId),
          BusinessType: cm.businessType,
          ExpectedAmount: cm.expectedAmount,
          ReceivedAmount: cm.receivedAmount,
          Status: cm.status,
          StatementMonth: cm.statementMonth,
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'finance') {
      exportToCSV(
        db.expenses.map((e) => ({
          Date: e.date,
          Type: e.type,
          Category: e.category,
          Description: e.description,
          Amount: e.amount,
          ReferenceNo: e.referenceNo,
          FinancialYear: e.financialYear,
          Reconciled: e.reconciled ? 'Yes' : 'No',
        })),
        `report_${suffix}.csv`
      );
    } else if (activeTab === 'staff') {
      exportToCSV(
        staffPerformance.map((s) => ({
          StaffName: s.name,
          Department: s.department,
          Status: s.status,
          AssignedClients: s.clients,
          AssignedPolicies: s.policies,
          TotalPremium: s.premium,
          CompletedRenewals: s.completedRenewals,
          OpenTasks: s.openTasks,
        })),
        `report_${suffix}.csv`
      );
    } else {
      exportToCSV(
        insurerPerformance.map((i) => ({
          Insurer: i.name,
          Code: i.code,
          PortalStatus: i.portalStatus,
          Policies: i.policyCount,
          TotalPremium: i.totalPremium,
          Claims: i.claimCount,
          ExpectedCommission: i.expectedCommission,
        })),
        `report_${suffix}.csv`
      );
    }
    showToast(`Exported ${activeTab} report to CSV.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Business intelligence, operational metrics, and exportable MIS reports across the practice"
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Reports & Analytics' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700">
              <Calendar className="w-4 h-4 text-[#0D8A7E]" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                className="bg-transparent text-sm font-medium text-[#0F223A] focus:outline-none cursor-pointer"
                aria-label="Report period"
              >
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="fy26">FY 2026–27</option>
                <option value="all">All Time (Demo Data)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportActiveReport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors shadow-sm"
            >
              <Download className="w-4 h-4" />
              Export Active CSV
            </button>
          </div>
        }
      />

      {/* Executive KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Portfolio Premium Volume"
          value={formatINRLakhs(totalPremium)}
          subtitle={`${db.policies.length} tracked policies`}
          tone="mint"
          icon={<BarChart3 className="w-5 h-5" />}
        />
        <StatCard
          title="Total Client Base"
          value={db.clients.length}
          subtitle={`${db.clients.filter((c) => c.kycStatus === 'Verified').length} KYC verified`}
          tone="sky"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="Commission Realized"
          value={formatINR(totalCommissionReceived)}
          subtitle={`of ${formatINR(totalCommissionExpected)} expected`}
          tone="amber"
          icon={<BadgeIndianRupee className="w-5 h-5" />}
        />
        <StatCard
          title="Active Claims Tracked"
          value={db.claims.filter((c) => !['Settled', 'Rejected'].includes(c.status)).length}
          subtitle={`${db.claims.length} total logged claims`}
          tone="lavender"
          icon={<ClipboardList className="w-5 h-5" />}
        />
      </div>

      {/* Report Category Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 flex flex-wrap gap-1.5">
        {REPORT_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#0D8A7E] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F223A]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Report Workspace */}
      {activeTab === 'clients' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Clients by City</h3>
            <p className="text-xs text-slate-500 mb-4">Geographic distribution of active & prospect clients</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clientsByCity} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [`${v} Clients`, 'Count']} />
                  <Bar dataKey="value" fill="#0D8A7E" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">KYC Readiness Breakdown</h3>
            <p className="text-xs text-slate-500 mb-4">Compliance verification status across client records</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={clientsByKYC}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {clientsByKYC.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: unknown) => [`${v} Clients`, 'Total']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F223A]">Client Acquisition & Assignment Summary</h3>
              <span className="text-xs text-slate-500 tabular-nums">{db.clients.length} total records</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Referral Source</th>
                    <th className="px-4 py-3">Assigned Staff</th>
                    <th className="px-4 py-3">KYC</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.clients.slice(0, 10).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-[#0F223A]">
                        {c.name}{' '}
                        <span className="text-xs font-mono text-slate-400 ml-1">{c.clientCode}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{c.city}</td>
                      <td className="px-4 py-3 text-slate-600">{c.referralSource}</td>
                      <td className="px-4 py-3 text-slate-600">{getStaffName(c.assignedStaffId)}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.kycStatus} /></td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'policies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Premium Volume by Insurance Category</h3>
            <p className="text-xs text-slate-500 mb-4">Total gross premium (including GST) across lines of business</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={policiesByCategory} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v || 0)), 'Total Premium']} />
                  <Bar dataKey="premium" fill="#0D8A7E" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Policy Count Mix</h3>
            <p className="text-xs text-slate-500 mb-4">Share of policies across Health, Life, Motor & Other</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={policiesByCategory}
                    dataKey="count"
                    nameKey="category"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {policiesByCategory.map((entry, idx) => (
                      <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: unknown) => [`${v} Policies`, 'Count']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F223A]">Policy Book Snapshot</h3>
              <span className="text-xs text-slate-500 tabular-nums">{db.policies.length} active/historical policies</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="px-4 py-3">Policy No.</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Insurer</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Sum Insured</th>
                    <th className="px-4 py-3 text-right">Total Premium</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.policies.slice(0, 10).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0F223A]">{p.policyNumber}</td>
                      <td className="px-4 py-3 text-slate-700">{getClientName(p.clientId)}</td>
                      <td className="px-4 py-3 text-slate-600">{getInsurerName(p.insurerId)}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">{formatINR(p.sumInsured)}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-[#0F223A]">{formatINR(p.totalPremium)}</td>
                      <td className="px-4 py-3 text-slate-600">{formatShortDate(p.expiryDate)}</td>
                      <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'renewals' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Renewal Pipeline by Status</h3>
            <p className="text-xs text-slate-500 mb-4">Count of policies across upcoming, in-progress, grace, and completed renewals</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={renewalByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [`${v} Renewals`, 'Count']} />
                  <Bar dataKey="count" fill="#2B7DE9" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Renewal Premium Value by Stage</h3>
            <p className="text-xs text-slate-500 mb-4">Expected renewal premium retention value</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={renewalByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v || 0)), 'Renewal Premium']} />
                  <Bar dataKey="premium" fill="#0D8A7E" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Claims Volume & Settlement Tracking</h3>
            <p className="text-xs text-slate-500 mb-4">
              Claimed vs settled figures tracked for client coordination (adjudication is performed solely by insurers)
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={claimsByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v || 0)), 'Amount']} />
                  <Legend />
                  <Bar dataKey="claimed" name="Claimed Amount" fill="#2B7DE9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="settled" name="Settled Amount" fill="#0D8A7E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'commissions' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Commission Expected vs Received by Insurer</h3>
            <p className="text-xs text-slate-500 mb-4">Track pending payouts and insurer statement reconciliation</p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={commissionByInsurer}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="insurer" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v || 0)), 'Commission']} />
                  <Legend />
                  <Bar dataKey="expected" name="Expected" fill="#2B7DE9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="received" name="Received" fill="#0D8A7E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Income vs Operating Expenses Trend</h3>
            <p className="text-xs text-slate-500 mb-4">
              Internal practice tracking prototype — not a substitute for statutory accounting or GST filing software
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financeSummary.monthlyTrend}>
                  <defs>
                    <linearGradient id="finIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D8A7E" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0D8A7E" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(v: unknown) => [formatINR(Number(v || 0)), 'Amount']} />
                  <Legend />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#0D8A7E" strokeWidth={2.5} fill="url(#finIncome)" />
                  <Area type="monotone" dataKey="expense" name="Expenses" stroke="#F59E0B" strokeWidth={2} fill="transparent" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5">
            <h3 className="text-base font-bold text-[#0F223A]">Ledger Breakdown</h3>
            <p className="text-xs text-slate-500 mb-4">Summary across income, expenses, refunds & outstanding entries</p>
            <div className="space-y-3 mt-4">
              {financeSummary.chartData.map((row) => (
                <div key={row.name} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-sm font-medium text-slate-700">{row.name}</span>
                  <span className="text-base font-bold text-[#0F223A] tabular-nums">{formatINR(row.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'staff' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0F223A]">Staff Workload & Portfolio Performance</h3>
            <p className="text-xs text-slate-500">Assigned clients, policies, premium volume, and task backlog per team member</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                <tr>
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Clients</th>
                  <th className="px-4 py-3 text-right">Policies</th>
                  <th className="px-4 py-3 text-right">Premium Handled</th>
                  <th className="px-4 py-3 text-right">Open Tasks</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffPerformance.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-[#0F223A]">{s.name}</td>
                    <td className="px-4 py-3 text-slate-600">{s.department}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.clients}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.policies}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-[#0F223A]">{formatINR(s.premium)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s.openTasks}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'insurers' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#0F223A]">Insurer Partner Performance</h3>
            <p className="text-xs text-slate-500">Policy volume, gross premium, claims count, and expected commission per insurer</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                <tr>
                  <th className="px-4 py-3">Insurer</th>
                  <th className="px-4 py-3">Portal Access</th>
                  <th className="px-4 py-3 text-right">Policies</th>
                  <th className="px-4 py-3 text-right">Gross Premium</th>
                  <th className="px-4 py-3 text-right">Claims</th>
                  <th className="px-4 py-3 text-right">Expected Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {insurerPerformance.map((ins) => (
                  <tr key={ins.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-[#0F223A]">
                      {ins.name} <span className="text-xs font-mono text-slate-400 ml-1">({ins.code})</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={ins.portalStatus} /></td>
                    <td className="px-4 py-3 text-right tabular-nums">{ins.policyCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium text-[#0F223A]">{formatINR(ins.totalPremium)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{ins.claimCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-700 font-medium">{formatINR(ins.expectedCommission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
