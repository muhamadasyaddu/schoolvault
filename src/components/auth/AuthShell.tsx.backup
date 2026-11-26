
import type { ReactNode } from 'react';

const POINTS = [
  'Setiap kegiatan memiliki nomor arsip yang dapat ditelusuri.',
  'Dokumen resmi melalui proses verifikasi admin arsip.',
  'Perubahan dan aktivitas akun dicatat sesuai mekanisme sistem.',
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="auth-brand">
          <img
            src={`${import.meta.env.BASE_URL}logo-sekolah.png`}
            alt="Logo SMK Informatika Utama"
            width="50"
            height="50"
            className="auth-brand-logo"
          />

          <div className="auth-brand-copy">
            <span className="auth-brand-name">SchoolVault</span>
            <span className="auth-brand-caption">
              INSTITUTIONAL ARCHIVE
            </span>
          </div>
        </div>

        <div className="auth-aside-body">
          <span className="auth-rule" aria-hidden="true" />

          <p className="auth-overline">
            ARSIP DIGITAL SEKOLAH
          </p>

          <h2 className="auth-statement">
            Menjaga rekam jejak.
            <br />
            Merawat memori institusi.
          </h2>

          <p className="auth-lede">
            Satu ruang terstruktur untuk menyimpan proposal, surat,
            laporan, dan dokumentasi kegiatan SMK Informatika Utama.
            Setiap arsip disusun agar mudah ditemukan dan ditelusuri
            kembali.
          </p>

          <div className="auth-points-heading">
            Prinsip pengelolaan arsip
          </div>

          <ol className="auth-points">
            {POINTS.map((text, index) => (
              <li key={text}>
                <span className="auth-point-index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="auth-aside-footer">
          <span>SMK Informatika Utama</span>
          <span className="auth-footer-separator" aria-hidden="true">
            /
          </span>
          <span>Tahun Ajaran 2026/2027</span>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-panel">
          {children}
        </div>

        <p className="auth-main-foot">
          Akses sistem diberikan kepada warga sekolah yang telah
          melalui proses verifikasi.
        </p>
      </main>
    </div>
  );
}