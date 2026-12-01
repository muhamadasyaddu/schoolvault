import React from 'react';
import {
  FolderArchive,
  Calendar,
  FileText,
  Image as ImageIcon,
  Tag,
  BarChart3,
  ShieldAlert,
  Trash2,
  UserCheck,
  BookOpen,
  CheckCircle2,
  X,
} from 'lucide-react';
import type { UserRole } from '../types';

interface SidebarProps {
  activeTab: string;
  onNavigateTab: (tab: string) => void;
  pendingCount: number;
  pendingAccountCount: number;
  trashCount: number;
  userRole: UserRole;
  mobileOpen: boolean;
  onCloseMobileMenu: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onNavigateTab,
  pendingCount,
  pendingAccountCount,
  trashCount,
  userRole,
  mobileOpen,
  onCloseMobileMenu,
}) => {
  const isSuperAdmin = userRole === 'super_admin';
  const isAdminArsip =
    userRole === 'admin_arsip' || isSuperAdmin;

  const handleNavigate = (tab: string) => {
    onNavigateTab(tab);
    onCloseMobileMenu();
  };

  return (
    <>
      {/* MOBILE BACKDROP */}
      <button
        type="button"
        className={`sv-mobile-backdrop ${
          mobileOpen ? 'is-open' : ''
        }`}
        onClick={onCloseMobileMenu}
        aria-label="Tutup navigasi"
        tabIndex={mobileOpen ? 0 : -1}
      />

      <aside
        className={`sv-sidebar ${
          mobileOpen ? 'is-open' : ''
        }`}
        aria-label="Navigasi arsip SchoolVault"
      >
        {/* MOBILE DRAWER HEADER */}
        <div className="sv-sidebar-mobile-header">
          <div className="sv-sidebar-mobile-brand">
            <img
              src="/logo-sekolah.png"
              alt=""
              width="38"
              height="38"
            />
            <div>
              <strong>SchoolVault</strong>
              <span>INSTITUTIONAL ARCHIVE</span>
            </div>
          </div>

          <button
            type="button"
            className="sv-sidebar-close"
            onClick={onCloseMobileMenu}
            aria-label="Tutup navigasi"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">

          {/* GROUP 1: MANAJEMEN ARSIP */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Manajemen Arsip
            </div>

            <nav className="space-y-1" aria-label="Manajemen arsip">
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                aria-current={
                  activeTab === 'dashboard' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'dashboard'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FolderArchive className="w-4 h-4 text-slate-500" />
                <span>Semua Arsip</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('timeline')}
                aria-current={
                  activeTab === 'timeline' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'timeline'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>Timeline Sekolah</span>
              </button>

              {isAdminArsip && (
                <button
                  type="button"
                  onClick={() => handleNavigate('verification')}
                  aria-current={
                    activeTab === 'verification' ? 'page' : undefined
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    activeTab === 'verification'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-slate-500" />
                    <span>Antrean Verifikasi</span>
                  </span>

                  {pendingCount > 0 && (
                    <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => handleNavigate('documents')}
                aria-current={
                  activeTab === 'documents' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'documents'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-4 h-4 text-slate-500" />
                <span>Dokumen</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('media')}
                aria-current={
                  activeTab === 'media' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'media'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ImageIcon className="w-4 h-4 text-slate-500" />
                <span>Media (Foto/Video)</span>
              </button>
            </nav>
          </div>

          {/* GROUP 2: ORGANISASI & DATA */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Organisasi & Data
            </div>

            <nav className="space-y-1" aria-label="Organisasi dan data">
              <button
                type="button"
                onClick={() => handleNavigate('categories')}
                aria-current={
                  activeTab === 'categories' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'categories'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Tag className="w-4 h-4 text-slate-500" />
                <span>Kategori & Tag</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('statistics')}
                aria-current={
                  activeTab === 'statistics' ? 'page' : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                  activeTab === 'statistics'
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4 text-slate-500" />
                <span>Statistik Arsip</span>
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavigate('accounts')}
                  aria-current={
                    activeTab === 'accounts' ? 'page' : undefined
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    activeTab === 'accounts'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <UserCheck className="w-4 h-4 text-slate-500" />
                    <span>Persetujuan Akun</span>
                  </span>

                  {pendingAccountCount > 0 && (
                    <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 tabular-nums">
                      {pendingAccountCount}
                    </span>
                  )}
                </button>
              )}

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavigate('audit')}
                  aria-current={
                    activeTab === 'audit' ? 'page' : undefined
                  }
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    activeTab === 'audit'
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 text-slate-500" />
                  <span>Audit Log</span>
                </button>
              )}

              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => handleNavigate('trash')}
                  aria-current={
                    activeTab === 'trash' ? 'page' : undefined
                  }
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left ${
                    activeTab === 'trash'
                      ? 'bg-rose-50 text-rose-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Trash2 className="w-4 h-4 text-slate-500" />
                    <span>Recycle Bin</span>
                  </span>

                  {trashCount > 0 && (
                    <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 tabular-nums">
                      {trashCount}
                    </span>
                  )}
                </button>
              )}
            </nav>
          </div>

          {/* GROUP 3: DOKUMENTASI TEKNIS */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Dokumentasi Teknis
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('guide')}
              aria-current={
                activeTab === 'guide' ? 'page' : undefined
              }
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors text-left border ${
                activeTab === 'guide'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'border-indigo-100 bg-indigo-50/50 text-indigo-700 hover:bg-indigo-100/60'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />

              <span className="truncate">
                <span className="font-semibold block leading-tight">
                  Panduan
                </span>
                <span className="text-[11px] opacity-80 block">
                  Langkah & Skema Database
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* FOOTER */}
        <div className="sv-sidebar-footer pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">
            SMK Informatika Utama
          </div>
          <div>Sistem Memori Digital Sekolah</div>
          <div className="text-[11px] text-slate-400 tabular-nums">
            Arsip Aktif: 2024–2027
          </div>
        </div>
      </aside>
    </>
  );
};