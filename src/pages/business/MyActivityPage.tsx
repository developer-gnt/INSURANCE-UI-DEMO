import React, { useState, useMemo } from 'react';
import { History, CheckCircle2, FileText, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatCard, StatusBadge } from '../../components/common/UIPrimitives';

export const MyActivityPage: React.FC = () => {
  const { user } = useAuth();
  const { visibleActivities, visibleTasks, visibleRenewals } = useCRM();
  const [moduleFilter, setModuleFilter] = useState('All');

  const myActivities = useMemo(() => {
    return visibleActivities.filter((a) => {
      if (moduleFilter !== 'All' && a.module !== moduleFilter) return false;
      return true;
    });
  }, [visibleActivities, moduleFilter]);

  const completedTasks = visibleTasks.filter((t) => t.status === 'Completed').length;
  const completedRenewals = visibleRenewals.filter((r) => r.status === 'Completed').length;

  return (
    <div>
      <PageHeader
        title="My Activity"
        subtitle={`Personal operational history, completed tasks, and record updates for ${user?.name}.`}
        breadcrumbs={[{ label: 'Dashboard', to: '/staff/dashboard' }, { label: 'My Activity' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <StatCard
          title="Recorded Actions"
          value={visibleActivities.length}
          subtitle="Assigned & personal log entries"
          tone="mint"
          icon={<History className="w-5 h-5" />}
        />
        <StatCard
          title="Completed Tasks"
          value={completedTasks}
          subtitle={`Out of ${visibleTasks.length} assigned`}
          tone="sky"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <StatCard
          title="Renewals Closed"
          value={completedRenewals}
          subtitle="Historical periods archived"
          tone="amber"
          icon={<RefreshCw className="w-5 h-5" />}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-wrap items-center gap-1.5">
        {['All', 'Clients', 'Policies', 'Renewals', 'Claims', 'Documents', 'Tasks'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModuleFilter(m)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              moduleFilter === m ? 'bg-[#0D8A7E] text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        {myActivities.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No activity records in this category.</div>
        ) : (
          myActivities.map((act) => (
            <div key={act.id} className="p-4 sm:p-5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF9F4] text-[#0D8A7E] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F223A]">{act.title}</h3>
                    <StatusBadge status={act.module} tone="neutral" />
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{act.description}</p>
                  <p className="text-xs text-slate-400 mt-1">Actor: {act.actorName}</p>
                </div>
              </div>
              <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                {act.timestamp}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
