export interface WhatsAppContact {
  label: string;
  displayNumber: string;
  waNumber: string;
  href: string;
}

export const OFFICE_INFO = {
  name: 'الفاتح للعقارات',
  activitySummary: 'تسويق وعرض العقارات للبيع والإيجار بمختلف أنواعها',
  authorizedAdmins: ['الأستاذ أيمن زايد', 'الأستاذ هشام معوض'],
} as const;

export const WHATSAPP_CONTACTS: readonly WhatsAppContact[] = [
  {
    label: 'واتساب 1',
    displayNumber: '01061031141',
    waNumber: '201061031141',
    href: 'https://wa.me/201061031141',
  },
  {
    label: 'واتساب 2',
    displayNumber: '01005414247',
    waNumber: '201005414247',
    href: 'https://wa.me/201005414247',
  },
] as const;
