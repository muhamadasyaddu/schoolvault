import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuditLog, Category, EventItem } from '../types';
import { api, describeError } from '../lib/api';

const REFRESH_INTERVAL_MS = 60_000;

export interface ArchiveData {
  events: EventItem[];
  categories: Category[];
  auditLogs: AuditLog[];
  loading: boolean;
  loadError: string | null;
  syncedAt: Date | null;
  reload: (options?: { silent?: boolean }) => Promise<void>;
}

/**
 * Sumber data arsip untuk web dan Android: semuanya dibaca dari server.
 * Kegiatan yang dibuat di perangkat lain muncul setelah muat ulang
 * (manual lewat tombol, atau otomatis tiap 60 detik saat layar terlihat).
 */
export function useArchive(isAdmin: boolean): ArchiveData {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);

  const latest = useRef(0);
  const hasData = useRef(false);

  const reload = useCallback(
    async (options: { silent?: boolean } = {}) => {
      // Hanya hasil permintaan terbaru yang dipakai, jadi tidak ada data lama yang menimpa data baru.
      const ticket = ++latest.current;
      if (!options.silent) setLoading(true);

      try {
        const [cats, active, trashed, logs] = await Promise.all([
          api.listCategories(),
          api.listEvents(),
          isAdmin ? api.listEvents({ trashedOnly: true }) : Promise.resolve<EventItem[]>([]),
          isAdmin ? api.listAuditLogs() : Promise.resolve<AuditLog[]>([]),
        ]);

        if (ticket !== latest.current) return;

        setCategories(cats);
        setEvents([...active, ...trashed]);
        setAuditLogs(logs);
        setLoadError(null);
        setSyncedAt(new Date());
        hasData.current = true;
      } catch (err) {
        if (ticket !== latest.current) return;
        // Muat ulang otomatis yang gagal tidak mengganggu data yang sedang tampil.
        if (!options.silent || !hasData.current) setLoadError(describeError(err));
      } finally {
        if (ticket === latest.current) setLoading(false);
      }
    },
    [isAdmin]
  );

  useEffect(() => {
    // Sisa data contoh versi lama di browser/WebView tidak dipakai lagi.
    try {
      localStorage.removeItem('schoolvault_events');
      localStorage.removeItem('schoolvault_audit');
    } catch {
      /* penyimpanan tidak tersedia; diabaikan */
    }
    void reload();
  }, [reload]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void reload({ silent: true });
    };

    const timer = window.setInterval(refreshIfVisible, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [reload]);

  return { events, categories, auditLogs, loading, loadError, syncedAt, reload };
}