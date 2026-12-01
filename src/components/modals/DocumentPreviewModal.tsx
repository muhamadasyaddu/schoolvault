/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import type { DocumentItem, DocumentVersion } from '../../types';
import { X, Download, FileText, ShieldCheck, Eye } from 'lucide-react';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: DocumentItem | null;
  onOpenFile: (doc: DocumentItem, version: DocumentVersion, mode: 'download' | 'preview') => void;
}

const VISIBILITY_LABEL: Record<DocumentItem['visibility'], string> = {
  PUBLIC: 'Publik (Warga Sekolah)',
  INTERNAL: 'Internal Terbatas (Panitia & Guru)',
  RESTRICTED: 'Restricted (TU / Pimpinan)',
};

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  document,
  onOpenFile,
}) => {
  if (!isOpen || !document) return null;

  const latest = document.versions[document.versions.length - 1];
  const canPreview = Boolean(latest?.previewUrl);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top bar */}
        <div className="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-xs font-mono font-medium text-slate-300 truncate">
              {latest?.fileName ?? 'Dokumen'}
            </span>
            <span className="text-xs bg-slate-800 text-indigo-300 px-2 py-0.5 rounded font-mono shrink-0">
              V{document.currentVersion}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {latest && canPreview && (
              <button
                type="button"
                onClick={() => onOpenFile(document, latest, 'preview')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Buka Pratinjau</span>
              </button>
            )}
            {latest && (
              <button
                type="button"
                onClick={() => onOpenFile(document, latest, 'download')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Berkas</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Detail berkas */}
        <div className="p-6 sm:p-8 overflow-y-auto bg-slate-50 space-y-5 text-xs text-slate-700">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold text-slate-500 tracking-wider uppercase">
              {document.docType}
            </span>
            <h3 className="text-lg font-bold text-slate-900">{document.title}</h3>
            {document.description && <p className="leading-relaxed">{document.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border border-slate-200 rounded-xl p-4">
            <div>
              Hak akses: <span className="font-semibold">{VISIBILITY_LABEL[document.visibility]}</span>
            </div>
            <div>
              Versi aktif: <span className="font-semibold font-mono">V{document.currentVersion}</span>
            </div>
            <div>
              Diunggah oleh: <span className="font-semibold">{document.uploadedBy}</span>
            </div>
            <div>
              Ukuran berkas: <span className="font-semibold">{latest?.fileSize ?? '-'}</span>
            </div>
            <div>
              Diperbarui: <span className="font-semibold">{latest?.uploadedAt ?? document.updatedAt}</span>
            </div>
            <div>
              Jenis berkas: <span className="font-semibold">{latest?.mimeType ?? '-'}</span>
            </div>
            {latest?.changeNote && (
              <div className="sm:col-span-2">
                Catatan versi: <span className="font-semibold italic">"{latest.changeNote}"</span>
              </div>
            )}
          </div>

          {latest?.sha256 && (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 flex items-start gap-2 text-emerald-800">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-bold block">Checksum SHA-256 tercatat di server</span>
                <span className="text-[11px] font-mono break-all text-emerald-900">{latest.sha256}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};