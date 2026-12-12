import { MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { OFFICE_INFO, WHATSAPP_CONTACTS } from '../config/office';
import { buildWhatsAppLink } from '../utils/formatters';

interface QuickWhatsAppBarProps {
  message?: string;
}

export function QuickWhatsAppBar({ message }: QuickWhatsAppBarProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2.5">
      {open && (
        <div
          role="dialog"
          aria-label="التواصل السريع عبر واتساب والهاتف"
          className="bg-white border border-slate-200 rounded-xl shadow-xl p-4 w-72 space-y-2.5"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold text-[#0B132B]">
              تواصل مع {OFFICE_INFO.name}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق نافذة التواصل السريع"
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {WHATSAPP_CONTACTS.map((contact) => (
              <div
                key={contact.waNumber}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAFAFA] border border-slate-200 text-xs font-semibold text-[#0B132B]"
              >
                <a
                  href={buildWhatsAppLink(contact.waNumber, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#8C6B23] transition-colors flex-1 min-w-0"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#8C6B23] shrink-0" />
                  <span>{contact.label}</span>
                  <span dir="ltr" className="tabular-nums mr-auto">
                    {contact.displayNumber}
                  </span>
                </a>
                <a
                  href={`tel:${contact.displayNumber}`}
                  title={`اتصال بالرقم ${contact.displayNumber}`}
                  aria-label={`اتصال هاتفي على ${contact.displayNumber}`}
                  className="p-1.5 rounded-md border border-slate-200 bg-white text-[#0B132B] hover:border-[#C5A059] hover:text-[#8C6B23] transition-colors shrink-0"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] text-white border border-[#C5A059]/60 shadow-lg hover:bg-[#1C2541] transition-colors text-xs font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
      >
        <MessageCircle className="w-4 h-4 text-[#C5A059]" />
        <span>تواصل واتساب</span>
      </button>
    </div>
  );
}
