import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  Users,
  UserCheck,
  UsersRound,
  Shield,
  FileText,
  RefreshCw,
  GitCompare,
  ClipboardList,
  Building2,
  Package,
  FolderOpen,
  UserCog,
  CalendarCheck,
  MessageSquare,
  BadgeIndianRupee,
  BarChart3,
  Settings,
  Bell,
  History,
  User,
  CalendarClock,
  FolderCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { ROLE_NAV_ITEMS, getWorkspaceLabel } from '../../config/permissions';
import { BrandLogo } from './BrandLogo';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  Users,
  UserCheck,
  UsersRound,
  Shield,
  FileText,
  RefreshCw,
  GitCompare,
  ClipboardList,
  Building2,
  Package,
  FolderOpen,
  UserCog,
  CalendarCheck,
  MessageSquare,
  BadgeIndianRupee,
  BarChart3,
  Settings,
  Bell,
  History,
  User,
  CalendarClock,
  FolderCheck,
};

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user } = useAuth();
  const { unreadNotificationCount } = useCRM();
  const location = useLocation();

  if (!user) return null;

  const navItems = ROLE_NAV_ITEMS[user.role];
  const workspaceLabel = getWorkspaceLabel(user.role);

  const renderNavContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#06363D] via-[#052F36] to-[#04242A] text-white relative overflow-hidden">
      {/* Subtle ambient depth shape at bottom-left matching wireframes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-[#0D8A7E]/15 blur-2xl"
      />

      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-white/10 shrink-0 relative z-10">
        <BrandLogo workspaceLabel={workspaceLabel} compact={isCompact} />
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label={`${workspaceLabel} navigation`}
        className="flex-1 overflow-y-auto sidebar-scroll py-3 px-2.5 space-y-0.5 relative z-10"
      >
        {navItems.map((item) => {
          const IconComponent = ICON_MAP[item.icon] || Home;
          const isDetailsRoute =
            (item.path.endsWith('/client-details') && location.pathname.includes('/clients/')) ||
            (item.path.endsWith('/policy-details') && location.pathname.includes('/policies/'));

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              title={isCompact ? item.label : undefined}
              className={({ isActive }) => {
                const active = isActive || isDetailsRoute;
                return `group flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium transition-all ${
                  active
                    ? 'bg-[#0E8F85] text-white shadow-sm'
                    : 'text-[#C8DFDF] hover:bg-white/8 hover:text-white'
                }`;
              }}
            >
              <span className="flex items-center gap-3 min-w-0">
                <IconComponent className="w-[18px] h-[18px] shrink-0 opacity-95" />
                {!isCompact && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </span>
              {!isCompact && item.badgeType === 'notifications' && unreadNotificationCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold rounded-full bg-red-500 text-white tabular-nums">
                  {unreadNotificationCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#041C20]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full shadow-2xl z-10">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
