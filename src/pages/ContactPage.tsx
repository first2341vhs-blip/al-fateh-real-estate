import { MessageCircle, Phone } from 'lucide-react';
import { OFFICE_INFO, WHATSAPP_CONTACTS } from '../config/office';
import { buildWhatsAppLink } from '../utils/formatters';

interface ContactPageProps {
  onBrowseProperties: () => void;
}

export function ContactPage({ onBrowseProperties }: ContactPageProps) {
  return (
    <div className="bg-[#FAFAFA] min-h-screen">
      <section className="bg-[#0B132B] text-white border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            تواصل مع {OFFICE_INFO.name}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
            {OFFICE_INFO.activitySummary}. تواصل معنا مباشرة عبر أرقام واتساب أو الاتصال الهاتفي الرسمي.
          </p>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {WHATSAPP_CONTACTS.map((contact, idx) => (
            <div
              key={contact.waNumber}
              className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#8C6B23]">
                  الرقم الرسمي {idx === 0 ? 'الأول' : 'الثاني'}
                </p>
                <p
                  dir="ltr"
                  className="font-display text-3xl font-bold text-[#0B132B] text-right tabular-nums"
                >
                  {contact.displayNumber}
                </p>
                <p className="text-sm text-slate-600">
                  اضغط لبدء محادثة واتساب أو الاتصال الهاتفي المباشر مع {OFFICE_INFO.name}.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={buildWhatsAppLink(contact.waNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#C5A059] shrink-0" />
                  <span>فتح محادثة واتساب</span>
                </a>
                <a
                  href={`tel:${contact.displayNumber}`}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-slate-200 text-[#0B132B] text-sm font-semibold hover:border-[#C5A059] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#8C6B23] shrink-0" />
                  <span>اتصال هاتفي</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0B132B]">
              هل تبحث عن عقار محدد للمعاينة؟
            </h2>
            <p className="text-sm text-slate-600">
              تصفح العقارات المتاحة واختر «اطلب معاينة العقار» من صفحة تفاصيل أي عقار.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseProperties}
            className="px-5 py-2.5 rounded-lg bg-[#C5A059] text-[#0B132B] text-sm font-bold hover:bg-[#D8B979] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            تصفح العقارات المتاحة
          </button>
        </div>
      </div>
    </div>
  );
}
