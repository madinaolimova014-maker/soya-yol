import React, { useState } from 'react';
import { Lock, ShieldCheck, UserPlus, X } from 'lucide-react';
import {
  ADMIN_EMAIL,
  AuthSession,
  hasAdminPasswordConfigured,
  normalizeEmail,
  registerCustomer,
  setAdminPassword,
  verifyAdminLogin,
} from '../utils/authStore';

interface AuthModalProps {
  initialTab?: 'login' | 'signup';
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthModal({ initialTab = 'login', onClose, onAuthenticated }: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(() =>
    hasAdminPasswordConfigured()
  );

  // Admin login / first-run setup fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Customer passwordless signup fields
  const [custName, setCustName] = useState('');
  const [custEmail, setCustEmail] = useState('');

  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const handleTabChange = (next: 'login' | 'signup') => {
    setTab(next);
    setError('');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const normalized = normalizeEmail(loginEmail);
      if (normalized !== ADMIN_EMAIL) {
        setError('Kirish faqat admin akkaunti uchun ruxsat etilgan.');
        return;
      }

      if (!adminConfigured) {
        if (loginPassword.trim().length < 4) {
          setError('Admin paroli kamida 4 ta belgidan iborat bo‘lsin.');
          return;
        }
        if (loginPassword !== confirmPassword) {
          setError('Kiritilgan parollar bir xil emas.');
          return;
        }
        const saved = await setAdminPassword(loginPassword);
        if (!saved.ok) {
          setError(saved.error || 'Parolni saqlashda xatolik.');
          return;
        }
        setAdminConfigured(true);
        onAuthenticated({ role: 'admin', name: 'Admin', email: ADMIN_EMAIL });
        return;
      }

      const result = await verifyAdminLogin(loginEmail, loginPassword);
      if (!result.ok) {
        setError(result.error || 'Email yoki parol noto‘g‘ri.');
        return;
      }
      onAuthenticated({ role: 'admin', name: 'Admin', email: ADMIN_EMAIL });
    } finally {
      setBusy(false);
    }
  };

  const handleCustomerSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = registerCustomer(custName, custEmail);
    if (!result.ok || !result.customer) {
      setError(result.error || 'Ma’lumotlarni tekshiring.');
      return;
    }
    onAuthenticated({
      role: 'customer',
      name: result.customer.name,
      email: result.customer.email,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d1714]/45 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#e0e5de] rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-lg font-bold text-[#14201c]"
            >
              {tab === 'login' ? 'Admin kirishi' : 'Ro‘yxatdan o‘tish'}
            </h2>
            <p className="text-xs text-[#5d6b65] mt-1">
              {tab === 'login'
                ? 'Boshqaruv va analytics paneli faqat egasi uchun.'
                : 'Xaridorlar uchun — parolsiz, bir zumda.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5e6b66] hover:bg-[#f2f4f0] hover:text-[#14201c] cursor-pointer"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="px-6 pb-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#f2f4f0] rounded-xl">
            <button
              type="button"
              onClick={() => handleTabChange('login')}
              className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'bg-white text-[#14201c] shadow-sm'
                  : 'text-[#5b6963] hover:text-[#14201c]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Kirish
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('signup')}
              className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'signup'
                  ? 'bg-white text-[#14201c] shadow-sm'
                  : 'text-[#5b6963] hover:text-[#14201c]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Ro‘yxatdan o‘tish
            </button>
          </div>
        </div>

        {/* Forms */}
        <div className="px-6 pb-6">
          {tab === 'login' ? (
            <form onSubmit={handleAdminSubmit} className="space-y-3.5">
              {!adminConfigured && (
                <div className="rounded-xl bg-[#f0f7f4] border border-[#cce4da] px-3.5 py-2.5 text-xs text-[#22473b] leading-relaxed flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0d6e52] shrink-0 mt-0.5" />
                  <span>
                    Birinchi marta kirish: admin parolini o‘rnating.
                  </span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Email manzilingiz"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm text-[#14201c] outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                >
                  {adminConfigured ? 'Parol' : 'Yangi parol'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete={adminConfigured ? 'current-password' : 'new-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Parol"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm text-[#14201c] outline-none transition-colors"
                />
              </div>

              {!adminConfigured && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                  >
                    Parolni tasdiqlang
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm text-[#14201c] outline-none transition-colors"
                  />
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-xl bg-[#0d6e52] hover:bg-[#09553f] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {busy
                  ? 'Tekshirilmoqda...'
                  : adminConfigured
                    ? 'Admin panelga kirish'
                    : 'Parolni saqlash va kirish'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCustomerSignup} className="space-y-3.5">
              <div>
                <label
                  htmlFor="cust-name"
                  className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                >
                  Ismingiz
                </label>
                <input
                  id="cust-name"
                  type="text"
                  required
                  maxLength={60}
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="Masalan, Dilshod"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm text-[#14201c] outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-email"
                  className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                >
                  Email manzilingiz
                </label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  maxLength={120}
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="ism@gmail.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm text-[#14201c] outline-none transition-colors"
                />
              </div>

              <p className="text-[11px] text-[#606e68]">
                Parol shart emas — istalgan xaridor tezda ro‘yxatdan o‘tishi mumkin.
              </p>

              {error && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#14201c] hover:bg-[#233630] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Ro‘yxatdan o‘tish
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
