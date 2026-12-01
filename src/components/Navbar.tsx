
import React, { useState } from 'react';
import type { User, UserRole } from '../types';
import {
  Plus,
  UserCheck,
  BookOpen,
  LogOut,
  Menu,
  ChevronDown,
  Archive,
  CalendarDays,
  FileText,
} from 'lucide-react';

interface NavbarProps {
  currentUser: User;
  onLogout: () => void;
  activeTab: string;
  onNavigateTab: (tab: string) => void;
  onCreateEventClick: () => void;
  onOpenGuideClick: () => void;
  onOpenMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  activeTab,
  onNavigateTab,
  onCreateEventClick,
  onOpenGuideClick,
  onOpenMobileMenu,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'super_admin':
        return 'Super Admin (TU)';
      case 'admin_arsip':
        return 'Admin Arsip';
      case 'contributor':
        return 'Contributor (OSIS)';
      case 'viewer':
        return 'Viewer (Publik)';
      default:
        return 'Pengguna';
    }
  };

  const canCreate = [
    'super_admin',
    'admin_arsip',
    'contributor',
  ].includes(currentUser.role);

  const navigation = [
    { id: 'dashboard', label: 'Semua Arsip' },
    { id: 'timeline', label: 'Timeline Sekolah' },
    { id: 'verification', label: 'Verifikasi' },
    { id: 'documents', label: 'Dokumen' },
    { id: 'statistics', label: 'Statistik' },
  ];

  const mobileNavigation = [
    {
      id: 'dashboard',
      label: 'Arsip',
      Icon: Archive,
    },
    {
      id: 'timeline',
      label: 'Timeline',
      Icon: CalendarDays,
    },
    {
      id: 'documents',
      label: 'Dokumen',
      Icon: FileText,
    },
  ];

  const handleNavigate = (tab: string) => {
    setProfileOpen(false);
    onNavigateTab(tab);
  };

  const handleLogout = () => {
    setProfileOpen(false);
    onLogout();
  };

  const isMoreActive = ![
    'dashboard',
    'timeline',
    'documents',
  ].includes(activeTab);

  return (
    <>
      <header className="sv-navbar sticky top-0 z-30">
        <div className="sv-navbar-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="sv-navbar-content">

            {/* Mobile drawer trigger; retained for accessibility */}
            <button
              type="button"
              className="sv-mobile-menu-trigger"
              onClick={onOpenMobileMenu}
              aria-label="Buka navigasi"
              title="Buka navigasi"
            >
              <Menu size={21} strokeWidth={1.8} />
            </button>

            {/* SchoolVault identity */}
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="sv-brand"
              aria-label="SchoolVault - kembali ke semua arsip"
            >
              <img
                src="/logo-sekolah.png"
                alt="Logo SMK Informatika Utama"
                className="sv-brand-logo"
                width="52"
                height="52"
              />

              <span className="sv-brand-copy">
                <span className="sv-brand-name">
                  SchoolVault
                </span>

                <span className="sv-brand-caption">
                  INSTITUTIONAL ARCHIVE
                </span>
              </span>
            </button>

            {/* Desktop navigation */}
            <nav
              className="sv-top-navigation"
              aria-label="Navigasi utama"
            >
              {navigation.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={
                    activeTab === item.id
                      ? 'sv-top-link active'
                      : 'sv-top-link'
                  }
                  aria-current={
                    activeTab === item.id ? 'page' : undefined
                  }
                >
                  {item.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenGuideClick();
                }}
                className={
                  activeTab === 'guide'
                    ? 'sv-top-link sv-guide-link active'
                    : 'sv-top-link sv-guide-link'
                }
                aria-current={
                  activeTab === 'guide' ? 'page' : undefined
                }
              >
                <BookOpen size={15} />
                Panduan
              </button>
            </nav>

            {/* Account actions */}
            <div className="sv-navbar-actions">
              {canCreate ? (
                <button
                  type="button"
                  onClick={onCreateEventClick}
                  className="sv-create-button"
                  aria-label="Buat kegiatan baru"
                >
                  <Plus size={18} strokeWidth={2} />
                  <span>Buat</span>
                </button>
              ) : (
                <div className="sv-viewer-indicator">
                  <UserCheck size={15} />
                  <span>Mode Baca</span>
                </div>
              )}

              <div className="sv-account">
                <button
                  type="button"
                  className="sv-account-trigger"
                  onClick={() => setProfileOpen((open) => !open)}
                  aria-label="Buka menu profil"
                  aria-expanded={profileOpen}
                  aria-haspopup="true"
                >
                  <span className="sv-account-avatar" aria-hidden="true">
                    {currentUser.avatarText}
                  </span>

                  <ChevronDown
                    className="sv-account-chevron"
                    size={14}
                    aria-hidden="true"
                  />
                </button>

                <span className="sv-account-meta">
                  <span className="sv-account-name">
                    {currentUser.name}
                  </span>

                  <span className="sv-account-role">
                    {getRoleLabel(currentUser.role)}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="sv-logout"
                  aria-label="Keluar dari akun"
                >
                  <LogOut size={14} />
                  <span>Keluar</span>
                </button>

                {profileOpen && (
                  <>
                    <button
                      type="button"
                      className="sv-profile-dismiss"
                      aria-label="Tutup menu profil"
                      onClick={() => setProfileOpen(false)}
                    />

                    <div
                      className="sv-profile-popover"
                      role="group"
                      aria-label="Informasi akun"
                    >
                      <div className="sv-profile-heading">
                        <span className="sv-account-avatar sv-profile-avatar">
                          {currentUser.avatarText}
                        </span>

                        <span className="sv-profile-identity">
                          <strong>{currentUser.name}</strong>
                          <small>
                            {getRoleLabel(currentUser.role)}
                          </small>
                        </span>
                      </div>

                      <div className="sv-profile-divider" />

                      <button
                        type="button"
                        className="sv-profile-logout"
                        onClick={handleLogout}
                      >
                        <LogOut size={16} />
                        <span>Keluar dari akun</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Android bottom navigation */}
      <nav
        className="sv-mobile-tabbar"
        aria-label="Navigasi aplikasi"
      >
        {mobileNavigation.map(({ id, label, Icon }) => {
          const active = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              className={
                active
                  ? 'sv-mobile-tab active'
                  : 'sv-mobile-tab'
              }
              onClick={() => handleNavigate(id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
              <span>{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          className={
            isMoreActive
              ? 'sv-mobile-tab active'
              : 'sv-mobile-tab'
          }
          onClick={onOpenMobileMenu}
          aria-label="Buka navigasi lainnya"
          aria-current={isMoreActive ? 'page' : undefined}
        >
          <Menu size={21} strokeWidth={1.8} />
          <span>Lainnya</span>
        </button>
      </nav>
    </>
  );
};