import { MessageCircle, Phone } from 'lucide-react';
import { OFFICE_INFO, WHATSAPP_CONTACTS } from '../config/office';
import { buildWhatsAppLink } from '../utils/formatters';
import { BrandEmblem, type AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B132B] text-slate-300 border-t border-white/10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-white">
              <BrandEmblem className="w-8 h-8 text-white shrink-0" />
              <p className="font-display text-xl font-bold tracking-tight">{OFFICE_INFO.name}</p>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              {OFFICE_INFO.activitySummary}.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-white">التنقل</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#D8B979] transition-colors cursor-pointer"
                >
                  الصفحة الرئيسية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('properties')}
                  className="hover:text-[#D8B979] transition-colors cursor-pointer"
                >
                  جميع العقارات
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#D8B979] transition-colors cursor-pointer"
                >
                  تواصل معنا
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[#D8B979] transition-colors cursor-pointer"
                >
                  لوحة إدارة المكتب
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-white">أرقام التواصل الرسمية</h3>
            <div className="flex flex-col gap-2.5">
              {WHATSAPP_CONTACTS.map((contact) => (
                <div key={contact.waNumber} className="flex items-center gap-2">
                  <a
                    href={buildWhatsAppLink(contact.waNumber)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white hover:border-[#C5A059] hover:text-[#D8B979] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle className="w-4 h-4 text-[#C5A059]" />
                      <span>واتساب</span>
                    </span>
                    <span dir="ltr" className="tabular-nums font-semibold">
                      {contact.displayNumber}
                    </span>
                  </a>
                  <a
                    href={`tel:${contact.displayNumber}`}
                    aria-label={`اتصال هاتفي على ${contact.displayNumber}`}
                    title={`اتصال على ${contact.displayNumber}`}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-white/5 border border-white/10 text-white hover:border-[#C5A059] hover:text-[#D8B979] transition-colors shrink-0"
                  >
                    <Phone className="w-4 h-4 text-[#C5A059]" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {OFFICE_INFO.name}. جميع الحقوق محفوظة.</p>
          <p>{OFFICE_INFO.activitySummary}</p>
        </div>
      </div>
    </footer>
  );
}
