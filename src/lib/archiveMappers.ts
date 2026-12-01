import type {
  AuditLog,
  Category,
  DocumentItem,
  DocumentType,
  DocumentVersion,
  EventItem,
  EventStatus,
  MediaItem,
  UserRole,
  Visibility,
} from '../types';

/* ------------------------------------------------------------------ */
/* Bentuk data dari API                                                */
/* ------------------------------------------------------------------ */

export interface ApiVersion {
  id: number;
  document_id: number;
  version_number: number;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  change_note: string | null;
  uploaded_by: string | null;
  uploaded_at: string | null;
  download_url: string;
  preview_url: string | null;
}

export interface ApiDocument {
  id: number;
  event_id: number;
  title: string;
  doc_type: string;
  description: string | null;
  status: DocumentItem['status'];
  visibility: Visibility;
  current_version: number;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
  versions?: ApiVersion[];
}

export interface ApiMedia {
  id: number;
  event_id: number;
  type: 'photo' | 'video';
  title: string;
  description: string | null;
  photographer: string | null;
  captured_at: string | null;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  uploaded_by: string | null;
  created_at: string | null;
  url: string;
  download_url: string;
}

export interface ApiEvent {
  id: number;
  code: string;
  title: string;
  description: string | null;
  category_id: number;
  category_name?: string | null;
  academic_year: string;
  year: number;
  start_date: string;
  end_date: string;
  location: string | null;
  organizer: string | null;
  responsible_person: string | null;
  status: EventStatus;
  visibility: Visibility;
  rejection_reason: string | null;
  tags?: string[];
  created_by?: string | null;
  created_at: string | null;
  approved_at: string | null;
  approved_by?: string | null;
  deleted_at: string | null;
  documents?: ApiDocument[];
  media?: ApiMedia[];
  abilities: {
    update: boolean;
    submit: boolean;
    review: boolean;
    delete: boolean;
    restore: boolean;
    force_delete: boolean;
  };
}

export interface ApiCategory {
  id: number;
  name: string;
  group: string;
  events_count: number;
}

export interface ApiAuditLog {
  id: number;
  user_id: number | null;
  user_name: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  entity_label: string | null;
  description: string;
  ip_address: string | null;
  created_at: string | null;
}

/* ------------------------------------------------------------------ */
/* Format tampilan                                                     */
/* ------------------------------------------------------------------ */

const pad = (n: number): string => String(n).padStart(2, '0');

/** "2026-11-28" menurut jam perangkat. */
export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** "2026-11-28 14:05" menurut jam perangkat. */
export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
};

/** Gambar sampul sederhana untuk video (video tidak punya thumbnail dari server). */
const VIDEO_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><rect width="160" height="90" fill="#0f172a"/><polygon points="68,30 68,60 96,45" fill="#e2e8f0"/></svg>'
  );

/* ------------------------------------------------------------------ */
/* Pemetaan                                                            */
/* ------------------------------------------------------------------ */

export const mapApiVersion = (v: ApiVersion): DocumentVersion => ({
  id: String(v.id),
  documentId: String(v.document_id),
  versionNumber: v.version_number,
  fileName: v.file_name,
  fileSize: formatBytes(v.size_bytes),
  uploadedBy: v.uploaded_by ?? '-',
  uploadedAt: formatDateTime(v.uploaded_at),
  changeNote: v.change_note ?? '',
  mimeType: v.mime_type,
  sha256: v.sha256,
  downloadUrl: v.download_url,
  previewUrl: v.preview_url,
});

export const mapApiDocument = (d: ApiDocument, eventCode: string): DocumentItem => ({
  id: String(d.id),
  eventId: eventCode,
  category: d.doc_type,
  title: d.title,
  docType: d.doc_type as DocumentType,
  description: d.description ?? '',
  currentVersion: d.current_version,
  versions: (d.versions ?? []).map(mapApiVersion).sort((a, b) => a.versionNumber - b.versionNumber),
  uploadedBy: d.created_by ?? '-',
  status: d.status,
  visibility: d.visibility,
  createdAt: formatDate(d.created_at),
  updatedAt: formatDate(d.updated_at),
});

export const mapApiMedia = (m: ApiMedia, eventCode: string): MediaItem => ({
  id: String(m.id),
  eventId: eventCode,
  title: m.title,
  type: m.type,
  thumbnailUrl: m.type === 'video' ? VIDEO_PLACEHOLDER : m.url,
  description: m.description ?? '',
  capturedAt: m.captured_at ?? formatDate(m.created_at),
  photographer: m.photographer ?? '',
  uploadedBy: m.uploaded_by ?? '-',
  fileSize: formatBytes(m.size_bytes),
  dimensions: m.width && m.height ? `${m.width} x ${m.height}` : undefined,
  createdAt: formatDate(m.created_at),
  fileName: m.file_name,
  mimeType: m.mime_type,
  fileUrl: m.url,
  downloadUrl: m.download_url,
});

export const mapApiEvent = (e: ApiEvent): EventItem => ({
  id: e.code,
  dbId: e.id,
  title: e.title,
  description: e.description ?? '',
  categoryId: String(e.category_id),
  categoryName: e.category_name ?? '',
  academicYear: e.academic_year,
  year: e.year,
  startDate: e.start_date,
  endDate: e.end_date,
  location: e.location ?? '',
  organizer: e.organizer ?? '',
  responsiblePerson: e.responsible_person ?? '',
  status: e.status,
  rejectionReason: e.rejection_reason ?? undefined,
  visibility: e.visibility,
  tags: e.tags ?? [],
  createdBy: e.created_by ?? '-',
  createdAt: formatDate(e.created_at),
  approvedAt: e.approved_at ? formatDate(e.approved_at) : undefined,
  approvedBy: e.approved_by ?? undefined,
  documents: (e.documents ?? []).map((d) => mapApiDocument(d, e.code)),
  media: (e.media ?? []).map((m) => mapApiMedia(m, e.code)),
  isDeleted: e.deleted_at !== null,
  deletedAt: e.deleted_at ? formatDate(e.deleted_at) : undefined,
  abilities: {
    update: e.abilities.update,
    submit: e.abilities.submit,
    review: e.abilities.review,
    delete: e.abilities.delete,
    restore: e.abilities.restore,
    forceDelete: e.abilities.force_delete,
  },
});

export const mapApiCategory = (c: ApiCategory): Category => ({
  id: String(c.id),
  name: c.name,
  group: c.group as Category['group'],
  count: c.events_count,
});

const AUDIT_ACTIONS: string[] = [
  'CREATE', 'UPDATE', 'UPLOAD', 'VERIFY_APPROVE', 'VERIFY_REJECT', 'RESTORE', 'DELETE', 'DOWNLOAD',
];
const AUDIT_ENTITIES: string[] = ['EVENT', 'DOCUMENT', 'MEDIA', 'SYSTEM'];

export const mapApiAuditLog = (l: ApiAuditLog): AuditLog => ({
  id: String(l.id),
  userId: l.user_id === null ? '' : String(l.user_id),
  userName: l.user_name,
  userRole: l.user_role as UserRole,
  action: (AUDIT_ACTIONS.includes(l.action) ? l.action : 'UPDATE') as AuditLog['action'],
  entityType: (AUDIT_ENTITIES.includes(l.entity_type) ? l.entity_type : 'SYSTEM') as AuditLog['entityType'],
  entityId: l.entity_id === null ? '-' : String(l.entity_id),
  entityTitle: l.entity_label ?? '-',
  description: l.description,
  ipAddress: l.ip_address ?? '-',
  timestamp: formatDateTime(l.created_at),
});