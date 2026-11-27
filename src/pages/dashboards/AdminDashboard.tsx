import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Shield,
  CalendarClock,
  UserCheck,
  Coins,
  FileWarning,
  AlertTriangle,
  Download,
  Calendar,
  ArrowRight,
  UserPlus,
  ShieldPlus,
  UploadCloud,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useCRM } from '../../context/CRMContext';
import { StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import {
  formatINRLakhs,
  formatDayMonth,
  getExpiryCountdownLabel,
  exportToCSV,
} from '../../utils/formatters';

const CATEGORY_COLORS: Record<string, string> = {
  Health: '#0D9488',
  Life: '#2B8AF6',
  Motor: '#F59E0B',
  Other: '#8B5CF6',
};

export const AdminDashboard: React.FC = () => {
  const { db, getClientName, getStaffName, showToast } = useCRM();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState<'30d' | '90d' | '12m'>('30d');
  const [trendMode, setTrendMode] = useState<'Monthly' | 'Quarterly' | 'Yearly'>('Monthly');

  // Dynamic metrics calculated from live CRM data
  const totalClients = db.clients.length;
  const totalPolicies = db.policies.length;
  const upcomingRenewals = useMemo(
    () => db.renewals.filter((r) => r.status === 'Upcoming' || r.status === 'In Progress'),
    [db.renewals]
  );
  const graceRenewalsCount = useMemo(
    () => db.renewals.filter((r) => r.status === 'Grace').length,
    [db.renewals]
  );
  const activeStaffCount = useMemo(
    () => db.staff.filter((s) => s.status === 'Active').length,
    [db.staff]
  );
  const totalPremiumVolume = useMemo(
    () => db.policies.reduce((sum, p) => sum + p.totalPremium, 0),
    [db.policies]
  );
  const pendingClaimsCount = useMemo(
    () => db.claims.filter((c) => !['Settled', 'Rejected'].includes(c.status)).length,
    [db.claims]
  );

  // Premium trend data reflecting live total premium volume
  const premiumTrendData = useMemo(() => {
    const scaleFactor = Math.max(0.8, totalPremiumVolume / 700000);
    if (trendMode === 'Monthly') {
      return [
        { label: 'Jun', value: Math.round(25.2 * scaleFactor * 10) / 10 },
        { label: 'Jul', value: Math.round(30.6 * scaleFactor * 10) / 10 },
        { label: 'Aug', value: Math.round(28.1 * scaleFactor * 10) / 10 },
        { label: 'Sep', value: Math.round(37.4 * scaleFactor * 10) / 10 },
        { label: 'Oct', value: Math.round(36.2 * scaleFactor * 10) / 10 },
        { label: 'Nov', value: Math.round(42.8 * scaleFactor * 10) / 10 },
      ];
    }
    if (trendMode === 'Quarterly') {
      return [
        { label: 'Q1 FY26', value: Math.round(78 * scaleFactor) },
        { label: 'Q2 FY26', value: Math.round(92 * scaleFactor) },
        { label: 'Q3 FY26', value: Math.round(108 * scaleFactor) },
        { label: 'Q4 FY26', value: Math.round(119 * scaleFactor) },
      ];
    }
    return [
      { label: '2023', value: Math.round(240 * scaleFactor) },
      { label: '2024', value: Math.round(310 * scaleFactor) },
      { label: '2025', value: Math.round(385 * scaleFactor) },
      { label: '2026', value: Math.round(442 * scaleFactor) },
    ];
  }, [trendMode, totalPremiumVolume]);

  // Policy Distribution Donut Data
  const policyDistribution = useMemo(() => {
    const counts: Record<string, number> = { Health: 0, Life: 0, Motor: 0, Other: 0 };
    db.policies.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    const total = db.policies.length || 1;
    return (['Health', 'Life', 'Motor', 'Other'] as const).map((cat) => ({
      name: `${cat} Insurance`,
      key: cat,
      value: counts[cat],
      percent: Math.round((counts[cat] / total) * 100),
      color: CATEGORY_COLORS[cat],
    }));
  }, [db.policies]);

  const handleExportSummary = () => {
    exportToCSV(
      db.policies.map((p) => ({
        PolicyNumber: p.policyNumber,
        Client: getClientName(p.clientId),
        Category: p.category,
        TotalPremiumINR: p.totalPremium,
        ExpiryDate: p.expiryDate,
        Status: p.status,
        AssignedStaff: getStaffName(p.assignedStaffId),
      })),
      `Admin_Dashboard_Summary_${dateRange}.csv`
    );
    showToast('Exported business summary CSV report.');
  };

  return (
    <div className="space-y-5">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0F223A] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Business overview and performance</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Dashboard date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '30d' | '90d' | '12m')}
              className="h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:border-[#0D8A7E] outline-none cursor-pointer"
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="12m">Last 12 Months</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleExportSummary}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Row 1: 4 Soft Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Clients"
          value={totalClients}
          trend="+8.2% vs last month"
          tone="mint"
          icon={<Users className="w-6 h-6" />}
          onClick={() => navigate('/admin/clients')}
        />
        <StatCard
          title="Total Policies"
          value={totalPolicies}
          subtitle="Across all clients"
          tone="sky"
          icon={<Shield className="w-6 h-6" />}
          onClick={() => navigate('/admin/policies')}
        />
        <StatCard
          title="Upcoming Renewals"
          value={upcomingRenewals.length}
          subtitle="Next 30 days"
          tone="amber"
          icon={<CalendarClock className="w-6 h-6" />}
          onClick={() => navigate('/admin/renewals')}
        />
        <StatCard
          title="Active Staff"
          value={activeStaffCount}
          subtitle="Currently active"
          tone="lavender"
          icon={<UserCheck className="w-6 h-6" />}
        />
      </div>

      {/* Row 2: Secondary 3-Column Horizontal Metric Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,34,58,0.03)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <button
          type="button"
          onClick={() => navigate('/admin/finance')}
          className="p-4 flex items-center gap-3.5 text-left hover:bg-slate-50/70 transition-colors rounded-t-2xl sm:rounded-l-2xl sm:rounded-tr-none"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Premium Volume</p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-lg font-bold text-[#0F223A] tabular-nums">
                {formatINRLakhs(totalPremiumVolume)}
              </span>
              <span className="text-xs font-semibold text-emerald-600">+12.4%</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/admin/claims')}
          className="p-4 flex items-center gap-3.5 text-left hover:bg-slate-50/70 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <FileWarning className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Pending Claims</p>
            <p className="text-lg font-bold text-[#0F223A] tabular-nums mt-0.5">{pendingClaimsCount}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/admin/renewals')}
          className="p-4 flex items-center gap-3.5 text-left hover:bg-slate-50/70 transition-colors rounded-b-2xl sm:rounded-r-2xl sm:rounded-bl-none"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Grace Renewals</p>
            <p className="text-lg font-bold text-[#0F223A] tabular-nums mt-0.5">{graceRenewalsCount}</p>
          </div>
        </button>
      </div>

      {/* Row 3: Quick Actions + Premium Overview + Policy Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Actions 2x2 */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#0F223A]">Quick Actions</h2>
            <p className="text-xs text-slate-500">Common advisory workflows</p>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1">
            <button
              type="button"
              onClick={() => navigate('/admin/clients?action=new')}
              className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 transition-all text-center cursor-pointer"
            >
              <UserPlus className="w-5 h-5 text-[#0D8A7E]" />
              <span className="text-xs font-semibold text-[#0F223A]">Add Client</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/policies?action=new')}
              className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 transition-all text-center cursor-pointer"
            >
              <ShieldPlus className="w-5 h-5 text-[#0D8A7E]" />
              <span className="text-xs font-semibold text-[#0F223A]">Add Policy</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/renewals')}
              className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 transition-all text-center cursor-pointer"
            >
              <CalendarClock className="w-5 h-5 text-[#0D8A7E]" />
              <span className="text-xs font-semibold text-[#0F223A]">View Renewals</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/documents?action=new')}
              className="flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 transition-all text-center cursor-pointer"
            >
              <UploadCloud className="w-5 h-5 text-[#0D8A7E]" />
              <span className="text-xs font-semibold text-[#0F223A]">Upload Document</span>
            </button>
          </div>
        </div>

        {/* Premium Overview Area Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F223A]">Premium Overview</h2>
                <p className="text-xs text-slate-500">Monthly premium business trend (₹ Lakhs)</p>
              </div>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 text-xs">
              {(['Monthly', 'Quarterly', 'Yearly'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMode(m)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    trendMode === m ? 'bg-[#0D8A7E] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={premiumTrendData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="premiumFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EEF3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}L`}
                />
                <Tooltip
                  formatter={(v: unknown) => [`₹${v ?? 0} L`, 'Premium Volume']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  fill="url(#premiumFill)"
                  dot={{ r: 4, fill: '#0D9488', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Policy Distribution Donut */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F223A]">Policy Distribution</h2>
              <p className="text-xs text-slate-500">Policies by insurance type</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={policyDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {policyDistribution.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: unknown, n: unknown) => [`${v ?? 0} policies`, String(n ?? '')]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-[#0F223A] tabular-nums">{totalPolicies}</span>
                <span className="text-[11px] text-slate-500 font-medium">Policies</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {policyDistribution.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-xs gap-2">
                  <span className="flex items-center gap-2 text-slate-700 font-medium truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-bold text-[#0F223A] tabular-nums">{item.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Upcoming Renewals + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upcoming Renewals Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F223A]">Upcoming Renewals</h2>
                <p className="text-xs text-slate-500">Policies requiring attention</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/renewals')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              View All Renewals
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-2.5 font-semibold">Client Name</th>
                  <th className="py-2.5 px-2 font-semibold">Policy No.</th>
                  <th className="py-2.5 px-2 font-semibold">Type</th>
                  <th className="py-2.5 px-2 font-semibold">Expiry Date</th>
                  <th className="py-2.5 px-2 font-semibold">Staff</th>
                  <th className="py-2.5 px-2 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcomingRenewals.slice(0, 5).map((r) => {
                  const countdown = getExpiryCountdownLabel(r.expiryDate);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => navigate('/admin/renewals')}
                      className="hover:bg-[#F6FAFA] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-2.5 font-semibold text-[#0F223A] whitespace-nowrap">
                        {getClientName(r.clientId)}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600 whitespace-nowrap">{r.policyNumber}</td>
                      <td className="py-2.5 px-2 text-slate-600">{r.category}</td>
                      <td className="py-2.5 px-2 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDayMonth(r.expiryDate)}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                        {getStaffName(r.assignedStaffId).split(' ')[0]}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <StatusBadge status={countdown.label} tone={countdown.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0F223A]">Recent Activity</h2>
                <p className="text-xs text-slate-500">Latest actions across your business</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5 flex-1">
            {db.activities.slice(0, 4).map((act) => (
              <div key={act.id} className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-[#0D8A7E] flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                    {act.module.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F223A] truncate">{act.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{act.description}</p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {act.relativeTime}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
