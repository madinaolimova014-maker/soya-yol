import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  LogOut,
  Search,
  Settings,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  AnalyticsSnapshot,
  CustomerAccount,
  deleteCustomer,
  loadAnalytics,
  loadCustomers,
  resetAnalytics,
  setAdminPassword,
} from '../utils/authStore';

interface AdminPanelProps {
  onClose: () => void;
  onLogout: () => void;
}

function formatDateShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('uz-UZ', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

/** Escape CSV cell and guard against spreadsheet formula injection */
function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function AdminPanel({ onClose, onLogout }: AdminPanelProps) {
  const [tab, setTab] = useState<'analytics' | 'customers' | 'settings'>('analytics');
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot>(() => loadAnalytics());
  const [customers, setCustomers] = useState<CustomerAccount[]>(() => loadCustomers());
  const [query, setQuery] = useState('');

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }, [customers, query]);

  const totalChoices = analytics.shadedChoices + analytics.fastestChoices;
  const shadedPct = totalChoices > 0 ? Math.round((analytics.shadedChoices / totalChoices) * 100) : 0;
  const totalMode = analytics.walkChoices + analytics.bikeChoices;
  const walkPct = totalMode > 0 ? Math.round((analytics.walkChoices / totalMode) * 100) : 0;

  const topRoutes = useMemo(
    () =>
      Object.entries(analytics.routeCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [analytics.routeCounts]
  );

  const topSpots = useMemo(
    () =>
      Object.entries(analytics.spotCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [analytics.spotCounts]
  );

  const handleDeleteCustomer = (id: string) => {
    setCustomers(deleteCustomer(id));
  };

  const handleExportCsv = () => {
    const header = ['Ism', 'Email', 'Ro‘yxatdan o‘tgan sana'].map(escapeCsvCell).join(',');
    const rows = customers.map((c) =>
      [c.name, c.email, c.createdAt].map(escapeCsvCell).join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'soya-yol-xaridorlar.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleResetAnalytics = () => {
    setAnalytics(resetAnalytics());
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg(null);
    if (newPassword.trim().length < 4) {
      setSettingsMsg({ type: 'err', text: 'Parol kamida 4 ta belgidan iborat bo‘lsin.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setSettingsMsg({ type: 'err', text: 'Parollar bir xil emas.' });
      return;
    }
    const res = await setAdminPassword(newPassword);
    if (!res.ok) {
      setSettingsMsg({ type: 'err', text: res.error || 'Saqlashda xatolik.' });
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setSettingsMsg({ type: 'ok', text: 'Admin paroli muvaffaqiyatli yangilandi.' });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d1714]/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-white border border-[#dfe5dd] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-panel-title"
      >
        {/* Top bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#e8ece7] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="admin-panel-title"
              className="font-display text-lg font-bold text-[#14201c] truncate"
            >
              Admin panel · Soya Yo‘l
            </h2>
            <p className="text-xs text-[#5d6b65] truncate">{ADMIN_EMAIL}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="h-9 px-3 rounded-xl border border-[#dce2da] text-xs font-semibold text-[#3f4e48] hover:bg-[#f4f6f3] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Chiqish
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5e6b66] hover:bg-[#f2f4f0] hover:text-[#14201c] cursor-pointer"
              aria-label="Yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="px-5 sm:px-6 py-2.5 border-b border-[#eef1ec] bg-[#fafbfa] flex items-center gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setTab('analytics')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'analytics'
                ? 'bg-[#0d6e52] text-white'
                : 'text-[#4e5d57] hover:bg-[#ecefe9]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics
          </button>
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'customers'
                ? 'bg-[#0d6e52] text-white'
                : 'text-[#4e5d57] hover:bg-[#ecefe9]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Xaridorlar ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'settings'
                ? 'bg-[#0d6e52] text-white'
                : 'text-[#4e5d57] hover:bg-[#ecefe9]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Sozlamalar
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto panel-scroll p-5 sm:p-6">
          {tab === 'analytics' && (
            <div className="space-y-6">
              {/* KPI grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-[#e3e8e2] bg-[#f8faf8] p-4">
                  <div className="text-xs text-[#5d6b65]">Xaridorlar</div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#14201c] mt-1">
                    {customers.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e3e8e2] bg-[#f8faf8] p-4">
                  <div className="text-xs text-[#5d6b65]">Marshrut qidiruvlari</div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#14201c] mt-1">
                    {analytics.totalSearches}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e3e8e2] bg-[#f0f7f4] p-4">
                  <div className="text-xs text-[#2b5b4a]">Soyali yo‘l tanlovi</div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#0d6e52] mt-1">
                    {shadedPct}%
                  </div>
                </div>
                <div className="rounded-2xl border border-[#e3e8e2] bg-[#f8faf8] p-4">
                  <div className="text-xs text-[#5d6b65]">Salqin nuqtalar</div>
                  <div className="font-mono-tabular text-2xl font-bold text-[#14201c] mt-1">
                    {analytics.coolingSpotClicks}
                  </div>
                </div>
              </div>

              {/* Distribution bars */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#e3e8e2] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#14201c]">
                    <span>Soyali vs Tez yo‘l</span>
                    <span className="font-mono-tabular text-[#5d6b65]">
                      {analytics.shadedChoices} / {analytics.fastestChoices}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#f5e7cb] overflow-hidden flex">
                    <div
                      className="h-full bg-[#0d6e52] transition-[width] duration-200"
                      style={{ width: `${totalChoices > 0 ? shadedPct : 50}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5d6b65] tabular-nums">
                    <span className="text-[#0d6e52] font-medium">Soyali: {shadedPct}%</span>
                    <span className="text-[#b45309] font-medium">
                      Tez: {totalChoices > 0 ? 100 - shadedPct : 0}%
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e3e8e2] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#14201c]">
                    <span>Piyoda vs Velosiped</span>
                    <span className="font-mono-tabular text-[#5d6b65]">
                      {analytics.walkChoices} / {analytics.bikeChoices}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#e2e7e0] overflow-hidden flex">
                    <div
                      className="h-full bg-[#14201c] transition-[width] duration-200"
                      style={{ width: `${totalMode > 0 ? walkPct : 50}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5d6b65] tabular-nums">
                    <span className="font-medium text-[#14201c]">Piyoda: {walkPct}%</span>
                    <span className="font-medium">
                      Velosiped: {totalMode > 0 ? 100 - walkPct : 0}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Popular routes & cooling spots */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#e3e8e2] p-4">
                  <h3 className="text-xs font-semibold text-[#14201c] mb-3">
                    Eng ko‘p qidirilgan marshrutlar
                  </h3>
                  {topRoutes.length > 0 ? (
                    <div className="space-y-2">
                      {topRoutes.map(([label, count]) => (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-[#f0f3ee] last:border-b-0"
                        >
                          <span className="text-[#2f3f39] truncate">{label}</span>
                          <span className="font-mono-tabular font-semibold text-[#14201c] shrink-0">
                            {count}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6a7872]">
                      Hali marshrutlar qidirilmagan. Xaritada marshrut tanlang — natijalar shu yerda ko‘rinadi.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#e3e8e2] p-4">
                  <h3 className="text-xs font-semibold text-[#14201c] mb-3">
                    Ko‘p ochilgan salqin nuqtalar
                  </h3>
                  {topSpots.length > 0 ? (
                    <div className="space-y-2">
                      {topSpots.map(([name, count]) => (
                        <div
                          key={name}
                          className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-[#f0f3ee] last:border-b-0"
                        >
                          <span className="text-[#2f3f39] truncate">{name}</span>
                          <span className="font-mono-tabular font-semibold text-[#0d6e52] shrink-0">
                            {count}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#6a7872]">
                      Hali salqin nuqta tanlanmagan.
                    </p>
                  )}
                </div>
              </div>

              {/* Recent activity */}
              <div className="rounded-2xl border border-[#e3e8e2] p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-[#14201c]">Oxirgi harakatlar</h3>
                  <button
                    type="button"
                    onClick={handleResetAnalytics}
                    className="text-[11px] font-medium text-[#6b7772] hover:text-red-700 cursor-pointer"
                  >
                    Statistikani tozalash
                  </button>
                </div>
                {analytics.recentEvents.length > 0 ? (
                  <div className="divide-y divide-[#f0f3ee]">
                    {analytics.recentEvents.slice(0, 8).map((ev) => (
                      <div
                        key={ev.id}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#14201c]">{ev.label}</span>
                          <span className="mx-1.5 text-[#c2cbc4]" aria-hidden="true">·</span>
                          <span className="text-[#51605a] truncate">{ev.detail}</span>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#75837d] shrink-0">
                          {formatDateShort(ev.at)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6a7872]">Hozircha harakatlar yo‘q.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#75837d] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ism yoki email bo‘yicha qidirish"
                    className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-xs outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={customers.length === 0}
                  onClick={handleExportCsv}
                  className="h-10 px-3.5 rounded-xl border border-[#dce2da] bg-white hover:bg-[#f4f6f3] disabled:opacity-40 text-xs font-semibold text-[#14201c] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV yuklab olish
                </button>
              </div>

              {filteredCustomers.length > 0 ? (
                <div className="rounded-2xl border border-[#e3e8e2] overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#f7f9f6] border-b border-[#e8ece7] text-[#5d6b65]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Ism</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold">Sana</th>
                        <th className="py-3 px-4 font-semibold text-right">Amal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef1ec]">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id} className="hover:bg-[#fafbfa]">
                          <td className="py-3 px-4 font-medium text-[#14201c]">{c.name}</td>
                          <td className="py-3 px-4 text-[#4a5953]">{c.email}</td>
                          <td className="py-3 px-4 font-mono-tabular text-[#6d7b75] whitespace-nowrap">
                            {formatDateShort(c.createdAt)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(c.id)}
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#6d7b75] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                              aria-label="Xaridorni o‘chirish"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#e3e8e2] bg-[#f8faf8] p-8 text-center text-xs text-[#606e68]">
                  {customers.length === 0
                    ? 'Hali birorta xaridor ro‘yxatdan o‘tmagan.'
                    : 'Qidiruv bo‘yicha xaridor topilmadi.'}
                </div>
              )}
            </div>
          )}

          {tab === 'settings' && (
            <div className="max-w-md space-y-5">
              <div className="rounded-2xl border border-[#e3e8e2] bg-[#f8faf8] p-4">
                <div className="text-xs text-[#5d6b65]">Admin akkaunti</div>
                <div className="text-sm font-semibold text-[#14201c] mt-0.5">{ADMIN_EMAIL}</div>
                <p className="text-[11px] text-[#6a7872] mt-1.5 leading-relaxed">
                  Parol bu brauzerda shifrlangan xesh ko‘rinishida saqlanadi — kod ichida ochiq parol mavjud emas.
                </p>
              </div>

              <form onSubmit={handlePasswordChange} className="space-y-3.5">
                <h3 className="text-sm font-bold text-[#14201c]">Parolni o‘zgartirish</h3>
                <div>
                  <label
                    htmlFor="new-admin-pass"
                    className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                  >
                    Yangi parol
                  </label>
                  <input
                    id="new-admin-pass"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kamida 4 ta belgi"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="confirm-admin-pass"
                    className="block text-xs font-medium text-[#3f4e48] mb-1.5"
                  >
                    Parolni tasdiqlang
                  </label>
                  <input
                    id="confirm-admin-pass"
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Yana bir marta kiriting"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#f4f6f3] border border-[#dfe5dd] focus:bg-white focus:border-[#0d6e52] text-sm outline-none"
                  />
                </div>

                {settingsMsg && (
                  <p
                    className={`text-xs font-medium rounded-xl px-3 py-2 border ${
                      settingsMsg.type === 'ok'
                        ? 'text-[#0d6e52] bg-[#f0f7f4] border-[#c8e4d8]'
                        : 'text-red-700 bg-red-50 border-red-200'
                    }`}
                  >
                    {settingsMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="h-11 px-5 rounded-xl bg-[#0d6e52] hover:bg-[#09553f] text-white text-sm font-semibold cursor-pointer"
                >
                  Parolni yangilash
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
