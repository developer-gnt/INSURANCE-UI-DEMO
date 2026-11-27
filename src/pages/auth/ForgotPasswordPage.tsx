import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../../components/layout/BrandLogo';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FA] p-6">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6">
          <BrandLogo workspaceLabel="Account Recovery" darkText />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
          {!sent ? (
            <>
              <h1 className="text-xl font-bold text-[#0F223A]">Forgot your password?</h1>
              <p className="text-sm text-slate-500 mt-1">
                Enter your registered account email to proceed to the demo password reset screen.
              </p>

              {error && (
                <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="fp-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Account Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="fp-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@insadv.in"
                      className="w-full h-11 pl-10 pr-4 text-sm rounded-xl border border-slate-200 focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/15 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white font-semibold text-sm transition-colors"
                >
                  Send Simulated Reset Link
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#0F223A]">Reset flow ready (Simulated)</h2>
              <p className="text-sm text-slate-600 mt-1.5">
                In this frontend prototype, no real email is transmitted. Click below to continue to the
                Reset Password screen for <strong className="text-[#0F223A]">{email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => navigate(`/reset-password?email=${encodeURIComponent(email)}`)}
                className="mt-5 w-full h-11 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                Continue to Reset Password
                <ArrowRight className="w-4 h-4" />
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
