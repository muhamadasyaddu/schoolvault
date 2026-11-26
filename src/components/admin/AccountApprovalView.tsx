/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { UserCheck, Search, RefreshCw } from 'lucide-react';
import { ApiError, api } from '../../lib/api';
import type { AccountCounts, AccountStatus, AssignableRole, ManagedUser } from '../../lib/api';

interface AccountApprovalViewProps {
  currentUserId: string;
  onPendingCountChange?: (count: number) => void;
}

type RowAction = 'reject' | 'suspend';

const STATUS_TABS: { id: AccountStatus; label: string }[] = [
  { id: 'pending', label: 'Menunggu' },
  { id: 'active', label: 'Aktif' },
  { id: 'rejected', label: 'Ditolak' },
  { id: 'suspended', label: 'Dinonaktifkan' },
];

const ROLE_OPTIONS: { value: AssignableRole; label: string }[] = [
  { value: 'viewer', label: 'Viewer (hanya baca)' },
  { value: 'contributor', label: 'Contributor (OSIS)' },
  { value: 'admin_arsip', label: 'Admin Arsip' },
];

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  admin_arsip: 'Admin Arsip',
  contributor: 'Contributor',
  viewer: 'Viewer',
};

const EMPTY_COUNTS: AccountCounts = { pending: 0, active: 0, rejected: 0, suspended: 0 };

const formatDate = (iso: string | null): string => {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const errorMessage = (err: unknown): string =>
  err instanceof ApiError ? err.message : 'Terjadi kesalahan. Silakan coba lagi.';

const StatusBadge: React.FC<{ status: AccountStatus }> = ({ status }) => {
  switch (status) {
    case 'pending':
      return (
        <span className="inline-flex text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
          Menunggu
        </span>
      );
    case 'active':
      return (
        <span className="inline-flex text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
          Aktif
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
          Ditolak
        </span>
      );
    default:
      return (
        <span className="inline-flex text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
          Dinonaktifkan
        </span>
      );
  }
};

export const AccountApprovalView: React.FC<AccountApprovalViewProps> = ({
  currentUserId,
  onPendingCountChange,
}) => {
  const [tab, setTab] = useState<AccountStatus>('pending');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [counts, setCounts] = useState<AccountCounts>(EMPTY_COUNTS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [roleDrafts, setRoleDrafts] = useState<Record<number, AssignableRole>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<{ id: number; action: RowAction } | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .adminListUsers(tab)
      .then((res) => {
        if (cancelled) return;
        setUsers(res.users);
        setCounts(res.counts);
        setLoadError(null);
        onPendingCountChange?.(res.counts.pending);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab, reloadKey, onPendingCountChange]);

  const changeTab = (next: AccountStatus) => {
    if (next === tab) return;
    setLoading(true);
    setNotice(null);
    setConfirming(null);
    setTab(next);
  };

  const refresh = () => {
    setLoading(true);
    setConfirming(null);
    setReloadKey((key) => key + 1);
  };

  const visibleUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department ?? '').toLowerCase().includes(q)
    );
  }, [users, query]);

  const selectedRole = (user: ManagedUser): AssignableRole => {
    const draft = roleDrafts[user.id];
    if (draft) return draft;
    return user.role === 'super_admin' ? 'viewer' : user.role;
  };

  const runAction = async (user: ManagedUser, action: 'approve' | RowAction) => {
    setBusyId(user.id);
    setNotice(null);
    setConfirming(null);

    try {
      if (action === 'approve') {
        const role = selectedRole(user);
        await api.adminApproveUser(user.id, role);
        setNotice({
          tone: 'success',
          text: `Akun ${user.name} aktif dengan role ${ROLE_LABEL[role]}.`,
        });
      } else if (action === 'reject') {
        await api.adminRejectUser(user.id);
        setNotice({ tone: 'success', text: `Permohonan akun ${user.name} ditolak.` });
      } else {
        await api.adminSuspendUser(user.id);
        setNotice({ tone: 'success', text: `Akun ${user.name} dinonaktifkan dan sesinya dicabut.` });
      }
      setReloadKey((key) => key + 1);
    } catch (err) {
      setNotice({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const primaryLabel = (status: AccountStatus): string => {
    if (status === 'pending') return 'Setujui';
    if (status === 'active') return 'Simpan role';
    return 'Aktifkan';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 uppercase tracking-wider">
          <UserCheck className="w-4 h-4" />
          <span>Kontrol Akses</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Persetujuan Akun</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Akun baru, baik dari pendaftaran biasa maupun Google, berstatus menunggu sampai Anda
          menyetujuinya. Role hanya ditetapkan di sini dan tidak pernah dipilih sendiri oleh
          pengguna.
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Status akun">
            {STATUS_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => changeTab(item.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  tab === item.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-80">{counts[item.id]}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama, email, unit..."
                aria-label="Cari akun"
                className="w-full sm:w-64 text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              aria-label="Muat ulang daftar akun"
              className="inline-flex items-center justify-center w-10 h-10 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`text-xs font-medium rounded-lg px-4 py-3 border ${
            notice.tone === 'error'
              ? 'text-rose-800 bg-rose-50 border-rose-200'
              : 'text-emerald-800 bg-emerald-50 border-emerald-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Tabel akun */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {loadError ? (
          <div className="p-8 text-center space-y-3" role="alert">
            <p className="text-sm text-rose-700">{loadError}</p>
            <button
              type="button"
              onClick={refresh}
              className="text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg px-3 py-2 hover:bg-slate-50"
            >
              Coba lagi
            </button>
          </div>
        ) : loading && users.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Memuat daftar akun…</div>
        ) : visibleUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {query.trim() ? 'Tidak ada akun yang cocok dengan pencarian.' : 'Tidak ada akun pada status ini.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-3.5">Pengguna</th>
                  <th className="px-5 py-3.5">Unit / Jabatan</th>
                  <th className="px-5 py-3.5">Terdaftar</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((user) => {
                  const isProtected =
                    String(user.id) === currentUserId || user.role === 'super_admin';
                  const busy = busyId === user.id;
                  const confirmAction =
                    confirming && confirming.id === user.id ? confirming.action : null;
                  const draftChanged = user.status !== 'active' || selectedRole(user) !== user.role;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50 transition-colors align-top">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="text-[11px] text-slate-500 break-all">{user.email}</div>
                        {user.via_google && (
                          <div className="text-[11px] text-slate-400 mt-0.5">Daftar via Google</div>
                        )}
                      </td>

                      <td className="px-5 py-3.5 text-slate-600">{user.department || '-'}</td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="text-slate-800 tabular-nums">{formatDate(user.created_at)}</div>
                        <div className="text-[11px] text-slate-400">
                          Masuk terakhir: {formatDate(user.last_login_at)}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <StatusBadge status={user.status} />
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        {isProtected ? (
                          <span className="font-semibold text-slate-800">
                            {ROLE_LABEL[user.role] ?? user.role}
                          </span>
                        ) : (
                          <select
                            aria-label={`Role untuk ${user.name}`}
                            value={selectedRole(user)}
                            disabled={busy}
                            onChange={(e) =>
                              setRoleDrafts((prev) => ({
                                ...prev,
                                [user.id]: e.target.value as AssignableRole,
                              }))
                            }
                            className="text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          >
                            {ROLE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        {isProtected ? (
                          <span className="text-[11px] text-slate-400">Akun terlindungi</span>
                        ) : confirmAction ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-700">
                              {confirmAction === 'reject' ? 'Tolak permohonan ini?' : 'Nonaktifkan akun ini?'}
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void runAction(user, confirmAction)}
                              className="px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-60"
                            >
                              Ya, lanjutkan
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirming(null)}
                              className="px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy || !draftChanged}
                              onClick={() => void runAction(user, 'approve')}
                              className="px-3 py-2 text-xs font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                            >
                              {busy ? 'Memproses…' : primaryLabel(user.status)}
                            </button>

                            {user.status === 'pending' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirming({ id: user.id, action: 'reject' })}
                                className="px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-60"
                              >
                                Tolak
                              </button>
                            )}

                            {user.status === 'active' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setConfirming({ id: user.id, action: 'suspend' })}
                                className="px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-50 disabled:opacity-60"
                              >
                                Nonaktifkan
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};