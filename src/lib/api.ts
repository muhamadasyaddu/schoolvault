import type { User, UserRole } from '../types';
import { isNativePlatform, tokenStorage } from './tokenStorage';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api'
).replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 15000;

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  code: string | null;
  errors: FieldErrors;
  retryAfter: number | null;

  constructor(
    message: string,
    status: number,
    options: { code?: string | null; errors?: FieldErrors; retryAfter?: number | null } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = options.code ?? null;
    this.errors = options.errors ?? {};
    this.retryAfter = options.retryAfter ?? null;
  }
}

/** Bentuk user dari backend. */
interface ApiUser {
  id: number | string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  department: string | null;
}

export const mapApiUser = (u: ApiUser): User => ({
  id: String(u.id),
  name: u.name,
  email: u.email,
  role: u.role,
  department: u.department ?? '',
  avatarText:
    u.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '?',
});

let unauthorizedHandler: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** false untuk endpoint publik (login/register). */
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = await tokenStorage.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'omit',
    });
  } catch (cause) {
    if (import.meta.env.DEV) {
      console.error('[SchoolVault] Gagal menghubungi API:', `${API_URL}${path}`, cause);
    }
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.', 0);
  } finally {
    clearTimeout(timer);
  }

  const data = await response
    .json()
    .then((json) => json as Record<string, unknown>)
    .catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && auth) {
      await tokenStorage.clear();
      unauthorizedHandler?.();
    }

    const retryHeader = Number(response.headers.get('Retry-After'));
    throw new ApiError(
      typeof data?.message === 'string' ? data.message : 'Terjadi kesalahan pada server.',
      response.status,
      {
        code: typeof data?.code === 'string' ? data.code : null,
        errors: (data?.errors as FieldErrors | undefined) ?? {},
        retryAfter: Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : null,
      }
    );
  }

  return data as T;
}

export type AccountStatus = 'pending' | 'active' | 'rejected' | 'suspended';
export type AssignableRole = Exclude<UserRole, 'super_admin'>;

/** Akun pengguna sebagaimana dikelola Super Admin. */
export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  department: string | null;
  created_at: string | null;
  last_login_at: string | null;
  via_google: boolean;
}

export interface AccountCounts {
  pending: number;
  active: number;
  rejected: number;
  suspended: number;
}

export interface RegisterPayload {
  name: string;
  email: string;
  department: string;
  password: string;
  password_confirmation: string;
}

export const api = {
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: ApiUser }>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password, platform: isNativePlatform() ? 'android' : 'web' },
    });
    return { token: res.token, user: mapApiUser(res.user) };
  },

  async register(payload: RegisterPayload): Promise<string> {
    const res = await request<{ message: string }>('/auth/register', {
      method: 'POST',
      auth: false,
      body: payload,
    });
    return res.message;
  },

  async me(): Promise<User> {
    const res = await request<{ user: ApiUser }>('/auth/me');
    return mapApiUser(res.user);
  },

  async logout(): Promise<void> {
    await request<unknown>('/auth/logout', { method: 'POST' });
  },

  /** Alamat awal alur Google (backend lalu mengalihkan ke Google). */
  googleStartUrl(options: { platform?: 'android'; challenge?: string } = {}): string {
    const query = new URLSearchParams();
    if (options.platform) query.set('platform', options.platform);
    if (options.challenge) query.set('challenge', options.challenge);
    const suffix = query.toString();
    return `${API_URL}/auth/google/redirect${suffix ? `?${suffix}` : ''}`;
  },

  /** Menukar kode sekali pakai dari backend menjadi token sesi. */
  async googleExchange(code: string, verifier?: string): Promise<{ token: string; user: User }> {
    const res = await request<{ token: string; user: ApiUser }>('/auth/google/exchange', {
      method: 'POST',
      auth: false,
      body: verifier ? { code, verifier } : { code },
    });
    return { token: res.token, user: mapApiUser(res.user) };
  },

  /** Khusus Super Admin: daftar akun beserta jumlah per status. */
  adminListUsers(status: AccountStatus | 'all'): Promise<{ users: ManagedUser[]; counts: AccountCounts }> {
    return request(`/admin/users?status=${status}`);
  },

  /** Khusus Super Admin: menyetujui / mengaktifkan akun dan menetapkan role. */
  async adminApproveUser(id: number, role: AssignableRole): Promise<void> {
    await request<unknown>(`/admin/users/${id}/approve`, { method: 'POST', body: { role } });
  },

  async adminRejectUser(id: number): Promise<void> {
    await request<unknown>(`/admin/users/${id}/reject`, { method: 'POST' });
  },

  async adminSuspendUser(id: number): Promise<void> {
    await request<unknown>(`/admin/users/${id}/suspend`, { method: 'POST' });
  },
};