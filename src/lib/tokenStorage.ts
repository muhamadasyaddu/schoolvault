import { Capacitor } from '@capacitor/core';

/**
 * Penyimpanan token autentikasi.
 *
 * Semua fungsi dibuat async agar kelak penyimpanan Android bisa diganti
 * ke secure storage (Keystore) hanya dengan mengubah file ini.
 *
 * Web   : sessionStorage (hilang saat tab ditutup) atau localStorage
 *         bila pengguna mencentang "Tetap masuk di perangkat ini".
 * Native: localStorage di dalam sandbox aplikasi.
 */
const KEY = 'sv_auth_token';

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();

export const tokenStorage = {
  async get(): Promise<string | null> {
    try {
      return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
    } catch {
      return null;
    }
  },

  async set(token: string, persistent: boolean): Promise<void> {
    await tokenStorage.clear();
    try {
      const usePersistent = persistent || isNativePlatform();
      (usePersistent ? localStorage : sessionStorage).setItem(KEY, token);
    } catch {
      /* penyimpanan ga tersedia; sesi hanya hidup di memori */
    }
  },

  async clear(): Promise<void> {
    try {
      sessionStorage.removeItem(KEY);
      localStorage.removeItem(KEY);
    } catch {
      /* diabaikan */
    }
  },
};