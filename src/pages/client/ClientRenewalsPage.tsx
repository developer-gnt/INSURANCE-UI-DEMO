import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, AlertTriangle, PhoneCall, Info } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatCard, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { formatINR, formatShortDate, getExpiryCountdownLabel } from '../../utils/formatters';

export const ClientRenewalsPage: React.FC = () => {
  const { visibleRenewals, getInsurerName, getStaffName, showToast } = useCRM();
  const [callbackRequestedIds, setCallbackRequestedIds] = useState<string[]>([]);

  const upcomingCount = visibleRenewals.filter((r) =>
    ['Upcoming', 'In Progress'].includes(r.status)
  ).length;
  const graceCount = visibleRenewals.filter((r) => r.status === 'Grace').length;
  const completedCount = visibleRenewals.filter((r) => r.status === 'Completed').length;

  const handleRequestCallback = (renewalId: string, policyNumber: string, advisorName: string) => {
    if (callbackRequestedIds.includes(renewalId)) return;
    setCallbackRequestedIds((prev) => [...prev, renewalId]);
    showToast(
      `Renewal callback requested for ${policyNumber}. Your advisor (${advisorName}) has been notified in this demo session.`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Renewals"
        subtitle="Track upcoming policy renewal dates, premium estimates, and completed renewals"
        breadcrumbs={[{ label: 'Client Portal', to: '/client/dashboard' }, { label: 'My Renewals' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Upcoming Renewals"
          value={upcomingCount}
          subtitle="Due in the coming weeks"
          tone="amber"
          icon={<CalendarClock className="w-5 h-5" />}
        />
        <StatCard
          title="Grace"
          value={graceCount}
          subtitle="Requires immediate attention"
          tone="sky"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <StatCard
          title="Completed Renewals"
          value={completedCount}
          subtitle="Active coverage extended"
          tone="mint"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      <div className="p-4 rounded-2xl bg-[#EEF6FC] border border-[#D6E8F9] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#1D74D2] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          <strong>Payment & Renewal Assistance:</strong> Online insurer payment gateways are not integrated in this prototype. Request a renewal callback below so your advisor can verify insurer quotes, no-claim bonuses, and assist with renewal payment.
        </p>
      </div>

      {visibleRenewals.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-6 h-6" />}
          title="No renewals scheduled"
          description="Your upcoming and completed policy renewals will appear here."
        />
      ) : (
        <div className="space-y-4">
          {visibleRenewals.map((r) => {
            const countdown = getExpiryCountdownLabel(r.expiryDate);
            const advisorName = getStaffName(r.assignedStaffId);
            const requested = callbackRequestedIds.includes(r.id);
            const diff = r.renewalPremium - r.previousPremium;

            return (
              <div
                key={r.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,34,58,0.03)]"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F223A]">{r.policyNumber}</span>
                    <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                      {r.category}
                    </span>
                    <StatusBadge status={r.status} />
                    {r.status !== 'Completed' && (
                      <StatusBadge
                        status={countdown.label}
                        tone={countdown.tone}
                      />
                    )}
                  </div>
                  <p className="text-sm text-slate-600">
                    {getInsurerName(r.insurerId)} · Expiry Date:{' '}
                    <strong className="text-[#0F223A]">{formatShortDate(r.expiryDate)}</strong> · Advisor:{' '}
                    <span className="text-[#0D8A7E] font-medium">{advisorName}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Reminder Stage: <span className="font-medium text-slate-700">{r.reminderStage}</span>
                    {r.followUpNotes ? ` — ${r.followUpNotes}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 lg:gap-6 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] text-slate-500">Previous Premium</p>
                    <p className="text-sm font-semibold text-slate-700 tabular-nums">
                      {formatINR(r.previousPremium)}
                    </p>
                  </div>
                  <div className="text-left lg:text-right">
                    <p className="text-[11px] text-slate-500">Est. Renewal Premium</p>
                    <p className="text-base font-bold text-[#0F223A] tabular-nums">
                      {formatINR(r.renewalPremium)}
                    </p>
                    {diff !== 0 && (
                      <p className={`text-[11px] font-medium tabular-nums ${diff > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {diff > 0 ? `+${formatINR(diff)}` : formatINR(diff)} vs last year
                      </p>
                    )}
                  </div>

                  {r.status !== 'Completed' ? (
                    <button
                      type="button"
                      disabled={requested}
                      onClick={() => handleRequestCallback(r.id, r.policyNumber, advisorName)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        requested
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : 'bg-[#0D8A7E] hover:bg-[#0A6E65] text-white shadow-sm'
                      }`}
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      {requested ? 'Callback Requested' : 'Request Renewal Callback'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 px-3 py-2 rounded-xl bg-emerald-50">
                      <CheckCircle2 className="w-4 h-4" />
                      Renewed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
