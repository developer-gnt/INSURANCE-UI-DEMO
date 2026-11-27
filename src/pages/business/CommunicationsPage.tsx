import React, { useState, useMemo } from 'react';
import { Plus, Search, MessageSquare, Mail, PhoneCall } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { CommunicationChannel, CommunicationRecord } from '../../types';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { Modal } from '../../components/common/Modal';

export const CommunicationsPage: React.FC = () => {
  const { user } = useAuth();
  const {
    visibleClients,
    visiblePolicies,
    visibleCommunications,
    getClientName,
    getStaffName,
    addCommunication,
  } = useCRM();

  const isAdmin = user?.role === 'admin';
  const basePrefix = isAdmin ? '/admin' : '/staff';

  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    clientId: visibleClients[0]?.id || '',
    policyId: '',
    channel: 'WhatsApp' as CommunicationChannel,
    direction: 'Outbound' as 'Outbound' | 'Inbound',
    subject: '',
    summary: '',
    language: 'English' as 'English' | 'Hindi',
    followUpStatus: 'Completed' as CommunicationRecord['followUpStatus'],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleCommunications.filter((c) => {
      if (channelFilter !== 'All' && c.channel !== channelFilter) return false;
      if (
        q &&
        !c.subject.toLowerCase().includes(q) &&
        !c.summary.toLowerCase().includes(q) &&
        !getClientName(c.clientId).toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visibleCommunications, channelFilter, search, getClientName]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId || !form.subject.trim() || !form.summary.trim()) return;
    addCommunication({
      ...form,
      policyId: form.policyId || undefined,
      loggedByStaffId: user?.staffId || 'staff-1',
      isSimulatedExternal: form.channel === 'WhatsApp' || form.channel === 'Email',
    });
    setModalOpen(false);
    setForm({ ...form, subject: '', summary: '' });
  };

  const getChannelIcon = (ch: CommunicationChannel) => {
    if (ch === 'WhatsApp') return <MessageSquare className="w-4 h-4 text-emerald-600" />;
    if (ch === 'Email') return <Mail className="w-4 h-4 text-sky-600" />;
    return <PhoneCall className="w-4 h-4 text-amber-600" />;
  };

  return (
    <div>
      <PageHeader
        title="Communications"
        subtitle="Log WhatsApp reminders, emails, and bilingual client call notes linked to client and policy records."
        breadcrumbs={[{ label: 'Dashboard', to: `${basePrefix}/dashboard` }, { label: 'Communications' }]}
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Log Communication
          </button>
        }
      />

      <div className="mb-4 px-4 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600">
        <strong>Simulation Notice:</strong> WhatsApp and Email entries in this prototype are logged locally for
        demonstration. No external WhatsApp or SMTP provider is connected.
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {['All', 'WhatsApp', 'Email', 'Call Note'].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                channelFilter === ch ? 'bg-[#0D8A7E] text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, subject, summary..."
            className="h-10 pl-9 pr-3 text-sm rounded-xl border border-slate-200 outline-none w-full sm:w-64"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No communication records found.</div>
        ) : (
          filtered.map((cm) => (
            <div key={cm.id} className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-slate-50/70 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                {getChannelIcon(cm.channel)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F223A]">{cm.subject}</h3>
                    <StatusBadge status={cm.channel} tone="info" />
                    <StatusBadge status={cm.followUpStatus} />
                    {cm.isSimulatedExternal && (
                      <span className="text-[11px] font-medium text-slate-500">· Simulated Dispatch</span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">{cm.dateTime}</span>
                </div>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{cm.summary}</p>
                <p className="text-xs text-slate-500 mt-2">
                  Client: <strong className="text-[#0F223A]">{getClientName(cm.clientId)}</strong> · {cm.direction} ·
                  Language: {cm.language} · Logged by {getStaffName(cm.loggedByStaffId)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Client Communication"
        subtitle="Record call notes or simulate bilingual WhatsApp / Email renewal messages."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Client *</label>
              <select
                required
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                {visibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Channel</label>
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value as CommunicationChannel })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="WhatsApp">WhatsApp (Simulated)</option>
                <option value="Email">Email (Simulated)</option>
                <option value="Call Note">Call Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Policy (Optional)</label>
              <select
                value={form.policyId}
                onChange={(e) => setForm({ ...form, policyId: e.target.value })}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white outline-none"
              >
                <option value="">General</option>
                {visiblePolicies
                  .filter((p) => !form.clientId || p.clientId === form.clientId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.policyNumber} ({p.category})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Language & Status</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value as 'English' | 'Hindi' })}
                  className="h-10 px-2 text-xs rounded-xl border border-slate-200 bg-white outline-none"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                </select>
                <select
                  value={form.followUpStatus}
                  onChange={(e) =>
                    setForm({ ...form, followUpStatus: e.target.value as CommunicationRecord['followUpStatus'] })
                  }
                  className="h-10 px-2 text-xs rounded-xl border border-slate-200 bg-white outline-none"
                >
                  <option value="Completed">Completed</option>
                  <option value="Follow-up Needed">Follow-up Needed</option>
                  <option value="No Response">No Response</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g., 15-Day Renewal Reminder — POL-20481"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Interaction Summary *</label>
            <textarea
              rows={3}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full p-3 text-sm rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-600"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0D8A7E] text-white text-sm font-semibold">
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
