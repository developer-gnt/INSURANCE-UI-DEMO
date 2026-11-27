import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Shield,
  CalendarClock,
  ClipboardList,
  UserPlus,
  ShieldPlus,
  UploadCloud,
  Calendar,
  ArrowRight,
  History,
  TrendingUp,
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
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import { formatDayMonth, getExpiryCountdownLabel } from '../../utils/formatters';

const CATEGORY_COLORS: Record<string, string> = {
  Health: '#0D9488',
  Life: '#2B8AF6',
  Motor: '#F59E0B',
  Other: '#8B5CF6',
};

export const StaffDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    visibleClients,
    visiblePolicies,
    visibleRenewals,
    visibleClaims,
    visibleActivities,
    getClientName,
  } = useCRM();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState('30d');

  const upcomingAssignedRenewals = useMemo(
    () => visibleRenewals.filter((r) => r.status === 'Upcoming' || r.status === 'In Progress'),
    [visibleRenewals]
  );

  const openClaimsCount = useMemo(
    () => visibleClaims.filter((c) => !['Settled', 'Rejected'].includes(c.status)).length,
    [visibleClaims]
  );

  const policyDistribution = useMemo(() => {
    const counts: Record<string, number> = { Health: 0, Life: 0, Motor: 0, Other: 0 };
    visiblePolicies.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    const total = visiblePolicies.length || 1;
    return (['Health', 'Life', 'Motor', 'Other'] as const).map((cat) => ({
      name: `${cat} Insurance`,
      key: cat,
      value: counts[cat],
      percent: Math.round((counts[cat] / total) * 100),
      color: CATEGORY_COLORS[cat],
    }));
  }, [visiblePolicies]);

  const monthlyTrend = useMemo(() => {
    const base = Math.max(visiblePolicies.length, 6);
    return [
      { month: 'Jun', handled: Math.round(base * 2.2) },
      { month: 'Jul', handled: Math.round(base * 2.8) },
      { month: 'Aug', handled: Math.round(base * 2.5) },
      { month: 'Sep', handled: Math.round(base * 3.4) },
      { month: 'Oct', handled: Math.round(base * 3.2) },
      { month: 'Nov', handled: Math.round(base * 3.9) },
    ];
  }, [visiblePolicies.length]);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0F223A] tracking-tight">
            Staff Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Your assigned work, alerts and daily overview</p>
        </div>

        <div className="relative w-fit">
          <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:border-[#0D8A7E] outline-none"
          >
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="12m">Last 12 Months</option>
          </select>
        </div>
      </div>

      {/* Top Split: Welcome Banner + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 rounded-2xl border border-[#D4EFEA] bg-gradient-to-r from-[#F4FCFA] via-[#E8F8F5] to-[#C9EFE7] p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F223A]">Hello, {user?.name}</h2>
            <p className="text-sm text-slate-600 mt-1">
              Here's your work summary and priorities for today.
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/80 text-[#0D8A7E] flex items-center justify-center shrink-0 shadow-xs">
            <ClipboardList className="w-7 h-7" />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-center">
          <p className="text-xs font-bold text-[#0F223A] mb-3">Quick Actions</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/staff/clients?action=new')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#0D8A7E]" />
              Add Client
            </button>
            <button
              type="button"
              onClick={() => navigate('/staff/policies?action=new')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <ShieldPlus className="w-4 h-4 text-[#0D8A7E]" />
              Add Policy
            </button>
            <button
              type="button"
              onClick={() => navigate('/staff/renewals')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <CalendarClock className="w-4 h-4 text-[#0D8A7E]" />
              View Renewals
            </button>
            <button
              type="button"
              onClick={() => navigate('/staff/documents?action=new')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 text-[#0D8A7E]" />
              Upload Document
            </button>
          </div>
        </div>
      </div>

      {/* 4 Soft Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="My Clients"
          value={visibleClients.length}
          subtitle="Assigned to you"
          tone="mint"
          icon={<Users className="w-6 h-6" />}
          onClick={() => navigate('/staff/clients')}
        />
        <StatCard
          title="Policies Managed"
          value={visiblePolicies.length}
          subtitle="Total assigned policies"
          tone="sky"
          icon={<Shield className="w-6 h-6" />}
          onClick={() => navigate('/staff/policies')}
        />
        <StatCard
          title="Renewals (Next 30 Days)"
          value={upcomingAssignedRenewals.length}
          subtitle="Assigned renewals"
          tone="amber"
          icon={<CalendarClock className="w-6 h-6" />}
          onClick={() => navigate('/staff/renewals')}
        />
        <StatCard
          title="Claims (Open)"
          value={openClaimsCount}
          subtitle="Active assigned claims"
          tone="lavender"
          icon={<ClipboardList className="w-6 h-6" />}
          onClick={() => navigate('/staff/claims')}
        />
      </div>

      {/* Middle Row: My Business Overview + Policy Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F223A]">My Business Overview</h2>
              <p className="text-xs text-slate-500">Policies handled (last 6 months)</p>
            </div>
          </div>

          <div className="h-52 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="staffOverviewFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EEF3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="handled"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  fill="url(#staffOverviewFill)"
                  dot={{ r: 4, fill: '#0D9488', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Policy Distribution */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F223A]">Policy Distribution</h2>
              <p className="text-xs text-slate-500">Assigned portfolio mix</p>
            </div>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={policyDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={70}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {policyDistribution.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-extrabold text-[#0F223A] tabular-nums">{visiblePolicies.length}</span>
                <span className="text-[11px] text-slate-500">Policies</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {policyDistribution.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-bold text-[#0F223A] tabular-nums">{item.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Row: Upcoming Renewals (My Assignments) + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F223A]">Upcoming Renewals (My Assignments)</h2>
              <p className="text-xs text-slate-500">Assigned policies approaching renewal</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/staff/renewals')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-3 font-semibold">Client Name</th>
                  <th className="py-2.5 px-3 font-semibold">Policy No.</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Expiry Date</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcomingAssignedRenewals.slice(0, 5).map((r) => {
                  const countdown = getExpiryCountdownLabel(r.expiryDate);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => navigate('/staff/renewals')}
                      className="hover:bg-[#F6FAFA] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3 font-semibold text-[#0F223A]">{getClientName(r.clientId)}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{r.policyNumber}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.category}</td>
                      <td className="py-2.5 px-3 text-slate-600 tabular-nums">{formatDayMonth(r.expiryDate)}</td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge status={countdown.label} tone={countdown.tone} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0D8A7E]" />
              <div>
                <h2 className="text-sm font-bold text-[#0F223A]">Recent Activity</h2>
                <p className="text-xs text-slate-500">Your latest actions in the CRM</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/staff/activity')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {visibleActivities.slice(0, 4).map((act) => (
              <div key={act.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F223A] truncate">{act.title}</p>
                  <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{act.description}</p>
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
