/**
 * PKCE untuk login Google di Android.
 *
 * Aplikasi membuat "verifier" acak yang hanya diketahui aplikasi itu sendiri.
 * Backend hanya menerima hash-nya ("challenge"). Kode sekali pakai yang
 * dikirim lewat tautan aplikasi baru bisa ditukar bila verifier yang benar
 * ikut dikirim, sehingga aplikasi lain yang mencegat tautan tidak berguna.
 */
const STORAGE_KEY = 'sv_google_pkce';
const MAX_AGE_MS = 10 * 60 * 1000;

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const random = new Uint8Array(32);
  crypto.getRandomValues(random);

  const verifier = toBase64Url(random);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));

  return { verifier, challenge: toBase64Url(new Uint8Array(digest)) };
}

export function savePkceVerifier(verifier: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ verifier, createdAt: Date.now() }));
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

/** Mengambil verifier sekali saja, lalu menghapusnya. */
export function takePkceVerifier(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    if (!raw) return null;

    const saved = JSON.parse(raw) as { verifier?: string; createdAt?: number };
    if (!saved.verifier || !saved.createdAt || Date.now() - saved.createdAt > MAX_AGE_MS) {
      return null;
    }
    return saved.verifier;
  } catch {
    return null;
  }
}