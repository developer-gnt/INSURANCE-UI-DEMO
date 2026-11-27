import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getHomePathForRole } from '../../config/permissions';
import { BrandLogo } from '../../components/layout/BrandLogo';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@insadv.in', pass: '112233', desc: 'Full business & agency workspace' },
  { role: 'Staff', email: 'staff@insadv.in', pass: '112233', desc: 'Priya Mehta — Assigned operations' },
  { role: 'Client', email: 'client@insadv.in', pass: '112233', desc: 'Rahul Sharma — Policyholder portal' },
];

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@insadv.in');
  const [password, setPassword] = useState('112233');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getHomePathForRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    const result = await login(email, password, rememberMe);
    setSubmitting(false);
    if (result.success && result.user) {
      navigate(getHomePathForRole(result.user.role), { replace: true });
    } else {
      setError(result.error || 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FA]">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] bg-gradient-to-br from-[#06363D] via-[#052D34] to-[#042127] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-24 w-96 h-96 rounded-full bg-[#0D8A7E]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-24 -left-24 w-72 h-72 rounded-full bg-[#14B8A6]/10 blur-3xl"
        />

        <div className="relative z-10">
          <BrandLogo workspaceLabel="Business Management System" />
        </div>

        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold tracking-wider text-[#6EE7B7] uppercase mb-3">
            Centralized Advisory Operations
          </p>
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight text-white">
            Every client, family, policy, and renewal in one reliable workspace.
          </h1>
          <p className="text-sm text-[#B8D7D6] mt-4 leading-relaxed">
            Built for Indian insurance advisors managing multi-insurer portfolios across HDFC ERGO, LIC,
            Niva Bupa, and Care Health — with renewal comparison, claims tracking, KYC documents, and
            role-based governance.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="text-xl font-bold text-white tabular-nums">3 Roles</p>
              <p className="text-xs text-[#9CC6C5] mt-0.5">Admin · Staff · Client</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white tabular-nums">PERN</p>
              <p className="text-xs text-[#9CC6C5] mt-0.5">Target Architecture</p>
            </div>
            <div>
              <p className="text-xl font-bold text-white tabular-nums">EN / HI</p>
              <p className="text-xs text-[#9CC6C5] mt-0.5">Bilingual Ready</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#8BB6B5]">
          Interactive Frontend Prototype · Demo Authentication Only (Local JSON + Browser Storage)
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <BrandLogo workspaceLabel="Business Management System" darkText />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-[#0F223A]">Sign in to your workspace</h2>
              <p className="text-sm text-slate-500 mt-1">
                Access your role-based dashboard with a demo account.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@insadv.in"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-4 text-sm rounded-xl border border-slate-200 bg-white text-[#0F223A] focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/15 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#0D8A7E] hover:text-[#0A6E65]"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="w-full h-11 pl-10 pr-11 text-sm rounded-xl border border-slate-200 bg-white text-[#0F223A] focus:border-[#0D8A7E] focus:ring-2 focus:ring-[#0D8A7E]/15 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#0D8A7E] focus:ring-[#0D8A7E]"
                />
                Remember my demo session on this browser
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Quick Demo Account Switcher */}
            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-3">
                <UserCheck className="w-4 h-4 text-[#0D8A7E]" />
                Demo Credentials (Click to auto-fill)
              </div>
              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                      setError(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                      email === acc.email
                        ? 'border-[#0D8A7E] bg-[#EDF9F4]/60'
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0F223A]">
                        {acc.role} <span className="font-normal text-slate-500">· {acc.desc}</span>
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {acc.email} / {acc.pass}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0D8A7E] shrink-0">Use</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D8A7E] shrink-0" />
            Demonstration authentication only — not for production credentials.
          </p>
        </div>
      </div>
    </div>
  );
};
