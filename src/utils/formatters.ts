import type {
  ListingType,
  PropertyStatus,
  PropertyType,
  ViewingStatus,
} from '../types/database';

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'شقة سكنية',
  villa: 'فيلا',
  house: 'منزل',
  land: 'أرض',
  shop: 'محل تجاري',
  office: 'مكتب إداري',
  other: 'عقار آخر',
};

export const PROPERTY_TYPE_PLURAL_LABELS: Record<PropertyType, string> = {
  apartment: 'شقق سكنية',
  villa: 'فلل',
  house: 'منازل',
  land: 'أراضٍ',
  shop: 'محلات تجارية',
  office: 'مكاتب إدارية',
  other: 'عقارات أخرى',
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: 'للبيع',
  rent: 'للإيجار',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  published: 'منشور',
  hidden: 'مخفي',
  available: 'متاح',
  reserved: 'محجوز',
  sold: 'تم البيع',
  rented: 'تم التأجير',
};

export const VIEWING_STATUS_LABELS: Record<ViewingStatus, string> = {
  pending: 'قيد الانتظار',
  confirmed: 'مؤكد',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export function formatPrice(price: number, listingType?: ListingType): string {
  const formatted = new Intl.NumberFormat('en-US').format(price);
  if (listingType === 'rent') {
    return `${formatted} ج.م / شهرياً`;
  }
  return `${formatted} ج.م`;
}

export function formatArea(area: number): string {
  return `${new Intl.NumberFormat('en-US').format(area)} م²`;
}

export function formatDateArabic(isoDate: string): string {
  if (!isoDate) return '—';
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  const date = dateOnlyMatch
    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
    : new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTimeArabic(timeStr: string): string {
  if (!timeStr) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(timeStr.trim());
  if (!match) return timeStr;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function formatDateTimeArabic(isoDate: string): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function buildWhatsAppLink(waNumber: string, message?: string): string {
  if (!message) {
    return `https://wa.me/${waNumber}`;
  }
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}
