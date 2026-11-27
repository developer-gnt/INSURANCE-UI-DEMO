import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../../components/layout/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export const ResetPasswordPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { resetPasswordByEmail } = useAuth();

  const [email, setEmail] = useState(params.get('email') || 'staff@insadv.in');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const res = resetPasswordByEmail(email, newPassword);
    if (!res.success) {
      setError(res.error || 'Could not reset password.');
      return;
    }
    setDone(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FA] p-6">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6">
          <BrandLogo workspaceLabel="Reset Password" darkText />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
          {!done ? (
            <>
              <h1 className="text-xl font-bold text-[#0F223A]">Create a new password</h1>
              <p className="text-sm text-slate-500 mt-1">
                Updates the demo account password in local browser storage.
              </p>

              {error && (
                <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Demo Account Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full h-11 pl-10 pr-4 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-11 pl-10 pr-4 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white font-semibold text-sm transition-colors"
                >
                  Update Demo Password
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#0F223A]">Password updated</h2>
              <p className="text-sm text-slate-600 mt-1">
                You can now sign in to <strong>{email}</strong> using your new password.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="mt-5 w-full h-11 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white font-semibold text-sm transition-colors"
              >
                Return to Sign In
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0D8A7E]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
