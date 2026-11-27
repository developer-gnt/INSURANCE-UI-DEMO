import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  UsersRound,
  CalendarClock,
  ClipboardList,
  ShieldCheck,
  PlusCircle,
  UploadCloud,
  Calendar,
  ArrowRight,
  Clock,
  Car,
  HeartPulse,
  Umbrella,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { StatCard, StatusBadge } from '../../components/common/UIPrimitives';
import {
  formatDayMonth,
  getExpiryCountdownLabel,
  getCoverageProgressPercent,
} from '../../utils/formatters';

const CATEGORY_COLORS: Record<string, string> = {
  Health: '#0D9488',
  Life: '#2B8AF6',
  Motor: '#F59E0B',
  Other: '#8B5CF6',
};

export const ClientDashboard: React.FC = () => {
  const { user } = useAuth();
  const {
    visiblePolicies,
    visibleFamilyMembers,
    visibleRenewals,
    visibleClaims,
    visibleActivities,
  } = useCRM();
  const navigate = useNavigate();

  const [periodFilter, setPeriodFilter] = useState('12m');

  const activePolicies = useMemo(
    () => visiblePolicies.filter((p) => !['Expired', 'Lapsed', 'Cancelled'].includes(p.status)),
    [visiblePolicies]
  );

  const nextRenewal = useMemo(() => {
    const pending = visibleRenewals
      .filter((r) => r.status !== 'Completed' && r.status !== 'Lapsed')
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    return pending[0] || null;
  }, [visibleRenewals]);

  const inProgressClaims = useMemo(
    () => visibleClaims.filter((c) => !['Settled', 'Rejected'].includes(c.status)),
    [visibleClaims]
  );

  const policyOverview = useMemo(() => {
    const counts: Record<string, number> = {};
    visiblePolicies.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    const total = visiblePolicies.length || 1;
    return Object.entries(counts).map(([cat, count]) => ({
      name: `${cat} Insurance`,
      key: cat,
      value: count,
      percent: Math.round((count / total) * 100),
      color: CATEGORY_COLORS[cat] || '#64748B',
    }));
  }, [visiblePolicies]);

  const getCategoryIcon = (cat: string) => {
    if (cat === 'Health') return <HeartPulse className="w-4 h-4 text-[#0D8A7E]" />;
    if (cat === 'Motor') return <Car className="w-4 h-4 text-amber-600" />;
    return <Umbrella className="w-4 h-4 text-sky-600" />;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0F223A] tracking-tight">
            Client Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Your insurance overview at a glance</p>
        </div>

        <div className="relative w-fit">
          <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Time period"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="h-10 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:border-[#0D8A7E] outline-none"
          >
            <option value="12m">Last 12 Months</option>
            <option value="all">All Policy Years</option>
          </select>
        </div>
      </div>

      {/* Top Split: Welcome Banner + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 rounded-2xl border border-[#D4EFEA] bg-gradient-to-r from-[#F4FCFA] via-[#E8F8F5] to-[#C8EFE6] p-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#0F223A]">Hello, {user?.name}</h2>
            <p className="text-sm text-slate-600 mt-1">
              Here's your insurance summary, renewals and claim status.
            </p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-[#0D8A7E] text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="w-7 h-7" />
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-center">
          <p className="text-xs font-bold text-[#0F223A] mb-3">Quick Actions</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/client/policies')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <Shield className="w-4 h-4 text-[#0D8A7E]" />
              View Policies
            </button>
            <button
              type="button"
              onClick={() => navigate('/client/claims-documents?action=claim')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#0D8A7E]" />
              Raise a Claim
            </button>
            <button
              type="button"
              onClick={() => navigate('/client/claims-documents?action=upload')}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:border-[#0D8A7E] hover:bg-[#EDF9F4]/50 text-xs font-semibold text-[#0F223A] transition-all cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 text-[#0D8A7E]" />
              Upload Document
            </button>
          </div>
        </div>
      </div>

      {/* 4 Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="My Policies"
          value={activePolicies.length}
          subtitle="Active policies"
          tone="mint"
          icon={<Shield className="w-6 h-6" />}
          onClick={() => navigate('/client/policies')}
        />
        <StatCard
          title="Family Members"
          value={visibleFamilyMembers.length}
          subtitle="In your family portfolio"
          tone="sky"
          icon={<UsersRound className="w-6 h-6" />}
          onClick={() => navigate('/client/family')}
        />
        <StatCard
          title="Next Renewal"
          value={nextRenewal ? formatDayMonth(nextRenewal.expiryDate) : 'None'}
          subtitle={nextRenewal ? `${nextRenewal.category} Insurance` : 'All up to date'}
          tone="amber"
          icon={<CalendarClock className="w-6 h-6" />}
          onClick={() => navigate('/client/renewals')}
        />
        <StatCard
          title="My Claims"
          value={inProgressClaims.length}
          subtitle="In progress"
          tone="lavender"
          icon={<ClipboardList className="w-6 h-6" />}
          onClick={() => navigate('/client/claims-documents')}
        />
      </div>

      {/* Middle Row: My Policy Overview Donut + Policy Timeline Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-sm font-bold text-[#0F223A]">My Policy Overview</h2>
            <p className="text-xs text-slate-500">Your policies by insurance type</p>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={policyOverview}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {policyOverview.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-[#0F223A] tabular-nums">{visiblePolicies.length}</span>
                <span className="text-[11px] text-slate-500">Policies</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3">
              {policyOverview.map((item) => (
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

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-[#0F223A]">Policy Timeline</h2>
            <p className="text-xs text-slate-500">Policy coverage progress over current term</p>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {visiblePolicies.slice(0, 4).map((pol) => {
              const pct = getCoverageProgressPercent(pol.startDate, pol.expiryDate);
              return (
                <div key={pol.id} className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
                  <div className="flex items-center gap-2.5 sm:w-44 shrink-0">
                    <div className="w-8 h-8 rounded-lg bg-[#EDF9F4] flex items-center justify-center shrink-0">
                      {getCategoryIcon(pol.category)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F223A] truncate">{pol.category} Insurance</p>
                      <p className="text-[11px] font-mono text-slate-500">{pol.policyNumber}</p>
                    </div>
                  </div>

                  <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-[#0D8A7E]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <span className="text-xs font-medium text-slate-600 tabular-nums sm:w-32 sm:text-right shrink-0">
                    Expires: {formatDayMonth(pol.expiryDate)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Renewals + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F223A]">Upcoming Renewals</h2>
              <p className="text-xs text-slate-500">Policies due for renewal soon</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/client/renewals')}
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
                  <th className="py-2.5 px-3 font-semibold">Policy</th>
                  <th className="py-2.5 px-3 font-semibold">Type</th>
                  <th className="py-2.5 px-3 font-semibold">Expiry Date</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRenewals.slice(0, 4).map((r) => {
                  const countdown = getExpiryCountdownLabel(r.expiryDate);
                  return (
                    <tr
                      key={r.id}
                      onClick={() => navigate('/client/renewals')}
                      className="hover:bg-[#F6FAFA] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#0F223A]">{r.policyNumber}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.category}</td>
                      <td className="py-2.5 px-3 text-slate-600 tabular-nums">{formatDayMonth(r.expiryDate)}</td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusBadge
                          status={r.status === 'Completed' ? 'Renewed' : countdown.label}
                          tone={r.status === 'Completed' ? 'success' : countdown.tone}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0D8A7E]" />
              <div>
                <h2 className="text-sm font-bold text-[#0F223A]">Recent Activity</h2>
                <p className="text-xs text-slate-500">Your recent actions and updates</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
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

      {/* Prototype Scope Extension Notice */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-slate-700">Client Portal Scope Note:</strong> Client self-service pages are
          implemented as a proposed extension for this interactive prototype and require business approval
          prior to production release.
        </span>
      </div>
    </div>
  );
};
