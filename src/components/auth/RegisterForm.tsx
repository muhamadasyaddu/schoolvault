import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Circle, CircleCheck } from 'lucide-react';
import { ApiError } from '../../lib/api';
import type { FieldErrors } from '../../lib/api';
import { useAuth } from '../../auth/authContext';
import { PasswordField, TextField } from './fields';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

const rules = (password: string) => [
  { label: 'Minimal 10 karakter', ok: password.length >= 10 },
  { label: 'Memuat huruf besar dan huruf kecil', ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
  { label: 'Memuat angka', ok: /\d/.test(password) },
];

export function RegisterForm({ onSwitchToLogin }: RegisterFormProps) {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const passwordRules = rules(password);
  const first = (key: string) => errors[key]?.[0];

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (name.trim().length < 3) next.name = ['Nama lengkap minimal 3 karakter.'];
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = ['Format email tidak valid.'];
    if (department.trim().length < 2) next.department = ['Unit atau jabatan wajib diisi.'];
    if (!passwordRules.every((r) => r.ok)) next.password = ['Kata sandi belum memenuhi seluruh ketentuan.'];
    if (confirmation !== password) next.password_confirmation = ['Konfirmasi kata sandi tidak sama.'];
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const clientErrors = validate();
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const message = await register({
        name: name.trim(),
        email: email.trim(),
        department: department.trim(),
        password,
        password_confirmation: confirmation,
      });
      setPassword('');
      setConfirmation('');
      setDoneMessage(message);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors(err.errors);
        setFormError(Object.keys(err.errors).length ? null : err.message);
      } else if (err instanceof ApiError && err.status === 429) {
        setFormError('Terlalu banyak permohonan dari perangkat ini. Coba lagi nanti.');
      } else if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (doneMessage) {
    return (
      <div className="auth-done">
        <CircleCheck size={30} strokeWidth={1.6} className="auth-done-icon" aria-hidden="true" />
        <h1 className="auth-title">Permohonan diterima</h1>
        <p className="auth-subtitle">{doneMessage}</p>
        <button type="button" className="auth-submit" onClick={onSwitchToLogin}>
          Kembali ke halaman masuk
        </button>
      </div>
    );
  }

  return (
    <>
      <header className="auth-header">
        <p className="auth-eyebrow">Pengajuan Akses</p>
        <h1 className="auth-title">Buat akun SchoolVault</h1>
        <p className="auth-subtitle">
          Akun baru akan diverifikasi dan ditetapkan hak aksesnya oleh admin arsip.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="auth-form">
        {formError && (
          <div className="auth-alert" role="alert">
            {formError}
          </div>
        )}

        <TextField
          id="reg-name"
          label="Nama lengkap"
          name="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={first('name')}
          disabled={submitting}
        />

        <TextField
          id="reg-email"
          label="Alamat email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={first('email')}
          disabled={submitting}
        />

        <TextField
          id="reg-department"
          label="Unit atau jabatan"
          name="department"
          autoComplete="organization-title"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Contoh: Pengurus OSIS, Guru, Tata Usaha"
          error={first('department')}
          disabled={submitting}
        />

        <PasswordField
          id="reg-password"
          label="Kata sandi"
          name="new-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={first('password')}
          disabled={submitting}
        />

        <ul className="auth-rules" aria-label="Ketentuan kata sandi">
          {passwordRules.map((rule) => (
            <li key={rule.label} className={rule.ok ? 'ok' : undefined}>
              {rule.ok ? (
                <Check size={13} strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Circle size={13} strokeWidth={1.8} aria-hidden="true" />
              )}
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>

        <PasswordField
          id="reg-confirmation"
          label="Konfirmasi kata sandi"
          name="password_confirmation"
          autoComplete="new-password"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          error={first('password_confirmation')}
          disabled={submitting}
        />

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? (
            <>
              <span className="auth-spinner" aria-hidden="true" />
              <span>Mengirim…</span>
            </>
          ) : (
            'Daftar Sekarang'
          )}
        </button>
      </form>

      <p className="auth-switch">
        Sudah memiliki akun?{' '}
        <button type="button" className="auth-link" onClick={onSwitchToLogin}>
          Masuk
        </button>
      </p>
    </>
  );
}