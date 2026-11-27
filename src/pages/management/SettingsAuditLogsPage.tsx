import React, { useMemo, useState } from 'react';
import {
  Building2,
  Bell,
  ShieldCheck,
  History,
  RotateCcw,
  Save,
  Search,
  Download,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { RBAC_MATRIX_ROWS } from '../../config/permissions';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { ConfirmationDialog } from '../../components/common/Modal';
import { exportToCSV } from '../../utils/formatters';

type SettingsTab = 'profile' | 'notifications' | 'rbac' | 'audit';

const REMINDER_DAY_OPTIONS = [60, 45, 30, 15, 7, 3, 1];

export const SettingsAuditLogsPage: React.FC = () => {
  const { db, updateSettings, resetDemoData, showToast } = useCRM();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [formState, setFormState] = useState(db.settings);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditModule, setAuditModule] = useState<string>('All');
  const [auditRole, setAuditRole] = useState<string>('All');
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formState);
  };

  const toggleReminderDay = (day: number) => {
    setFormState((prev) => {
      const exists = prev.reminderScheduleDays.includes(day);
      const next = exists
        ? prev.reminderScheduleDays.filter((d) => d !== day)
        : [...prev.reminderScheduleDays, day].sort((a, b) => b - a);
      return { ...prev, reminderScheduleDays: next };
    });
  };

  const filteredAuditLogs = useMemo(() => {
    return db.activities.filter((log) => {
      const matchesModule = auditModule === 'All' || log.module === auditModule;
      const matchesRole = auditRole === 'All' || log.actorRole === auditRole;
      const q = auditSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        log.title.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        log.actorName.toLowerCase().includes(q);
      return matchesModule && matchesRole && matchesQuery;
    });
  }, [db.activities, auditModule, auditRole, auditSearch]);

  const handleExportAuditLogs = () => {
    exportToCSV(
      filteredAuditLogs.map((l) => ({
        Timestamp: l.timestamp,
        Actor: l.actorName,
        Role: l.actorRole,
        Module: l.module,
        Action: l.title,
        Details: l.description,
      })),
      'audit_logs_export.csv'
    );
    showToast(`Exported ${filteredAuditLogs.length} audit log records.`);
  };

  const handleConfirmReset = () => {
    const ok = resetDemoData();
    if (ok) {
      // Sync local form state with restored seed settings
      setFormState({
        businessName: 'InsureShield Advisory Services',
        advisorLicenseNo: 'IRDAI-IND-2026-88412',
        email: 'admin@insadv.in',
        phone: '+91 22 4091 7820',
        address: '402, Trade Crest Tower, Andheri East, Mumbai 400069',
        defaultLanguage: 'English',
        reminderScheduleDays: [60, 30, 15, 7, 3],
        whatsappSimulatedEnabled: true,
        emailRemindersSimulatedEnabled: true,
        notifyOnOverdueRenewals: true,
        notifyOnClaimUpdate: true,
        notifyOnDocumentUpload: true,
        clientPortalPreviewEnabled: true,
      });
    }
  };

  const tabs: { key: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { key: 'profile', label: 'Business Profile', icon: <Building2 className="w-4 h-4" /> },
    { key: 'notifications', label: 'Notifications & Reminders', icon: <Bell className="w-4 h-4" /> },
    { key: 'rbac', label: 'Roles & Permissions', icon: <ShieldCheck className="w-4 h-4" /> },
    { key: 'audit', label: 'Audit Logs & Demo Reset', icon: <History className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Audit Logs"
        subtitle="Configure advisory practice profile, reminder schedules, RBAC visibility, and system audit trail"
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Settings & Audit Logs' }]}
      />

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === t.key
                ? 'bg-[#0D8A7E] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F223A]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Business Profile */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 max-w-3xl">
          <div>
            <h2 className="text-base font-bold text-[#0F223A]">Advisory Practice Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Displayed on internal headers, communications, and client portal notices.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Practice / Business Name</label>
              <input
                type="text"
                value={formState.businessName}
                onChange={(e) => setFormState((s) => ({ ...s, businessName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Advisor License / Code</label>
              <input
                type="text"
                value={formState.advisorLicenseNo}
                onChange={(e) => setFormState((s) => ({ ...s, advisorLicenseNo: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Support Email</label>
              <input
                type="email"
                value={formState.email}
                onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Office Phone</label>
              <input
                type="text"
                value={formState.phone}
                onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Registered Office Address</label>
              <textarea
                rows={2}
                value={formState.address}
                onChange={(e) => setFormState((s) => ({ ...s, address: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Default Communication Language</label>
              <select
                value={formState.defaultLanguage}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, defaultLanguage: e.target.value as 'English' | 'Hindi' }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Business Profile
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Notifications & Reminders */}
      {activeTab === 'notifications' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-6 max-w-3xl">
          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start gap-3">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed">
              <strong>Prototype Simulation Notice:</strong> WhatsApp Business API and SMTP email dispatches are simulated in this frontend prototype. Reminder preferences are stored in local browser demo storage and will bind to Express + PostgreSQL job queues in production.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#0F223A]">Renewal Reminder Schedule (Days Before Expiry)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated reminder checkpoints stop immediately once a policy renewal is marked Completed.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              {REMINDER_DAY_OPTIONS.map((day) => {
                const active = formState.reminderScheduleDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleReminderDay(day)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#0D8A7E] text-white border-[#0D8A7E]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {day} Days Before
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h3 className="text-sm font-bold text-[#0F223A]">Channel & Event Triggers</h3>

            {[
              {
                key: 'whatsappSimulatedEnabled' as const,
                title: 'WhatsApp Renewal Reminders (Simulated)',
                desc: 'Log simulated WhatsApp Business reminders in Communications & Renewals.',
              },
              {
                key: 'emailRemindersSimulatedEnabled' as const,
                title: 'Email Policy & Renewal Alerts (Simulated)',
                desc: 'Log simulated Email reminders for upcoming renewals and claim milestones.',
              },
              {
                key: 'notifyOnOverdueRenewals' as const,
                title: 'Grace Renewal Escalation Alerts',
                desc: 'Surface urgent in-app alerts when assigned renewals pass expiry date.',
              },
              {
                key: 'notifyOnClaimUpdate' as const,
                title: 'Claim Status & Checklist Alerts',
                desc: 'Notify staff and admin when new claims are raised or updated.',
              },
              {
                key: 'notifyOnDocumentUpload' as const,
                title: 'Document Upload Notifications',
                desc: 'Alert assigned advisor when clients upload requested KYC or claim files.',
              },
              {
                key: 'clientPortalPreviewEnabled' as const,
                title: 'Client Portal Preview (Proposed Scope Extension)',
                desc: 'Keep Client Workspace enabled for stakeholder evaluation prior to production approval.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-4 p-3.5 rounded-xl border border-slate-200/80 hover:bg-slate-50/70 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F223A]">{item.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={formState[item.key]}
                  onChange={(e) => setFormState((s) => ({ ...s, [item.key]: e.target.checked }))}
                  className="mt-1 w-4 h-4 accent-[#0D8A7E] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Preferences
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Roles & Permissions */}
      {activeTab === 'rbac' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#0F223A]">Admin</h3>
                <StatusBadge status="Full Access" tone="success" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Complete visibility across all clients, policies, finance, commissions, reports, audit logs, and system configuration.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#0F223A]">Staff</h3>
                <StatusBadge status="Assigned Scope" tone="info" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Restricted strictly to assigned clients, policies, renewals, claims, and documents. Blocked from Finance, Reports, and Audit Logs.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-[#0F223A]">Client</h3>
                <StatusBadge status="Self-Service Only" tone="purple" />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Read-only access to own policies, family coverage, and renewals; permitted to edit basic contact details, upload requested KYC/claim files, and raise claim requests.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#0F223A]">Enforced Role-Based Access Control Matrix</h3>
              <p className="text-xs text-slate-500">Enforced across navigation, route guards, data selectors, and CRUD mutations</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Admin</th>
                    <th className="px-4 py-3">Staff</th>
                    <th className="px-4 py-3">Client</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {RBAC_MATRIX_ROWS.map((row) => (
                    <tr key={row.module} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-[#0F223A]">{row.module}</td>
                      <td className="px-4 py-3 text-emerald-700 text-xs font-medium">{row.admin}</td>
                      <td className="px-4 py-3 text-slate-700 text-xs">{row.staff}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{row.client}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Audit Logs & Demo Reset */}
      {activeTab === 'audit' && (
        <div className="space-y-5">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search audit events, actors, descriptions..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
                />
              </div>
              <select
                value={auditModule}
                onChange={(e) => setAuditModule(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-700"
              >
                <option value="All">All Modules</option>
                <option value="Clients">Clients</option>
                <option value="Policies">Policies</option>
                <option value="Renewals">Renewals</option>
                <option value="Claims">Claims</option>
                <option value="Documents">Documents</option>
                <option value="Finance">Finance</option>
                <option value="Settings">Settings</option>
                <option value="Auth">Auth</option>
              </select>
              <select
                value={auditRole}
                onChange={(e) => setAuditRole(e.target.value)}
                className="px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-700"
              >
                <option value="All">All Roles</option>
                <option value="admin">Admin</option>
                <option value="staff">Staff</option>
                <option value="client">Client</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleExportAuditLogs}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#0F223A]"
            >
              <Download className="w-4 h-4 text-[#0D8A7E]" />
              Export Logs
            </button>
          </div>

          {/* Audit Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                  <tr>
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs font-mono text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-[#0F223A]">{log.actorName}</span>
                        <span className="ml-2 text-[11px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {log.actorRole}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={log.module} tone="info" />
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0F223A]">{log.title}</td>
                      <td className="px-4 py-3 text-slate-600">{log.description}</td>
                    </tr>
                  ))}
                  {filteredAuditLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                        No audit entries match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Demo Data Reset Card */}
          <div className="bg-white rounded-2xl border border-red-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F223A]">Reset Prototype Demo Data</h3>
                <p className="text-xs text-slate-600 mt-0.5 max-w-xl">
                  Clears all browser <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">localStorage</code> edits and restores the original seeded JSON dataset (clients, policies, renewals, claims, documents, finance, and audit logs).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium shrink-0 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
        title="Restore Original Demo Data?"
        description="All local changes made during this demo session (new clients, renewals, claims, uploads, and settings) will be cleared and reset to the initial JSON seed files."
        confirmLabel="Yes, Reset Demo Data"
        variant="danger"
      />
    </div>
  );
};
