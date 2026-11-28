import {
  AnnouncementPriority,
  InformationCategory,
  PreparationCategory,
} from '../../core/models/public.models';

export type SubBatchTabId =
  | 'agenda'
  | 'route'
  | 'checklist'
  | 'parking'
  | 'activities'
  | 'information'
  | 'emergency'
  | 'announcements';

export interface SubBatchTabDefinition {
  id: SubBatchTabId;
  label: string;
}

export const SUB_BATCH_TABS: SubBatchTabDefinition[] = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'route', label: 'Factory Visit Route' },
  { id: 'checklist', label: 'Safety & Preparation' },
  { id: 'parking', label: 'Parkir' },
  { id: 'activities', label: 'Aktivitas' },
  { id: 'information', label: 'Venue Information' },
  { id: 'emergency', label: 'Emergency Contacts' },
  { id: 'announcements', label: 'Pengumuman' },
];

export const PREPARATION_CATEGORY_LABELS: Record<PreparationCategory, string> = {
  DOCUMENTS: 'Dokumen & Identitas',
  DRESS_CODE: 'Pakaian & Alas Kaki',
  ARRIVAL: 'Kedatangan & Gerbang',
  PERSONAL_ITEMS: 'Barang Pribadi',
  OTHER: 'Lainnya',
};

export const INFORMATION_CATEGORY_LABELS: Record<InformationCategory, string> = {
  OVERVIEW: 'Ringkasan',
  VISITOR_RULES: 'Tata Tertib Pengunjung',
  DRESS_CODE: 'Aturan Berpakaian',
  ACCESSIBILITY: 'Aksesibilitas',
  FOOD_BEVERAGE: 'Konsumsi',
  FACILITIES: 'Fasilitas Venue',
  FAQ: 'FAQ',
  CONTACT: 'Kontak',
};

export const PRIORITY_BADGE_MAP: Record<
  AnnouncementPriority,
  { label: string; classes: string }
> = {
  URGENT: {
    label: 'Mendesak',
    classes: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  HIGH: {
    label: 'Penting',
    classes: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  NORMAL: {
    label: 'Info',
    classes: 'border-slate-200 bg-slate-100 text-slate-700',
  },
};

export function formatDateId(value: string | null | undefined): string {
  if (!value) return 'Jadwal menunggu konfirmasi';
  const normalized = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateRangeId(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  if (!start && !end) return 'Tanggal menunggu konfirmasi';
  if (start && (!end || start === end)) return formatDateId(start);
  if (!start && end) return formatDateId(end);
  return `${formatDateId(start)} – ${formatDateId(end)}`;
}

export function formatTimeShort(value: string | null | undefined): string {
  if (!value) return '';
  const match = value.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : value;
}

export function formatTimeRange(
  start: string | null | undefined,
  end: string | null | undefined,
): string {
  const s = formatTimeShort(start);
  const e = formatTimeShort(end);
  if (s && e) return `${s} – ${e} WIB`;
  if (s) return `${s} WIB`;
  return 'Waktu menunggu konfirmasi';
}
