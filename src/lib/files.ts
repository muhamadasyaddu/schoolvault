import { Browser } from '@capacitor/browser';
import { isNativePlatform } from './tokenStorage';

/**
 * Membuka berkas dari server.
 * Android : browser sistem (WebView tidak menangani unduhan).
 * Web     : pratinjau di tab baru, unduhan langsung di halaman yang sama.
 */
export async function openFile(url: string, mode: 'download' | 'preview'): Promise<void> {
  if (isNativePlatform()) {
    await Browser.open({ url });
    return;
  }

  if (mode === 'preview') {
    window.open(url, '_blank', 'noopener');
    return;
  }

  window.location.assign(url);
}