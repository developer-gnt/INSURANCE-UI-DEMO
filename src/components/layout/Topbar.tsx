import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  User,
  LogOut,
  CheckCheck,
  Shield,
  Users,
  RefreshCw,
  ClipboardList,
  FileText,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';

interface TopbarProps {
  onToggleSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const {
    visibleClients,
    visiblePolicies,
    visibleRenewals,
    visibleClaims,
    visibleDocuments,
    visibleNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCRM();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !user) return [];

    const prefix = user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/client';
    const items: { id: string; category: string; title: string; subtitle: string; path: string; icon: React.ReactNode }[] = [];

    if (user.role !== 'client') {
      visibleClients
        .filter((c) => c.name.toLowerCase().includes(q) || c.clientCode.toLowerCase().includes(q) || c.phone.includes(q))
        .slice(0, 3)
        .forEach((c) =>
          items.push({
            id: c.id,
            category: 'Client',
            title: c.name,
            subtitle: `${c.clientCode} · ${c.city}`,
            path: `${prefix}/clients/${c.id}`,
            icon: <Users className="w-4 h-4 text-[#0D8A7E]" />,
          })
        );
    }

    visiblePolicies
      .filter((p) => p.policyNumber.toLowerCase().includes(q) || p.policyholderName.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) =>
        items.push({
          id: p.id,
          category: 'Policy',
          title: p.policyNumber,
          subtitle: `${p.category} · ${p.policyholderName} · ${p.status}`,
          path: user.role === 'client' ? '/client/policies' : `${prefix}/policies/${p.id}`,
          icon: <Shield className="w-4 h-4 text-sky-600" />,
        })
      );

    visibleRenewals
      .filter((r) => r.policyNumber.toLowerCase().includes(q) || r.status.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((r) =>
        items.push({
          id: r.id,
          category: 'Renewal',
          title: `${r.policyNumber} Renewal`,
          subtitle: `Expires ${r.expiryDate} · ${r.status}`,
          path: user.role === 'client' ? '/client/renewals' : `${prefix}/renewals`,
          icon: <RefreshCw className="w-4 h-4 text-amber-600" />,
        })
      );

    visibleClaims
      .filter((cl) => cl.claimNumber.toLowerCase().includes(q) || cl.hospitalOrProvider.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((cl) =>
        items.push({
          id: cl.id,
          category: 'Claim',
          title: cl.claimNumber,
          subtitle: `${cl.claimType} · ${cl.status}`,
          path: user.role === 'client' ? '/client/claims-documents' : `${prefix}/claims`,
          icon: <ClipboardList className="w-4 h-4 text-violet-600" />,
        })
      );

    visibleDocuments
      .filter((d) => d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((d) =>
        items.push({
          id: d.id,
          category: 'Document',
          title: d.title,
          subtitle: `${d.category} · ${d.status}`,
          path: user.role === 'client' ? '/client/claims-documents' : `${prefix}/documents`,
          icon: <FileText className="w-4 h-4 text-slate-600" />,
        })
      );

    return items.slice(0, 8);
  }, [searchQuery, user, visibleClients, visiblePolicies, visibleRenewals, visibleClaims, visibleDocuments]);

  if (!user) return null;

  const placeholder =
    user.role === 'client'
      ? 'Search policies, renewals, documents...'
      : 'Search clients, policies, claims, renewals...';

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Hamburger + Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-600 hover:text-[#0F223A] hover:bg-slate-100 transition-colors shrink-0"
          aria-label="Toggle sidebar navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div ref={searchRef} className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            placeholder={placeholder}
            aria-label="Global search"
            className="w-full h-10 pl-10 pr-4 text-sm bg-[#F3F6F9] border border-transparent focus:border-[#0D8A7E] focus:bg-white rounded-xl text-[#0F223A] placeholder:text-slate-400 outline-none transition-all"
          />

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-12 bg-white rounded-xl border border-slate-200 shadow-xl py-2 z-50 max-h-80 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  No accessible records match "{searchQuery}"
                </div>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={`${res.category}-${res.id}`}
                    type="button"
                    onClick={() => {
                      setSearchFocused(false);
                      setSearchQuery('');
                      navigate(res.path);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#F4F9F9] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      {res.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0F223A] truncate">{res.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {res.category} · {res.subtitle}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Notifications & Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-2 rounded-xl text-slate-600 hover:text-[#0F223A] hover:bg-slate-100 transition-colors"
            aria-label={`Notifications (${unreadNotificationCount} unread)`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold rounded-full bg-red-500 text-white tabular-nums">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-sm font-semibold text-[#0F223A]">Notifications</span>
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0D8A7E] hover:text-[#0A6E65]"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {visibleNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500">
                    You're all caught up.
                  </div>
                ) : (
                  visibleNotifications.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        const target =
                          n.relatedPath === '/renewals'
                            ? user.role === 'admin'
                              ? '/admin/renewals'
                              : user.role === 'staff'
                              ? '/staff/renewals'
                              : '/client/renewals'
                            : n.relatedPath || '/notifications';
                        navigate(target);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                        !n.read ? 'bg-[#EDF9F4]/45' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0F223A]">{n.title}</p>
                        {!n.read && <span className="text-[10px] font-semibold text-[#0D8A7E] shrink-0">New</span>}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{n.createdAt}</p>
                    </button>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate(user.role === 'staff' ? '/staff/notifications' : '/notifications');
                  }}
                  className="text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-[#DCE6EE] text-[#0F223A] font-semibold text-xs flex items-center justify-center shrink-0">
              {user.avatarInitials}
            </div>
            <span className="hidden sm:inline text-sm font-semibold text-[#0F223A] whitespace-nowrap">
              {user.name}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl py-1.5 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-sm font-semibold text-[#0F223A] truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/profile-settings');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <User className="w-4 h-4 text-slate-400" />
                Account Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate(user.role === 'staff' ? '/staff/notifications' : '/notifications');
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <Bell className="w-4 h-4 text-slate-400" />
                Notifications
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
