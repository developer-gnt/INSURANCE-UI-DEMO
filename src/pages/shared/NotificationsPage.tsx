import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, ClipboardList, FileText, CalendarCheck, Info } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { useAuth } from '../../context/AuthContext';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const { visibleNotifications, unreadNotificationCount, markNotificationRead, markAllNotificationsRead } = useCRM();
  const navigate = useNavigate();

  const [filterType, setFilterType] = useState<string>('All');
  const [filterState, setFilterState] = useState<'all' | 'unread' | 'read'>('all');

  const filtered = useMemo(() => {
    return visibleNotifications.filter((n) => {
      if (filterType !== 'All' && n.type !== filterType) return false;
      if (filterState === 'unread' && n.read) return false;
      if (filterState === 'read' && !n.read) return false;
      return true;
    });
  }, [visibleNotifications, filterType, filterState]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'Renewal':
        return <RefreshCw className="w-4 h-4 text-amber-600" />;
      case 'Claim':
        return <ClipboardList className="w-4 h-4 text-violet-600" />;
      case 'Document':
        return <FileText className="w-4 h-4 text-sky-600" />;
      case 'Task':
        return <CalendarCheck className="w-4 h-4 text-[#0D8A7E]" />;
      default:
        return <Info className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Renewal alerts, assigned tasks, claim queries, and document updates."
        actions={
          unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read ({unreadNotificationCount})
            </button>
          )
        }
      />

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Renewal', 'Claim', 'Task', 'Document', 'System'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterType === t
                  ? 'bg-[#0D8A7E] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(['all', 'unread', 'read'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterState(st)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                filterState === st ? 'bg-white text-[#0F223A] shadow-xs' : 'text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="No notifications in this view"
          description="You have no alerts matching the selected filter."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                !item.read ? 'bg-[#EDF9F4]/40' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
                  {getIcon(item.type)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#0F223A]">{item.title}</h3>
                    <StatusBadge status={item.type} tone="neutral" />
                    {!item.read && <StatusBadge status="Unread" tone="success" />}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{item.message}</p>
                  <p className="text-xs text-slate-400 mt-1 tabular-nums">{item.createdAt}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(item.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark Read
                  </button>
                )}
                {item.relatedPath && (
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      const target =
                        item.relatedPath === '/renewals'
                          ? user?.role === 'admin'
                            ? '/admin/renewals'
                            : user?.role === 'staff'
                            ? '/staff/renewals'
                            : '/client/renewals'
                          : item.relatedPath!;
                      navigate(target);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0D8A7E]/10 text-[#0D8A7E] hover:bg-[#0D8A7E]/20 text-xs font-semibold transition-colors"
                  >
                    Open Record
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
