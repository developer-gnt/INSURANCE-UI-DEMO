import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Shield,
  UsersRound,
  RefreshCw,
  ClipboardList,
  FolderOpen,
  MessageSquare,
  History,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { AccessDeniedPage } from '../shared/AccessDeniedPage';
import { formatINR, formatShortDate } from '../../utils/formatters';

type TabKey = 'overview' | 'family' | 'policies' | 'renewals' | 'claims' | 'documents' | 'communications' | 'activity';

export const ClientDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    db,
    visibleClients,
    canAccessClient,
    getInsurerName,
    getProductName,
    getStaffName,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  // If navigated directly to /clients/:id, enforce RBAC!
  const requestedExistsInDb = id ? db.clients.some((c) => c.id === id) : false;
  if (id && requestedExistsInDb && !canAccessClient(id)) {
    return (
      <AccessDeniedPage reason="You do not have permission to view this client's records because this client is assigned to another advisor." />
    );
  }

  const [selectedClientId, setSelectedClientId] = useState<string>(
    id && canAccessClient(id) ? id : visibleClients[0]?.id || ''
  );
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const activeId = id && canAccessClient(id) ? id : selectedClientId;
  const client = visibleClients.find((c) => c.id === activeId) || visibleClients[0];

  const related = useMemo(() => {
    if (!client) return null;
    const family = db.familyMembers.filter(
      (f) => f.primaryClientId === client.id || f.familyGroupId === client.familyGroupId
    );
    const policies = db.policies.filter(
      (p) =>
        p.clientId === client.id ||
        p.coveredMembers.some((m) => m.memberName.toLowerCase() === client.name.toLowerCase())
    );
    const renewals = db.renewals.filter((r) => r.clientId === client.id);
    const claims = db.claims.filter((c) => c.clientId === client.id);
    const documents = db.documents.filter((d) => d.clientId === client.id);
    const communications = db.communications.filter((cm) => cm.clientId === client.id);
    const activities = db.activities.filter((a) => a.clientId === client.id);
    return { family, policies, renewals, claims, documents, communications, activities };
  }, [client, db]);

  if (!client || !related) {
    return (
      <EmptyState
        icon={<User className="w-6 h-6" />}
        title="No accessible client selected"
        description="Select or create a client to view their 360-degree profile."
      />
    );
  }

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Profile & Contact' },
    { key: 'family', label: 'Family', count: related.family.length },
    { key: 'policies', label: 'Policies', count: related.policies.length },
    { key: 'renewals', label: 'Renewals', count: related.renewals.length },
    { key: 'claims', label: 'Claims', count: related.claims.length },
    { key: 'documents', label: 'Documents', count: related.documents.length },
    { key: 'communications', label: 'Communications', count: related.communications.length },
    { key: 'activity', label: 'Activity', count: related.activities.length },
  ];

  return (
    <div>
      <PageHeader
        title="Client 360° Details"
        subtitle="Consolidated profile, family relationships, policies, renewals, claims, and documents."
        breadcrumbs={[
          { label: 'Dashboard', to: `${basePrefix}/dashboard` },
          { label: isAdmin ? 'Clients' : 'My Clients', to: `${basePrefix}/clients` },
          { label: client.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="client-switcher" className="text-xs font-medium text-slate-500">
              Select Client:
            </label>
            <select
              id="client-switcher"
              value={client.id}
              onChange={(e) => {
                setSelectedClientId(e.target.value);
                navigate(`${basePrefix}/clients/${e.target.value}`);
              }}
              className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-[#0F223A] focus:border-[#0D8A7E] outline-none"
            >
              {visibleClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.clientCode})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Client Hero Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#06363D] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
            {client.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-[#0F223A]">{client.name}</h2>
              <span className="font-mono text-xs text-slate-500">{client.clientCode}</span>
              <StatusBadge status={client.status} />
              <StatusBadge status={`KYC: ${client.kycStatus}`} tone={client.kycStatus === 'Verified' ? 'success' : 'warning'} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0D8A7E]" />
                {client.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#0D8A7E]" />
                {client.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0D8A7E]" />
                {client.city}, {client.state}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6 shrink-0">
          <div>
            <p className="text-xs text-slate-500">Policies</p>
            <p className="text-lg font-bold text-[#0F223A] tabular-nums">{related.policies.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Annual Premium</p>
            <p className="text-lg font-bold text-[#0D8A7E] tabular-nums">
              {formatINR(related.policies.reduce((s, p) => s + p.totalPremium, 0))}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Advisor</p>
            <p className="text-sm font-semibold text-[#0F223A] mt-0.5">{getStaffName(client.assignedStaffId)}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === t.key
                ? 'bg-[#0D8A7E] text-white'
                : 'bg-white border border-slate-200/80 text-slate-600 hover:text-[#0F223A]'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' && <span className="ml-1.5 opacity-80">({t.count})</span>}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-sm font-bold text-[#0F223A] mb-4">Personal & Identity Information</h3>
            <dl className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Date of Birth</dt>
                <dd className="font-medium text-[#0F223A] tabular-nums">{formatShortDate(client.dob)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Gender</dt>
                <dd className="font-medium text-[#0F223A]">{client.gender}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">PAN Number</dt>
                <dd className="font-mono font-medium text-[#0F223A]">{client.panNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Aadhaar (Masked)</dt>
                <dd className="font-mono font-medium text-[#0F223A]">{client.aadhaarMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Preferred Language</dt>
                <dd className="font-medium text-[#0F223A]">{client.preferredLanguage}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Referral Source</dt>
                <dd className="font-medium text-[#0F223A]">{client.referralSource}</dd>
              </div>
            </dl>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6">
            <h3 className="text-sm font-bold text-[#0F223A] mb-4">Address & Advisory Notes</h3>
            <dl className="space-y-3.5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Residential Address</dt>
                <dd className="font-medium text-[#0F223A]">
                  {client.address}, {client.city}, {client.state} — {client.pincode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">WhatsApp Number</dt>
                <dd className="font-medium text-[#0F223A] tabular-nums">{client.whatsappNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Advisor Notes</dt>
                <dd className="text-slate-600 leading-relaxed">{client.notes || 'No notes recorded.'}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === 'family' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2">
              <UsersRound className="w-4 h-4 text-[#0D8A7E]" />
              Linked Family Members ({related.family.length})
            </h3>
            <button
              type="button"
              onClick={() => navigate(`${basePrefix}/family`)}
              className="text-xs font-semibold text-[#0D8A7E] hover:text-[#0A6E65]"
            >
              Manage Family
            </button>
          </div>
          {related.family.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No family members linked yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {related.family.map((m) => (
                <div key={m.id} className="p-4 rounded-xl border border-slate-200/80 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F223A]">{m.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.relationship} · DOB {formatShortDate(m.dob)} · {m.gender}
                    </p>
                    {m.medicalNotes && <p className="text-xs text-slate-600 mt-1.5">{m.medicalNotes}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <StatusBadge status={m.kycStatus} />
                    {m.isPrimaryClient && <StatusBadge status="Primary Client" tone="info" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'policies' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-[#0D8A7E]" />
            Policies Held & Covered Under ({related.policies.length})
          </h3>
          <div className="space-y-3">
            {related.policies.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate(`${basePrefix}/policies/${p.id}`)}
                className="p-4 rounded-xl border border-slate-200/80 hover:border-[#0D8A7E] cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F223A]">{p.policyNumber}</span>
                    <StatusBadge status={p.category} tone="info" />
                    <StatusBadge status={p.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {getInsurerName(p.insurerId)} · {getProductName(p.productId)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Role: {p.clientId === client.id ? 'Policyholder' : 'Covered Dependent'} · Expires {formatShortDate(p.expiryDate)}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-sm font-bold text-[#0F223A] tabular-nums">{formatINR(p.totalPremium)}/yr</p>
                  <p className="text-xs text-slate-500 tabular-nums">SI: {formatINR(p.sumInsured)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'renewals' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <RefreshCw className="w-4 h-4 text-[#0D8A7E]" />
            Renewal Tracker ({related.renewals.length})
          </h3>
          {related.renewals.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No renewal records for this client.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {related.renewals.map((r) => (
                <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0F223A]">
                      {r.policyNumber} · {r.category}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{r.followUpNotes}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs text-slate-600 tabular-nums">Due {formatShortDate(r.expiryDate)}</span>
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'claims' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <ClipboardList className="w-4 h-4 text-[#0D8A7E]" />
            Claims History ({related.claims.length})
          </h3>
          {related.claims.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No claims recorded for this client.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {related.claims.map((cl) => (
                <div key={cl.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0F223A]">
                      {cl.claimNumber} · {cl.claimType} ({cl.hospitalOrProvider})
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{cl.followUpNotes}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-[#0F223A] tabular-nums">{formatINR(cl.claimedAmount)}</span>
                    <StatusBadge status={cl.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <FolderOpen className="w-4 h-4 text-[#0D8A7E]" />
            KYC & Policy Documents ({related.documents.length})
          </h3>
          {related.documents.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No documents uploaded for this client.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {related.documents.map((doc) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F223A]">{doc.title}</p>
                    <p className="text-xs text-slate-500">
                      {doc.category} · {doc.fileName} · v{doc.version} · {doc.uploadedAt}
                    </p>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'communications' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <MessageSquare className="w-4 h-4 text-[#0D8A7E]" />
            Communication History ({related.communications.length})
          </h3>
          {related.communications.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No communications logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {related.communications.map((cm) => (
                <div key={cm.id} className="py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0F223A]">{cm.subject}</p>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={cm.channel} tone="info" />
                      <StatusBadge status={cm.followUpStatus} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{cm.summary}</p>
                  <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                    {cm.dateTime} · Language: {cm.language} · Logged by {getStaffName(cm.loggedByStaffId)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <h3 className="text-sm font-bold text-[#0F223A] flex items-center gap-2 mb-4">
            <History className="w-4 h-4 text-[#0D8A7E]" />
            Activity History ({related.activities.length})
          </h3>
          {related.activities.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No activity events recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {related.activities.map((a) => (
                <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F223A]">{a.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{a.description}</p>
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap tabular-nums">{a.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
