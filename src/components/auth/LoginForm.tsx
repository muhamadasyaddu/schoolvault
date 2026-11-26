import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../lib/api';
import { useAuth } from '../../auth/authContext';
import { isGoogleLoginAvailable } from '../../lib/googleLogin';
import { GoogleButton } from './GoogleButton';
import { PasswordField, TextField } from './fields';
import type { AuthNotice } from './useGoogleReturn';

interface LoginFormProps {
  onSwitchToRegister: () => void;
  notice?: AuthNotice | null;
}

export function LoginForm({ onSwitchToRegister, notice = null }: LoginFormProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const banner: AuthNotice | null = error ? { tone: 'error', text: error } : notice;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password, remember);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setError(
          err.retryAfter
            ? `Terlalu banyak percobaan masuk. Coba lagi dalam ${err.retryAfter} detik.`
            : 'Terlalu banyak percobaan masuk. Coba lagi beberapa saat lagi.'
        );
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Terjadi kesalahan. Silakan coba lagi.');
      }
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="auth-header">
        <p className="auth-eyebrow">Akses Sistem</p>
        <h1 className="auth-title">Masuk ke SchoolVault</h1>
        <p className="auth-subtitle">Gunakan akun yang telah diverifikasi oleh admin arsip.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {banner && (
          <div
            className={`auth-alert auth-alert--${banner.tone}`}
            role={banner.tone === 'error' ? 'alert' : 'status'}
          >
            {banner.text}
          </div>
        )}

        <TextField
          id="login-email"
          label="Alamat email"
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@sekolah.sch.id"
          disabled={submitting}
        />

        <PasswordField
          id="login-password"
          label="Kata sandi"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={submitting}
        />

        <label className="auth-check">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={submitting}
          />
          <span>Tetap masuk di perangkat ini</span>
        </label>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              <span>Memverifikasi…</span>
            </>
          ) : (
            'Masuk'
          )}
        </button>
      </form>

      {isGoogleLoginAvailable() && (
        <div className="auth-alt">
          <div className="auth-divider" role="separator">
            <span>atau</span>
          </div>
          <GoogleButton disabled={submitting} />
        </div>
      )}

      <p className="auth-switch">
        Belum memiliki akun?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToRegister}>
          Ajukan akses
        </button>
      </p>
    </>
  );
}