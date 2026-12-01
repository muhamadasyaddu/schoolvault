/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import type { EventItem, User, DocumentItem, DocumentVersion } from './types';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { EventCard } from './components/EventCard';
import { EventDetail } from './components/EventDetail';
import { TimelineView } from './components/TimelineView';
import { VerificationQueue } from './components/VerificationQueue';
import { DocumentsView } from './components/DocumentsView';
import { StatisticsView } from './components/StatisticsView';
import { AuditLogView } from './components/AuditLogView';
import { RecycleBinView } from './components/RecycleBinView';
import { CategoriesView } from './components/CategoriesView';
import { AccountApprovalView } from './components/admin/AccountApprovalView';
import { api, describeError, API_HOST } from './lib/api';
import { openFile } from './lib/files';
import { useArchive } from './hooks/useArchive';
import { CreateEventModal } from './components/modals/CreateEventModal';
import { UploadDocumentModal } from './components/modals/UploadDocumentModal';
import type { UploadDocumentInput } from './components/modals/UploadDocumentModal';
import { VersionHistoryModal } from './components/modals/VersionHistoryModal';
import type { NewVersionInput } from './components/modals/VersionHistoryModal';
import { MediaUploadModal } from './components/modals/MediaUploadModal';
import type { MediaUploadInput } from './components/modals/MediaUploadModal';
import { DocumentPreviewModal } from './components/modals/DocumentPreviewModal';
import { Search, Plus, Sparkles, RefreshCw } from 'lucide-react';
import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/authContext';
import { AuthPage } from './components/auth/AuthPage';

interface WorkspaceProps {
  currentUser: User;
  onLogout: () => void;
}

function Workspace({ currentUser, onLogout }: WorkspaceProps) {
  const isAdmin = currentUser.role === 'super_admin' || currentUser.role === 'admin_arsip';

  // Seluruh data arsip dibaca dari server (satu database MySQL untuk web dan Android).
  const { events, categories, auditLogs, loading, loadError, syncedAt, reload } = useArchive(isAdmin);

  // Navigation & view states
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Jumlah permohonan akun yang menunggu (hanya relevan untuk Super Admin).
  const [pendingAccounts, setPendingAccounts] = useState(0);
  useEffect(() => {
    if (currentUser.role !== 'super_admin') return;

    let cancelled = false;
    api
      .adminListUsers('pending')
      .then((res) => {
        if (!cancelled) setPendingAccounts(res.counts.pending);
      })
      .catch(() => {
        /* lencana hanya pelengkap; kesalahan ditampilkan di halaman Persetujuan Akun */
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser.role]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [uploadDocEventId, setUploadDocEventId] = useState<string | null>(null);
  const [uploadMediaEventId, setUploadMediaEventId] = useState<string | null>(null);
  const [versionHistoryDoc, setVersionHistoryDoc] = useState<DocumentItem | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  // Feedback banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Selected event object
  const selectedEvent = events.find((e) => e.id === selectedEventId) || null;

  /** ID database sebuah kegiatan berdasarkan kodenya. */
  const dbIdOf = (eventCode: string): number => {
    const id = events.find((e) => e.id === eventCode)?.dbId;
    if (id === undefined) {
      throw new Error('Kegiatan tidak ditemukan. Muat ulang data lalu coba lagi.');
    }
    return id;
  };

  const titleOf = (eventCode: string): string =>
    events.find((e) => e.id === eventCode)?.title ?? eventCode;

  /** Menjalankan aksi ke server; kegagalan ditampilkan sebagai pemberitahuan. */
  const run = async (action: () => Promise<void>): Promise<boolean> => {
    try {
      await action();
      return true;
    } catch (err) {
      showToast(describeError(err));
      return false;
    }
  };

  // ------------------------------------------------------------------ Aksi

  const handleCreateEvent = (
    data: Omit<EventItem, 'id' | 'createdAt' | 'documents' | 'media'>
  ): Promise<boolean> =>
    run(async () => {
      const created = await api.createEvent({
        title: data.title,
        description: data.description,
        category_id: Number(data.categoryId),
        start_date: data.startDate,
        end_date: data.endDate,
        location: data.location,
        organizer: data.organizer,
        responsible_person: data.responsiblePerson,
        visibility: data.visibility,
        tags: data.tags,
      });
      await reload({ silent: true });
      setSelectedEventId(created.id);
      showToast(`Kegiatan "${created.title}" (${created.id}) berhasil dibuat sebagai draf.`);
    });

  const handleUploadDocument = (input: UploadDocumentInput): Promise<boolean> =>
    run(async () => {
      if (!uploadDocEventId) throw new Error('Kegiatan tidak dipilih.');

      const form = new FormData();
      form.append('file', input.file);
      form.append('title', input.title);
      form.append('doc_type', input.docType);
      form.append('description', input.description);
      form.append('visibility', input.visibility);
      form.append('change_note', input.changeNote);

      await api.uploadDocument(dbIdOf(uploadDocEventId), form);
      await reload({ silent: true });
      setUploadDocEventId(null);
      showToast(`Dokumen "${input.title}" berhasil diunggah.`);
    });

  const handleAddVersion = (docId: string, input: NewVersionInput): Promise<boolean> =>
    run(async () => {
      const eventCode = events.find((e) => e.documents.some((d) => d.id === docId))?.id;
      if (!eventCode) throw new Error('Dokumen tidak ditemukan. Muat ulang data lalu coba lagi.');

      const form = new FormData();
      form.append('file', input.file);
      form.append('change_note', input.changeNote);

      await api.addDocumentVersion(Number(docId), form);
      const fresh = await api.getDocument(Number(docId), eventCode);
      await reload({ silent: true });
      setVersionHistoryDoc(fresh);
      showToast(`Versi baru (V${fresh.currentVersion}) berhasil disimpan.`);
    });

  const handleUploadMedia = (input: MediaUploadInput): Promise<boolean> =>
    run(async () => {
      if (!uploadMediaEventId) throw new Error('Kegiatan tidak dipilih.');

      const form = new FormData();
      form.append('file', input.file);
      form.append('title', input.title);
      form.append('description', input.description);
      form.append('photographer', input.photographer);
      if (input.capturedAt) form.append('captured_at', input.capturedAt);

      await api.uploadMedia(dbIdOf(uploadMediaEventId), form);
      await reload({ silent: true });
      setUploadMediaEventId(null);
      showToast(`Dokumentasi "${input.title}" berhasil diunggah.`);
    });

  const handleSubmitForReview = (eventId: string) =>
    run(async () => {
      await api.submitEvent(dbIdOf(eventId));
      await reload({ silent: true });
      showToast('Kegiatan berhasil diajukan untuk verifikasi pengarsipan resmi.');
    });

  const handleApproveEvent = (eventId: string) =>
    run(async () => {
      await api.approveEvent(dbIdOf(eventId));
      await reload({ silent: true });
      showToast(`Kegiatan "${titleOf(eventId)}" resmi disahkan dan diarsipkan!`);
    });

  const handleRejectEventWithReason = (eventId: string, reason: string) =>
    run(async () => {
      await api.rejectEvent(dbIdOf(eventId), reason);
      await reload({ silent: true });
      showToast('Kegiatan dikembalikan ke panitia dengan catatan revisi.');
    });

  const handleDeleteEvent = (eventId: string) =>
    run(async () => {
      await api.trashEvent(dbIdOf(eventId));
      await reload({ silent: true });
      setSelectedEventId(null);
      showToast('Kegiatan dipindahkan ke Recycle Bin.');
    });

  const handleRestoreEvent = (eventId: string) =>
    run(async () => {
      await api.restoreEvent(dbIdOf(eventId));
      await reload({ silent: true });
      showToast('Kegiatan berhasil dipulihkan dari Recycle Bin.');
    });

  const handlePermanentDelete = (eventId: string) =>
    run(async () => {
      await api.forceDeleteEvent(dbIdOf(eventId));
      await reload({ silent: true });
      showToast('Arsip telah dihapus permanen.');
    });

  /** Tautan unduhan berumur pendek, jadi diminta baru setiap kali berkas dibuka. */
  const handleOpenDocumentFile = async (
    doc: DocumentItem,
    version: DocumentVersion,
    mode: 'download' | 'preview'
  ) => {
    try {
      const fresh = await api.getDocument(Number(doc.id), doc.eventId);
      const target =
        fresh.versions.find((v) => v.id === version.id) ?? fresh.versions[fresh.versions.length - 1];
      const url = mode === 'preview' ? (target?.previewUrl ?? target?.downloadUrl) : target?.downloadUrl;

      if (!url) throw new Error('Berkas tidak tersedia.');
      await openFile(url, mode);
    } catch (err) {
      showToast(describeError(err));
    }
  };

  // Filtered active events for the main dashboard
  const activeEvents = events.filter((e) => !e.isDeleted);
  const pendingCount = events.filter((e) => e.status === 'PENDING_REVIEW' && !e.isDeleted).length;
  const trashCount = events.filter((e) => e.isDeleted).length;
  const availableYears = Array.from(new Set(activeEvents.map((e) => e.year))).sort((a, b) => b - a);

  const filteredDashboardEvents = activeEvents.filter((evt) => {
    if (statusFilter !== 'ALL' && evt.status !== statusFilter) return false;
    if (yearFilter !== 'ALL' && evt.year.toString() !== yearFilter) return false;
    if (categoryFilter !== 'ALL' && evt.categoryId !== categoryFilter) return false;
    if (selectedTag && !evt.tags.includes(selectedTag)) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = evt.id.toLowerCase().includes(q);
      const matchTitle = evt.title.toLowerCase().includes(q);
      const matchDesc = evt.description.toLowerCase().includes(q);
      const matchOrg = evt.organizer.toLowerCase().includes(q);
      const matchResp = evt.responsiblePerson.toLowerCase().includes(q);
      const matchTags = evt.tags.some((t) => t.toLowerCase().includes(q));
      const matchDocs = evt.documents.some((d) => d.title.toLowerCase().includes(q));
      if (!matchId && !matchTitle && !matchDesc && !matchOrg && !matchResp && !matchTags && !matchDocs) {
        return false;
      }
    }

    return true;
  });

  const syncedLabel = syncedAt
    ? syncedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        currentUser={currentUser}
        onLogout={onLogout}
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          setActiveTab(tab);
          setSelectedEventId(null);
          setIsMobileNavOpen(false);
        }}
        onCreateEventClick={() => setIsCreateModalOpen(true)}
        onOpenGuideClick={() => {
          setActiveTab('guide');
          setSelectedEventId(null);
          setIsMobileNavOpen(false);
        }}
        onOpenMobileMenu={() => setIsMobileNavOpen(true)}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2 animate-bounce"
        >
          <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Layout Container */}
      <div className="sv-workspace-layout max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col md:flex-row gap-6">
        {/* Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          onNavigateTab={(tab) => {
            setActiveTab(tab);
            setSelectedEventId(null);
            setIsMobileNavOpen(false);
          }}
          pendingCount={pendingCount}
          trashCount={trashCount}
          userRole={currentUser.role}
          pendingAccountCount={pendingAccounts}
          mobileOpen={isMobileNavOpen}
          onCloseMobileMenu={() => setIsMobileNavOpen(false)}
        />

        {/* Content Viewport */}
        <main className="sv-main-content flex-1 min-w-0">
          {loadError && (
            <div
              role="alert"
              className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between gap-3"
            >
              <span>Data dari server belum bisa dimuat: {loadError}</span>
              <button
                type="button"
                onClick={() => void reload()}
                className="shrink-0 px-3 py-1.5 font-semibold text-rose-700 bg-white border border-rose-300 rounded-lg hover:bg-rose-100"
              >
                Coba lagi
              </button>
            </div>
          )}

          {loading && events.length === 0 && !loadError && (
            <div role="status" className="mb-4 text-xs text-slate-500">
              Memuat data dari server…
            </div>
          )}

          {selectedEvent ? (
            /* Event Detail View (§22) */
            <EventDetail
              event={selectedEvent}
              currentUser={currentUser}
              onBack={() => setSelectedEventId(null)}
              onOpenUploadDocument={(evtId) => setUploadDocEventId(evtId)}
              onOpenUploadMedia={(evtId) => setUploadMediaEventId(evtId)}
              onOpenVersionHistory={(doc) => setVersionHistoryDoc(doc)}
              onPreviewDocument={(doc) => setPreviewDoc(doc)}
              onSubmitForReview={handleSubmitForReview}
              onApproveEvent={handleApproveEvent}
              onRejectEvent={(evtId) =>
                handleRejectEventWithReason(evtId, 'Mohon lengkapi laporan akhir dan berkas pendukung.')
              }
              onDeleteEvent={handleDeleteEvent}
              onTagClick={(t) => {
                setSelectedTag(t);
                setSelectedEventId(null);
                setActiveTab('dashboard');
              }}
            />
          ) : activeTab === 'timeline' ? (
            /* Digital Timeline (§32) */
            <TimelineView events={events} onSelectEvent={(evt) => setSelectedEventId(evt.id)} />
          ) : activeTab === 'verification' ? (
            /* Verification Queue (§18-20) */
            <VerificationQueue
              events={events}
              onApproveEvent={handleApproveEvent}
              onRejectEventWithReason={handleRejectEventWithReason}
              onSelectEvent={(evt) => setSelectedEventId(evt.id)}
            />
          ) : activeTab === 'documents' ? (
            /* Document Explorer */
            <DocumentsView
              events={activeEvents}
              onSelectEvent={(evt) => setSelectedEventId(evt.id)}
              onPreviewDocument={(doc) => setPreviewDoc(doc)}
              onOpenVersionHistory={(doc) => setVersionHistoryDoc(doc)}
            />
          ) : activeTab === 'media' ? (
            /* Media Explorer */
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-2">
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Galeri Foto & Dokumentasi Liputan Sekolah
                </h2>
                <p className="text-sm text-slate-600">
                  Arsip visual resmi seluruh kegiatan, pekan olahraga, pameran P5, dan upacara sekolah.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeEvents.flatMap((evt) =>
                  evt.media.map((med) => (
                    <div
                      key={med.id}
                      onClick={() => setSelectedEventId(evt.id)}
                      className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-indigo-400 hover:shadow-sm cursor-pointer transition-all"
                    >
                      <div className="aspect-video relative overflow-hidden bg-slate-100">
                        <img
                          src={med.thumbnailUrl}
                          alt={med.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold backdrop-blur-xs">
                          {evt.title}
                        </div>
                      </div>
                      <div className="p-3.5">
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600">
                          {med.title}
                        </h4>
                        <div className="text-[11px] text-slate-400 mt-1 flex justify-between">
                          <span>{med.photographer}</span>
                          <span className="tabular-nums">{med.capturedAt}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : activeTab === 'categories' ? (
            /* Categories & Tags View (§26-27) */
            <CategoriesView
              categories={categories}
              events={activeEvents}
              onSelectEvent={(evt) => setSelectedEventId(evt.id)}
              onFilterByTag={(tag) => {
                setSelectedTag(tag);
                setActiveTab('dashboard');
              }}
            />
          ) : activeTab === 'statistics' ? (
            /* Statistics View (§31) */
            <StatisticsView events={events} categories={categories} />
          ) : activeTab === 'accounts' && currentUser.role === 'super_admin' ? (
            /* Persetujuan Akun (khusus Super Admin) */
            <AccountApprovalView currentUserId={currentUser.id} onPendingCountChange={setPendingAccounts} />
          ) : activeTab === 'audit' ? (
            /* Audit Log View (§30) */
            <AuditLogView logs={auditLogs} />
          ) : activeTab === 'trash' ? (
            /* Recycle Bin View (§29) */
            <RecycleBinView
              events={events}
              currentUser={currentUser}
              onRestoreEvent={handleRestoreEvent}
              onPermanentDelete={handlePermanentDelete}
            />
          ) : (
            /* Default: Main Dashboard (§1-3: Event-Centric Archive List) */
            <div className="space-y-6">
              {/* Hero Banner with Clear Purpose */}
              <div className="sv-dashboard-hero bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-indigo-600 mb-1">
                      <span>Sistem Memori Digital & Arsip Institusi</span>
                      <span aria-hidden="true">·</span>
                      <span>SMK Informatika Utama</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      Pusat Arsip Digital Sekolah
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                      Menyimpan, mengorganisasi, memvalidasi, mencari, dan melacak seluruh proposal, surat izin, SK panitia, laporan akhir, serta dokumentasi kegiatan sekolah lintas generasi.
                    </p>
                  </div>

                  {currentUser.role !== 'viewer' && (
                    <button
                      onClick={() => setIsCreateModalOpen(true)}
                      className="sv-dashboard-create-button shrink-0 w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Buat Kegiatan Baru</span>
                    </button>
                  )}
                </div>

                {/* Filter & Search Bar (§23, §24, §25: Advanced Search) */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="sv-filter-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* Search query */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari proposal, classmeeting, OSIS..."
                        className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Status filter */}
                    <div>
                      <select
                        aria-label="Filter Status Arsip"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="ALL">Semua Status Arsip</option>
                        <option value="APPROVED">Resmi Disahkan (Approved)</option>
                        <option value="PENDING_REVIEW">Menunggu Review</option>
                        <option value="REVISION">Dalam Revisi</option>
                        <option value="DRAFT">Draf Panitia</option>
                      </select>
                    </div>

                    {/* Year filter */}
                    <div>
                      <select
                        aria-label="Filter Tahun Kegiatan"
                        value={yearFilter}
                        onChange={(e) => setYearFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="ALL">Semua Tahun</option>
                        {availableYears.map((y) => (
                          <option key={y} value={String(y)}>
                            Tahun {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Category filter */}
                    <div>
                      <select
                        aria-label="Filter Kategori Kegiatan"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="ALL">Semua Kategori</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Active Tag filter pill strip if selected */}
                  {selectedTag && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">Filter Tag Aktif:</span>
                      <span className="font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                        <span>{selectedTag}</span>
                        <button onClick={() => setSelectedTag(null)} className="hover:text-rose-600 font-bold">
                          ×
                        </button>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Segmented Tabs for Quick Access */}
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="sv-status-tabs flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg text-xs">
                  <button
                    onClick={() => setStatusFilter('ALL')}
                    className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                      statusFilter === 'ALL'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="hidden sm:inline">Semua Kegiatan</span>
                    <span className="sm:hidden">Semua</span> ({activeEvents.length})
                  </button>
                  <button
                    onClick={() => setStatusFilter('APPROVED')}
                    className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                      statusFilter === 'APPROVED'
                        ? 'bg-white text-emerald-800 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="hidden sm:inline">Arsip Resmi</span>
                    <span className="sm:hidden">Resmi</span> ({activeEvents.filter((e) => e.status === 'APPROVED').length})
                  </button>
                  <button
                    onClick={() => setStatusFilter('PENDING_REVIEW')}
                    className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                      statusFilter === 'PENDING_REVIEW'
                        ? 'bg-white text-amber-800 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="hidden sm:inline">Menunggu Review</span>
                    <span className="sm:hidden">Review</span> ({activeEvents.filter((e) => e.status === 'PENDING_REVIEW').length})
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>
                    Menampilkan{' '}
                    <span className="font-bold text-slate-800 tabular-nums">{filteredDashboardEvents.length}</span>{' '}
                    kegiatan terarsip
                    <span className="block text-[11px] text-slate-400 mt-0.5">Server: {API_HOST}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void reload()}
                    disabled={loading}
                    title={syncedLabel ? `Terakhir sinkron ${syncedLabel}` : 'Muat ulang dari server'}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Muat ulang{syncedLabel ? ` · ${syncedLabel}` : ''}</span>
                  </button>
                </div>
              </div>

              {/* Event Cards Grid */}
              {filteredDashboardEvents.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8">
                  <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-800">Tidak Ada Arsip yang Sesuai</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                    Tidak ditemukan kegiatan yang cocok dengan kriteria filter atau pencarian Anda.
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('ALL');
                      setYearFilter('ALL');
                      setCategoryFilter('ALL');
                      setSelectedTag(null);
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100"
                  >
                    Reset Semua Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredDashboardEvents.map((evt) => (
                    <EventCard key={evt.id} event={evt} onSelect={(e) => setSelectedEventId(e.id)} />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>SchoolVault</strong> · Sistem Manajemen Memori Digital & Arsip Institusi Sekolah
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Rekayasa Perangkat Lunak (RPL) Kelas 12</span>
            <span>·</span>
            <span>Tahun Ajaran 2026/2027</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CreateEventModal
        key={categories.length}
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        categories={categories}
        currentUser={currentUser}
        onCreateEvent={handleCreateEvent}
      />

      <UploadDocumentModal
        isOpen={!!uploadDocEventId}
        onClose={() => setUploadDocEventId(null)}
        eventId={uploadDocEventId || ''}
        eventTitle={uploadDocEventId ? titleOf(uploadDocEventId) : ''}
        onUpload={handleUploadDocument}
      />

      <VersionHistoryModal
        isOpen={!!versionHistoryDoc}
        onClose={() => setVersionHistoryDoc(null)}
        document={versionHistoryDoc}
        onAddVersion={handleAddVersion}
        onDownloadVersion={(version) => {
          if (versionHistoryDoc) void handleOpenDocumentFile(versionHistoryDoc, version, 'download');
        }}
      />

      <MediaUploadModal
        isOpen={!!uploadMediaEventId}
        onClose={() => setUploadMediaEventId(null)}
        eventTitle={uploadMediaEventId ? titleOf(uploadMediaEventId) : ''}
        onUploadMedia={handleUploadMedia}
      />

      <DocumentPreviewModal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
        onOpenFile={(doc, version, mode) => void handleOpenDocumentFile(doc, version, mode)}
      />
    </div>
  );
}

function AuthGate() {
  const { user, status, logout } = useAuth();

  if (status === 'loading') {
    return (
      <div className="auth-loading" role="status" aria-live="polite">
        <span className="auth-spinner" aria-hidden="true" />
        <span>Memeriksa sesi…</span>
      </div>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <AuthPage />;
  }

  return <Workspace key={user.id} currentUser={user} onLogout={() => void logout()} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}