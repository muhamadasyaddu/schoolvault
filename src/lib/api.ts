import type { AuditLog, Category, DocumentItem, EventItem, User, UserRole, Visibility } from '../types';
import { isNativePlatform, tokenStorage } from './tokenStorage';
import { mapApiAuditLog, mapApiCategory, mapApiDocument, mapApiEvent } from './archiveMappers';
import type { ApiAuditLog, ApiCategory, ApiDocument, ApiEvent } from './archiveMappers';

const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000/api'
).replace(/\/+$/, '');

/** Alamat server (tanpa path) yang dipakai aplikasi ini. Ditampilkan di dashboard agar mudah dicek. */
export const API_HOST: string = (() => {
  try {
    return new URL(API_URL).host;
  } catch {
    return API_URL;
  }
})();

const REQUEST_TIMEOUT_MS = 15000;
const UPLOAD_TIMEOUT_MS = 180000;
const MAX_PAGES = 20;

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

/** Pesan yang enak dibaca: kesalahan isian pertama bila ada, kalau tidak pesan umumnya. */
export function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    const first = Object.values(err.errors)[0]?.[0];
    return first ?? err.message;
  }
  return err instanceof Error ? err.message : 'Terjadi kesalahan yang tidak diketahui.';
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
  /** Objek biasa dikirim sebagai JSON; FormData dikirim sebagai multipart (unggah berkas). */
  body?: unknown;
  /** false untuk endpoint publik (login/register). */
  auth?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers: Record<string, string> = { Accept: 'application/json' };
  // Untuk multipart, Content-Type dibiarkan kosong agar browser mengisi boundary-nya.
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  if (auth) {
    const token = await tokenStorage.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), isForm ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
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

/** Isian kegiatan yang dikirim ke API. */
export interface EventPayload {
  title: string;
  description: string;
  category_id: number;
  start_date: string;
  end_date: string;
  location: string;
  organizer: string;
  responsible_person: string;
  visibility: Visibility;
  tags: string[];
}

interface Page<T> {
  data: T[];
  meta?: { current_page: number; last_page: number };
}

export const api = {
  /* ------------------------------ Autentikasi ------------------------------ */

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

  /* ------------------------- Khusus Super Admin: akun ------------------------- */

  adminListUsers(status: AccountStatus | 'all'): Promise<{ users: ManagedUser[]; counts: AccountCounts }> {
    return request(`/admin/users?status=${status}`);
  },

  async adminApproveUser(id: number, role: AssignableRole): Promise<void> {
    await request<unknown>(`/admin/users/${id}/approve`, { method: 'POST', body: { role } });
  },

  async adminRejectUser(id: number): Promise<void> {
    await request<unknown>(`/admin/users/${id}/reject`, { method: 'POST' });
  },

  async adminSuspendUser(id: number): Promise<void> {
    await request<unknown>(`/admin/users/${id}/suspend`, { method: 'POST' });
  },

  /* ------------------------------ Arsip: membaca ------------------------------ */

  async listCategories(): Promise<Category[]> {
    const res = await request<{ data: ApiCategory[] }>('/categories');
    return res.data.map(mapApiCategory);
  },

  /** Mengambil semua halaman kegiatan (dokumen dan media sudah ikut). */
  async listEvents(options: { trashedOnly?: boolean } = {}): Promise<EventItem[]> {
    const items: EventItem[] = [];
    let page = 1;
    let lastPage = 1;

    do {
      const query = new URLSearchParams({ per_page: '100', page: String(page) });
      if (options.trashedOnly) query.set('trashed', 'only');

      const res = await request<Page<ApiEvent>>(`/events?${query.toString()}`);
      items.push(...res.data.map(mapApiEvent));

      lastPage = res.meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage && page <= MAX_PAGES);

    return items;
  },

  /** Dokumen dengan tautan unduhan yang baru ditandatangani. */
  async getDocument(id: number, eventCode: string): Promise<DocumentItem> {
    const res = await request<{ data: ApiDocument }>(`/documents/${id}`);
    return mapApiDocument(res.data, eventCode);
  },

  /** Khusus admin: catatan audit terbaru (maks. 300). */
  async listAuditLogs(): Promise<AuditLog[]> {
    const items: AuditLog[] = [];
    let page = 1;
    let lastPage = 1;

    do {
      const res = await request<Page<ApiAuditLog>>(`/audit-logs?per_page=100&page=${page}`);
      items.push(...res.data.map(mapApiAuditLog));
      lastPage = res.meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage && page <= 3);

    return items;
  },

  /* ----------------------------- Arsip: menulis ----------------------------- */

  async createEvent(payload: EventPayload): Promise<EventItem> {
    const res = await request<{ data: ApiEvent }>('/events', { method: 'POST', body: payload });
    return mapApiEvent(res.data);
  },

  async updateEvent(id: number, payload: EventPayload): Promise<EventItem> {
    const res = await request<{ data: ApiEvent }>(`/events/${id}`, { method: 'PUT', body: payload });
    return mapApiEvent(res.data);
  },

  async submitEvent(id: number): Promise<void> {
    await request<unknown>(`/events/${id}/submit`, { method: 'POST' });
  },

  async approveEvent(id: number): Promise<void> {
    await request<unknown>(`/events/${id}/approve`, { method: 'POST' });
  },

  async rejectEvent(id: number, reason: string): Promise<void> {
    await request<unknown>(`/events/${id}/reject`, { method: 'POST', body: { reason } });
  },

  /** Pindah ke Recycle Bin. */
  async trashEvent(id: number): Promise<void> {
    await request<unknown>(`/events/${id}`, { method: 'DELETE' });
  },

  async restoreEvent(id: number): Promise<void> {
    await request<unknown>(`/events/${id}/restore`, { method: 'POST' });
  },

  /** Hapus permanen (Super Admin, hanya dari Recycle Bin). */
  async forceDeleteEvent(id: number): Promise<void> {
    await request<unknown>(`/events/${id}/force`, { method: 'DELETE' });
  },

  async uploadDocument(eventId: number, form: FormData): Promise<void> {
    await request<unknown>(`/events/${eventId}/documents`, { method: 'POST', body: form });
  },

  async addDocumentVersion(documentId: number, form: FormData): Promise<void> {
    await request<unknown>(`/documents/${documentId}/versions`, { method: 'POST', body: form });
  },

  async uploadMedia(eventId: number, form: FormData): Promise<void> {
    await request<unknown>(`/events/${eventId}/media`, { method: 'POST', body: form });
  },
};