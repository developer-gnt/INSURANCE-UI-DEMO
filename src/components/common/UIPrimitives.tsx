import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'purple';

export function getStatusTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    ['active', 'verified', 'completed', 'renewed', 'settled', 'approved', 'matched', 'received', 'operational', 'reviewed & resolved', 'low'].includes(s)
  ) {
    return 'success';
  }
  if (
    ['renewal due', 'upcoming', 'pending', 'pending verification', 'in progress', 'renewal in progress', 'under review', 'follow-up assigned', 'follow-up needed', 'premium difference', 'otp required', 'medium', 'documents pending', 'additional documents required', 'form preparation', 'expected', 'requested'].includes(s)
  ) {
    return 'warning';
  }
  if (
    ['grace', 'overdue', 'expired', 'lapsed', 'cancelled', 'rejected', 'disputed', 'missing current record', 'incomplete', 'incomplete data', 'high', 'no response'].includes(s)
  ) {
    return 'danger';
  }
  if (['submitted', 'documents received', 'new', 'policy number changed', 'client details changed', 'possible duplicate', 'manual fallback'].includes(s)) {
    return 'info';
  }
  if (['refund / lapsed', 'prospect', 'inactive'].includes(s)) {
    return 'neutral';
  }
  return 'neutral';
}

export const StatusBadge: React.FC<{ status: string; tone?: StatusTone }> = ({ status, tone }) => {
  const resolved = tone || getStatusTone(status);
  const styles: Record<StatusTone, string> = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    warning: 'bg-amber-50 text-amber-800 border-amber-200/80',
    danger: 'bg-red-50 text-red-700 border-red-200/80',
    info: 'bg-sky-50 text-sky-700 border-sky-200/80',
    purple: 'bg-violet-50 text-violet-700 border-violet-200/80',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200/80',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${styles[resolved]}`}
    >
      {status}
    </span>
  );
};

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
  tone: 'mint' | 'sky' | 'amber' | 'lavender' | 'white';
  icon: React.ReactNode;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  tone,
  icon,
  onClick,
}) => {
  const surfaceStyles = {
    mint: 'bg-[#EDF9F4] border-[#D5EFE4]',
    sky: 'bg-[#EEF6FC] border-[#D6E8F9]',
    amber: 'bg-[#FEF6EC] border-[#FAE3C6]',
    lavender: 'bg-[#F4F0FD] border-[#E3D9FA]',
    white: 'bg-white border-slate-200/90',
  };

  const iconBgStyles = {
    mint: 'bg-[#D7F3E6] text-[#0D8A7E]',
    sky: 'bg-[#DAECFC] text-[#1D74D2]',
    amber: 'bg-[#FCE8CC] text-[#D97706]',
    lavender: 'bg-[#E7DDFB] text-[#7C3AED]',
    white: 'bg-[#E8F6F4] text-[#0D8A7E]',
  };

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left rounded-2xl border p-4 sm:p-5 flex items-center gap-4 transition-all ${surfaceStyles[tone]} ${
        onClick ? 'hover:shadow-sm hover:-translate-y-0.5 cursor-pointer' : ''
      }`}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconBgStyles[tone]}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-600 truncate">{title}</p>
        <p className="text-2xl font-bold text-[#0F223A] tabular-nums tracking-tight mt-0.5 leading-tight">
          {value}
        </p>
        {trend ? (
          <p className="text-xs font-medium text-emerald-700 mt-1 truncate">{trend}</p>
        ) : subtitle ? (
          <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>
        ) : null}
      </div>
    </Wrapper>
  );
};

interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  actions,
}) => {
  return (
    <div className="mb-6">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-[#0D8A7E] transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-slate-700 font-medium">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F223A] tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white rounded-2xl border border-slate-200/80">
    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-[#0F223A]">{title}</h3>
    <p className="text-sm text-slate-500 max-w-md mt-1">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
