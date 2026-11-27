import React, { useState } from 'react';
import { Save, Shield, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatusBadge } from '../../components/common/UIPrimitives';
import { getWorkspaceLabel } from '../../config/permissions';

export const ProfileSettingsPage: React.FC = () => {
  const { user, updateProfileAccount } = useAuth();
  const { showToast } = useCRM();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [title, setTitle] = useState(user?.title || '');
  const [language, setLanguage] = useState<'English' | 'Hindi'>(user?.language || 'English');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  if (!user) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name is required.', 'error');
      return;
    }
    updateProfileAccount({ name: name.trim(), phone: phone.trim(), title: title.trim(), language });
    showToast('Account profile updated.');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    updateProfileAccount({ password: newPassword });
    setNewPassword('');
    setConfirmPassword('');
    showToast('Demo account password updated.');
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Profile & Account Settings"
        subtitle="Manage your workspace account details, working language, and demo credentials."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Account Overview Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-[#06363D] text-white font-display font-bold text-2xl flex items-center justify-center mb-4">
            {user.avatarInitials}
          </div>
          <h2 className="text-lg font-bold text-[#0F223A]">{user.name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
          <div className="mt-3">
            <StatusBadge status={getWorkspaceLabel(user.role)} tone="success" />
          </div>
          <div className="w-full mt-6 pt-5 border-t border-slate-100 text-left space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Assigned Role</span>
              <span className="font-semibold text-[#0F223A] capitalize">{user.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Language</span>
              <span className="font-semibold text-[#0F223A]">{user.language}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Session Storage</span>
              <span className="font-semibold text-slate-700">Local Demo</span>
            </div>
          </div>
        </div>

        {/* Editable Forms */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Shield className="w-4 h-4 text-[#0D8A7E]" />
              <h3 className="text-base font-bold text-[#0F223A]">Personal Details</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email (Read-only)</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Working Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'English' | 'Hindi')}
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none bg-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi (हिंदी)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Role Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-semibold transition-colors"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </form>

          <form onSubmit={handleUpdatePassword} className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <KeyRound className="w-4 h-4 text-[#0D8A7E]" />
              <h3 className="text-base font-bold text-[#0F223A]">Update Demo Password</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl border border-[#0D8A7E] text-[#0D8A7E] hover:bg-[#EDF9F4] text-sm font-semibold transition-colors"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
