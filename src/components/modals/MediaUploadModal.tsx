/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { formatBytes } from '../../lib/archiveMappers';
import { X, Image as ImageIcon, Film, Upload } from 'lucide-react';

export interface MediaUploadInput {
  file: File;
  title: string;
  description: string;
  photographer: string;
  /** Format "YYYY-MM-DDTHH:MM" atau kosong. */
  capturedAt: string;
}

interface MediaUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  /** Mengembalikan true bila server berhasil menyimpan. */
  onUploadMedia: (data: MediaUploadInput) => Promise<boolean>;
}

const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
];
const DEFAULT_PHOTOGRAPHER = 'Tim Dokumentasi OSIS';

export const MediaUploadModal: React.FC<MediaUploadModalProps> = ({
  isOpen,
  onClose,
  eventTitle,
  onUploadMedia,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [title, setTitle] = useState('');
  const [photographer, setPhotographer] = useState(DEFAULT_PHOTOGRAPHER);
  const [capturedAt, setCapturedAt] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const isVideo = file?.type.startsWith('video/') ?? false;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;

    if (!ALLOWED_TYPES.includes(picked.type)) {
      setFile(null);
      setFileError('Jenis berkas tidak didukung. Gunakan JPG, PNG, WEBP, GIF, MP4, WEBM, atau MOV.');
      return;
    }

    const limit = picked.type.startsWith('video/') ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES;
    if (picked.size > limit) {
      setFile(null);
      setFileError(`Ukuran ${picked.type.startsWith('video/') ? 'video' : 'foto'} maksimal ${limit / (1024 * 1024)} MB.`);
      return;
    }

    setFile(picked);
    setFileError('');
    if (!title) setTitle(picked.name.replace(/\.[^/.]+$/, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;

    if (!file) {
      setFileError('Pilih foto atau video terlebih dahulu.');
      return;
    }
    if (!title.trim()) return;

    setBusy(true);
    const saved = await onUploadMedia({
      file,
      title: title.trim(),
      description: description.trim(),
      photographer: photographer.trim() || 'Dokumentasi Sekolah',
      capturedAt,
    });
    setBusy(false);

    if (saved) {
      setFile(null);
      setFileError('');
      setTitle('');
      setPhotographer(DEFAULT_PHOTOGRAPHER);
      setCapturedAt('');
      setDescription('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-xs">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>Unggah Dokumentasi Media</span>
            </h3>
            <p className="text-xs text-slate-500 truncate max-w-xs">{eventTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Pilih Foto / Video <span className="text-rose-500">*</span>
            </label>
            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl p-4 text-center cursor-pointer bg-slate-50 relative">
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                aria-label="Pilih foto atau video"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              {isVideo ? (
                <Film className="w-8 h-8 text-indigo-500 mx-auto mb-1" />
              ) : (
                <ImageIcon className="w-8 h-8 text-indigo-500 mx-auto mb-1" />
              )}
              <div className="font-semibold text-slate-800 break-all">
                {file ? file.name : 'Belum ada berkas dipilih'}
              </div>
              <div className="text-[11px] text-slate-400">
                {file
                  ? `${isVideo ? 'Video' : 'Foto'} · ${formatBytes(file.size)} · Klik untuk ganti`
                  : 'Foto maks. 15 MB, video maks. 100 MB'}
              </div>
            </div>
            {fileError && (
              <p role="alert" className="mt-1.5 text-rose-600 font-medium">
                {fileError}
              </p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Judul / Keterangan Media <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Upacara Pembukaan & Tendangan Pertama"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Fotografer</label>
              <input
                type="text"
                maxLength={150}
                value={photographer}
                onChange={(e) => setPhotographer(e.target.value)}
                placeholder="Ahmad Faiz (OSIS)"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Waktu Pengambilan</label>
              <input
                type="datetime-local"
                value={capturedAt}
                onChange={(e) => setCapturedAt(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Deskripsi Singkat</label>
            <textarea
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan momen penting pada foto/video..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm disabled:opacity-60"
            >
              {busy ? 'Mengunggah…' : 'Simpan Media'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};