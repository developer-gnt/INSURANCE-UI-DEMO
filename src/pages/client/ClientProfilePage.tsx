import React, { useEffect, useState } from 'react';
import { User, ShieldCheck, Lock, Save, Info, Phone, MapPin, Globe } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { formatShortDate } from '../../utils/formatters';

export const ClientProfilePage: React.FC = () => {
  const { visibleClients, updateClient, getStaffName } = useCRM();
  const client = visibleClients[0];

  const [phone, setPhone] = useState(client?.phone || '');
  const [whatsappNumber, setWhatsappNumber] = useState(client?.whatsappNumber || '');
  const [address, setAddress] = useState(client?.address || '');
  const [city, setCity] = useState(client?.city || '');
  const [stateName, setStateName] = useState(client?.state || '');
  const [pincode, setPincode] = useState(client?.pincode || '');
  const [preferredLanguage, setPreferredLanguage] = useState<'English' | 'Hindi'>(
    client?.preferredLanguage || 'English'
  );

  useEffect(() => {
    if (!client) return;
    setPhone(client.phone);
    setWhatsappNumber(client.whatsappNumber);
    setAddress(client.address);
    setCity(client.city);
    setStateName(client.state);
    setPincode(client.pincode);
    setPreferredLanguage(client.preferredLanguage);
  }, [client]);

  if (!client) {
    return (
      <EmptyState
        icon={<User className="w-6 h-6" />}
        title="Profile not found"
        description="Your client record could not be loaded for this session."
      />
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateClient(client.id, {
      phone: phone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      preferredLanguage,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Review your verified KYC details and keep your contact preferences up to date"
        breadcrumbs={[{ label: 'Client Portal', to: '/client/dashboard' }, { label: 'My Profile' }]}
      />

      <div className="p-4 rounded-2xl bg-[#EEF6FC] border border-[#D6E8F9] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#1D74D2] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          <strong>Client Portal Preview:</strong> You can update your contact numbers, residential address, and preferred communication language below. Identity and KYC fields (PAN, Aadhaar, Date of Birth) are locked for compliance and can only be updated by your assigned advisor ({getStaffName(client.assignedStaffId)}).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Protected KYC & Identity Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#0D8A7E] text-white font-bold text-lg flex items-center justify-center">
                {client.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F223A]">{client.name}</h2>
                <p className="text-xs font-mono text-slate-500">{client.clientCode}</p>
              </div>
            </div>
            <StatusBadge status={client.kycStatus} />
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Registered Email
              </span>
              <span className="font-medium text-[#0F223A]">{client.email}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Date of Birth
              </span>
              <span className="font-medium text-[#0F223A]">{formatShortDate(client.dob)}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                PAN Number
              </span>
              <span className="font-mono font-medium text-[#0F223A]">{client.panNumber}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Aadhaar (Masked)
              </span>
              <span className="font-mono font-medium text-[#0F223A]">{client.aadhaarMasked}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0D8A7E]" />
                Assigned Advisor
              </span>
              <span className="font-medium text-[#0D8A7E]">{getStaffName(client.assignedStaffId)}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-500">Account Status</span>
              <StatusBadge status={client.status} />
            </div>
          </div>
        </div>

        {/* Editable Contact & Preferences Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-[#0F223A]">Editable Contact & Address Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes are reflected immediately across your advisor&apos;s CRM profile.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0D8A7E]" />
                Mobile Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                WhatsApp Number
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0D8A7E]" />
                Street Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">PIN Code</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0D8A7E]/20 focus:border-[#0D8A7E]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                <Globe className="w-3.5 h-3.5 text-[#0D8A7E]" />
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as 'English' | 'Hindi')}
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              Save Contact Details
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
