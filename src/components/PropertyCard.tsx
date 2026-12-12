import { ArrowLeft, Building2, PlayCircle } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent } from 'react';
import type { Property } from '../types/database';
import {
  formatArea,
  formatPrice,
  LISTING_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../utils/formatters';

interface PropertyCardProps {
  property: Property;
  onSelect: (propertyId: string) => void;
}

export function PropertyCard({ property, onSelect }: PropertyCardProps) {
  const [imgError, setImgError] = useState(false);

  const primaryMedia = property.media?.find((m) => m.media_type === 'image');
  const hasVideo = property.media?.some((m) => m.media_type === 'video') ?? false;

  useEffect(() => {
    setImgError(false);
  }, [primaryMedia?.file_url]);

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(property.id);
    }
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(property.id)}
      onKeyDown={handleKeyDown}
      className="group bg-white border border-slate-200 rounded-xl overflow-hidden transition-all duration-200 hover:border-[#C5A059]/70 hover:shadow-lg hover:shadow-slate-900/5 hover:-translate-y-0.5 cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
    >
      <div className="relative aspect-[4/3] bg-[#0B132B] overflow-hidden">
        {primaryMedia?.file_url && !imgError ? (
          <img
            src={primaryMedia.file_url}
            alt={property.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0B132B] to-[#1C2541] text-slate-300 p-6 text-center">
            {hasVideo ? (
              <PlayCircle className="w-10 h-10 text-[#C5A059] mb-2" />
            ) : (
              <Building2 className="w-10 h-10 text-[#C5A059] mb-2" />
            )}
            <span className="text-sm font-medium line-clamp-2">{property.title}</span>
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/80 via-[#0B132B]/20 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between gap-2 text-xs text-white/95">
          <span className="font-medium truncate">
            {PROPERTY_TYPE_LABELS[property.property_type]} · {LISTING_TYPE_LABELS[property.listing_type]}
            {hasVideo ? ' · فيديو' : ''}
          </span>
          {property.featured && (
            <span className="text-[#D8B979] font-semibold whitespace-nowrap shrink-0">
              عقار مميز
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs text-slate-500 truncate">
            {property.district}
            {property.city ? `، ${property.city}` : ''}
            {property.status ? ` · ${PROPERTY_STATUS_LABELS[property.status]}` : ''}
          </p>
          <h3 className="font-display text-lg font-bold text-[#0B132B] leading-snug line-clamp-2 group-hover:text-[#8C6B23] transition-colors">
            {property.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 pt-1 tabular-nums">
            <span>المساحة: {formatArea(property.area)}</span>
            {property.bedrooms > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{property.bedrooms} غرف</span>
              </>
            )}
            {property.bathrooms > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{property.bathrooms} حمام</span>
              </>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <p className="text-base font-bold text-[#0B132B] tabular-nums">
            {formatPrice(property.price, property.listing_type)}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6B23] group-hover:-translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
            <span>عرض التفاصيل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
