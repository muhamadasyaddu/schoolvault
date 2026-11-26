/**
 * Tombol "Masuk dengan Google" tampil di web dan Android.
 *
 * Web     : browser dialihkan ke backend lalu ke Google.
 * Android : Google dibuka di browser sistem (Chrome Custom Tab), bukan di
 *           WebView tertanam, lalu kembali ke aplikasi lewat tautan
 *           schoolvault://auth.
 *
 * Matikan dengan VITE_GOOGLE_LOGIN=false pada file .env.
 */
export const isGoogleLoginAvailable = (): boolean =>
  import.meta.env.VITE_GOOGLE_LOGIN !== 'false';