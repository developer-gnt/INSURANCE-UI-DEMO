import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getHomePathForRole, getWorkspaceLabel } from '../../config/permissions';
import { UserRole } from '../../types';

export const AccessDeniedPage: React.FC<{ requiredRoles?: UserRole[]; reason?: string }> = ({
  requiredRoles,
  reason,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-[#0F223A]">Access Restricted</h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {reason ||
            `Your current account (${user ? getWorkspaceLabel(user.role) : 'Guest'}) does not have permission to view this page${
              requiredRoles ? ` (restricted to ${requiredRoles.join(', ')} role)` : ''
            }.`}
        </p>
        <button
          type="button"
          onClick={() => navigate(user ? getHomePathForRole(user.role) : '/login', { replace: true })}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to My Dashboard
        </button>
      </div>
    </div>
  );
};
