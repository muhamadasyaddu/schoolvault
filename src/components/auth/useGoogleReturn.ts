import { useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { useAuth } from '../../auth/authContext';
import { ApiError } from '../../lib/api';
import { takePkceVerifier } from '../../lib/pkce';
import { isNativePlatform } from '../../lib/tokenStorage';

export interface AuthNotice {
  tone: 'info' | 'error';
  text: string;
}

const MESSAGES: Record<string, AuthNotice> = {
  pending: {
    tone: 'info',
    text: 'Akun Google Anda telah dicatat dan menunggu verifikasi admin arsip.',
  },
  rejected: {
    tone: 'error',
    text: 'Permohonan akses untuk akun ini tidak disetujui. Hubungi admin arsip.',
  },
  suspended: {
    tone: 'error',
    text: 'Akun ini dinonaktifkan. Hubungi admin arsip.',
  },
  unverified: {
    tone: 'error',
    text: 'Alamat email pada akun Google Anda belum terverifikasi.',
  },
  domain: {
    tone: 'error',
    text: 'Akun Google ini tidak berasal dari domain yang diizinkan.',
  },
  unavailable: {
    tone: 'error',
    text: 'Masuk dengan Google belum dikonfigurasi. Gunakan email dan kata sandi.',
  },
  failed: {
    tone: 'error',
    text: 'Masuk dengan Google tidak berhasil. Silakan coba lagi.',
  },
};

const APP_LINK_PREFIX = 'schoolvault://auth';

const readParams = () => {
  const params = new URLSearchParams(window.location.search);
  return { code: params.get('google_code'), error: params.get('google_error') };
};

/**
 * Membaca hasil proses Google:
 * - Web     : ?google_code=... atau ?google_error=... pada alamat halaman.
 * - Android : tautan schoolvault://auth?google_code=... dari browser sistem.
 * Parameter web langsung dihapus dari alamat agar tidak tersimpan di riwayat.
 */
export function useGoogleReturn(): AuthNotice | null {
  const { loginWithGoogleCode } = useAuth();
  const [params] = useState(readParams);
  const [notice, setNotice] = useState<AuthNotice | null>(() => {
    if (params.error) return MESSAGES[params.error] ?? MESSAGES.failed;
    if (params.code) return { tone: 'info', text: 'Menyelesaikan proses masuk dengan Google…' };
    return null;
  });
  const started = useRef(false);
  const handledCodes = useRef(new Set<string>());

  // Web: hasil dari pengalihan alamat.
  useEffect(() => {
    if (started.current || (!params.code && !params.error)) return;
    started.current = true;

    window.history.replaceState(null, '', window.location.pathname + window.location.hash);

    if (!params.code) return;

    loginWithGoogleCode(params.code).catch((err: unknown) => {
      setNotice({
        tone: 'error',
        text: err instanceof ApiError ? err.message : MESSAGES.failed.text,
      });
    });
  }, [params, loginWithGoogleCode]);

  // Android: hasil dari tautan aplikasi.
  useEffect(() => {
    if (!isNativePlatform()) return;

    let cancelled = false;
    let removeListener: (() => void) | null = null;

    const handleLink = (url: string) => {
      if (!url.startsWith(APP_LINK_PREFIX)) return;

      const query = new URLSearchParams(url.split('?')[1] ?? '');
      const error = query.get('google_error');
      const code = query.get('google_code');

      if (error) {
        setNotice(MESSAGES[error] ?? MESSAGES.failed);
        return;
      }
      if (!code || handledCodes.current.has(code)) return;
      handledCodes.current.add(code);

      const verifier = takePkceVerifier();
      if (!verifier) {
        setNotice(MESSAGES.failed);
        return;
      }

      setNotice({ tone: 'info', text: 'Menyelesaikan proses masuk dengan Google…' });
      loginWithGoogleCode(code, verifier).catch((err: unknown) => {
        setNotice({
          tone: 'error',
          text: err instanceof ApiError ? err.message : MESSAGES.failed.text,
        });
      });
    };

    void App.addListener('appUrlOpen', (event) => handleLink(event.url)).then((handle) => {
      if (cancelled) void handle.remove();
      else removeListener = () => void handle.remove();
    });

    // Aplikasi dibuka dari keadaan tertutup lewat tautan.
    void App.getLaunchUrl().then((launch) => {
      if (launch?.url) handleLink(launch.url);
    });

    return () => {
      cancelled = true;
      removeListener?.();
    };
  }, [loginWithGoogleCode]);

  return notice;
}