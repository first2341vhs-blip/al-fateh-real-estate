import { MessageCircle } from 'lucide-react';
import { WHATSAPP_CONTACTS } from '../config/office';
import { buildWhatsAppLink } from '../utils/formatters';

interface WhatsAppButtonsProps {
  message?: string;
  variant?: 'light' | 'dark';
  layout?: 'row' | 'stack';
}

export function WhatsAppButtons({
  message,
  variant = 'dark',
  layout = 'row',
}: WhatsAppButtonsProps) {
  const containerClass =
    layout === 'stack'
      ? 'flex flex-col gap-2.5'
      : 'flex flex-wrap items-center gap-3';

  return (
    <div className={containerClass}>
      {WHATSAPP_CONTACTS.map((contact, index) => {
        const isPrimary = index === 0;
        const buttonStyle =
          variant === 'light'
            ? isPrimary
              ? 'bg-[#C5A059] text-[#0B132B] hover:bg-[#D8B979]'
              : 'border border-white/25 text-white hover:border-[#C5A059] hover:text-[#D8B979]'
            : isPrimary
              ? 'bg-[#0B132B] text-white hover:bg-[#1C2541]'
              : 'border border-[#0B132B]/25 text-[#0B132B] bg-white hover:border-[#C5A059]';

        return (
          <a
            key={contact.waNumber}
            href={buildWhatsAppLink(contact.waNumber, message)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${buttonStyle}`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>واتساب:</span>
            <span dir="ltr" className="tabular-nums">
              {contact.displayNumber}
            </span>
          </a>
        );
      })}
    </div>
  );
}
