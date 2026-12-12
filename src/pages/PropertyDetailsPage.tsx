import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Maximize2,
  Phone,
  PlayCircle,
  X,
  ZoomIn,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { WhatsAppButtons } from '../components/WhatsAppButtons';
import { WHATSAPP_CONTACTS } from '../config/office';
import type { Property } from '../types/database';
import {
  formatArea,
  formatPrice,
  LISTING_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../utils/formatters';

interface PropertyDetailsPageProps {
  property: Property;
  onBack: () => void;
  onSubmitViewingRequest: (input: {
    property_id: string;
    property_title: string;
    customer_name: string;
    customer_phone: string;
    preferred_date: string;
    preferred_time: string;
    notes: string;
  }) => Promise<void>;
}

export function PropertyDetailsPage({
  property,
  onBack,
  onSubmitViewingRequest,
}: PropertyDetailsPageProps) {
  const mediaList = property.media ?? [];
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});
  const [videoErrorIds, setVideoErrorIds] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Viewing request form state
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    setActiveMediaIdx(0);
    setImgErrorIds({});
    setVideoErrorIds({});
    setLightboxOpen(false);
    setSubmittedSuccess(false);
    setFormError('');
  }, [property.id]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowLeft' && mediaList.length > 1) {
        setActiveMediaIdx((prev) => (prev + 1) % mediaList.length);
      } else if (e.key === 'ArrowRight' && mediaList.length > 1) {
        setActiveMediaIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, mediaList.length]);

  const activeMedia = mediaList[activeMediaIdx] ?? mediaList[0];

  const todayLocalDate = (() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })();

  const handleNextMedia = () => {
    if (mediaList.length <= 1) return;
    setActiveMediaIdx((prev) => (prev + 1) % mediaList.length);
  };

  const handlePrevMedia = () => {
    if (mediaList.length <= 1) return;
    setActiveMediaIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  };

  const handleFocusViewingForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 300);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = clientName.trim();
    const cleanPhone = clientPhone.trim();

    if (cleanName.length < 2) {
      setFormError('يرجى إدخال اسم العميل بشكل صحيح.');
      return;
    }
    if (!/^[0-9+\-\s()]{8,18}$/.test(cleanPhone)) {
      setFormError('يرجى إدخال رقم هاتف صحيح للتواصل.');
      return;
    }
    if (!preferredDate) {
      setFormError('يرجى تحديد التاريخ المفضل للمعاينة.');
      return;
    }
    if (!preferredTime) {
      setFormError('يرجى تحديد الوقت المفضل للمعاينة.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitViewingRequest({
        property_id: property.id,
        property_title: property.title,
        customer_name: cleanName,
        customer_phone: cleanPhone,
        preferred_date: preferredDate,
        preferred_time: preferredTime,
        notes: notes.trim(),
      });
      setSubmittedSuccess(true);
      setClientName('');
      setClientPhone('');
      setPreferredDate('');
      setPreferredTime('');
      setNotes('');
    } catch (err) {
      const detail =
        err && typeof err === 'object' && 'message' in err
          ? String((err as { message: unknown }).message || '').trim()
          : '';
      setFormError(
        detail
          ? `تعذر إرسال طلب المعاينة (${detail}). يرجى المحاولة لاحقاً أو التواصل عبر واتساب.`
          : 'تعذر إرسال طلب المعاينة حالياً. يرجى التأكد من الاتصال أو التواصل عبر واتساب.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappMessage = `السلام عليكم، أستفسر عن العقار: "${property.title}" (${PROPERTY_TYPE_LABELS[property.property_type]} - ${LISTING_TYPE_LABELS[property.listing_type]}) في ${property.district}.`;

  return (
    <div className="bg-[#FAFAFA] min-h-screen pb-16">
      {/* Top Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B132B] hover:text-[#8C6B23] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى العقارات</span>
          </button>
          <p className="text-xs text-slate-500 hidden sm:block">
            {PROPERTY_TYPE_LABELS[property.property_type]} · {LISTING_TYPE_LABELS[property.listing_type]} · {property.district}
          </p>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Column: Gallery + Specs + Description */}
          <div className="lg:col-span-8 space-y-8">
            {/* Media Gallery */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="relative aspect-[16/10] bg-[#0B132B]">
                {activeMedia ? (
                  activeMedia.media_type === 'video' ? (
                    !videoErrorIds[activeMedia.id] ? (
                      <video
                        key={activeMedia.id}
                        src={activeMedia.file_url}
                        controls
                        playsInline
                        preload="metadata"
                        onError={() =>
                          setVideoErrorIds((prev) => ({ ...prev, [activeMedia.id]: true }))
                        }
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                        <PlayCircle className="w-12 h-12 text-[#C5A059] mb-3" />
                        <span className="text-sm">تعذر تشغيل الفيديو حالياً</span>
                      </div>
                    )
                  ) : !imgErrorIds[activeMedia.id] ? (
                    <>
                      <img
                        src={activeMedia.file_url}
                        alt={property.title}
                        referrerPolicy="no-referrer"
                        onClick={() => setLightboxOpen(true)}
                        onError={() =>
                          setImgErrorIds((prev) => ({ ...prev, [activeMedia.id]: true }))
                        }
                        className="w-full h-full object-cover cursor-zoom-in"
                      />
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label="تكبير الصورة"
                        title="تكبير الصورة"
                        className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-[#0B132B]/75 text-white hover:bg-[#0B132B] transition-colors inline-flex items-center justify-center cursor-pointer"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                      <Building2 className="w-12 h-12 text-[#C5A059] mb-3" />
                      <span className="text-sm">{property.title}</span>
                    </div>
                  )
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-8 text-center">
                    <Building2 className="w-12 h-12 text-[#C5A059] mb-3" />
                    <span className="text-sm">لا توجد صور أو مقاطع فيديو مرفقة لهذا العقار</span>
                  </div>
                )}

                {mediaList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevMedia}
                      aria-label="الوسيط السابق"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0B132B]/75 text-white hover:bg-[#0B132B] transition-colors inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMedia}
                      aria-label="الوسيط التالي"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0B132B]/75 text-white hover:bg-[#0B132B] transition-colors inline-flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-[#0B132B]/80 text-white text-xs font-semibold tabular-nums pointer-events-none">
                      {activeMediaIdx + 1} / {mediaList.length}
                    </span>
                  </>
                )}
              </div>

              {mediaList.length > 1 && (
                <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2.5 overflow-x-auto">
                  {mediaList.map((media, idx) => {
                    const isSelected = idx === activeMediaIdx;
                    return (
                      <button
                        key={media.id}
                        type="button"
                        onClick={() => setActiveMediaIdx(idx)}
                        className={`relative w-24 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#C5A059] ring-2 ring-[#C5A059]/30'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        {media.media_type === 'video' ? (
                          <div className="w-full h-full bg-[#0B132B] text-white flex flex-col items-center justify-center gap-1">
                            <PlayCircle className="w-5 h-5 text-[#C5A059]" />
                            <span className="text-[10px]">فيديو</span>
                          </div>
                        ) : (
                          <img
                            src={media.file_url}
                            alt={`${property.title} - صورة ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Header & Specifications */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8C6B23]">
                    {PROPERTY_TYPE_LABELS[property.property_type]} · {LISTING_TYPE_LABELS[property.listing_type]}
                    {property.status ? ` · ${PROPERTY_STATUS_LABELS[property.status]}` : ''}
                    {property.featured ? ' · عقار مميز' : ''}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B] leading-snug">
                    {property.title}
                  </h1>
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-[#8C6B23] shrink-0" />
                    <span>
                      {[property.city, property.district, property.address].filter(Boolean).join(' — ')}
                    </span>
                  </p>
                </div>

                <div className="sm:text-left shrink-0 space-y-2">
                  <div>
                    <p className="text-xs text-slate-500">السعر</p>
                    <p className="font-display text-2xl font-bold text-[#0B132B] tabular-nums mt-0.5">
                      {formatPrice(property.price, property.listing_type)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFocusViewingForm}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#C5A059] text-[#0B132B] text-xs font-bold hover:bg-[#D8B979] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>اطلب معاينة العقار</span>
                  </button>
                </div>
              </div>

              {/* Core Spec Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <Maximize2 className="w-3.5 h-3.5 text-[#8C6B23]" />
                    <span>المساحة</span>
                  </div>
                  <p className="text-base font-bold text-[#0B132B] tabular-nums">
                    {formatArea(property.area)}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <BedDouble className="w-3.5 h-3.5 text-[#8C6B23]" />
                    <span>عدد الغرف</span>
                  </div>
                  <p className="text-base font-bold text-[#0B132B] tabular-nums">
                    {property.bedrooms > 0 ? property.bedrooms : '—'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <Bath className="w-3.5 h-3.5 text-[#8C6B23]" />
                    <span>عدد الحمامات</span>
                  </div>
                  <p className="text-base font-bold text-[#0B132B] tabular-nums">
                    {property.bathrooms > 0 ? property.bathrooms : '—'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                    <Building2 className="w-3.5 h-3.5 text-[#8C6B23]" />
                    <span>حالة العقار</span>
                  </div>
                  <p className="text-base font-bold text-[#0B132B]">
                    {PROPERTY_STATUS_LABELS[property.status] ?? 'متاح'}
                  </p>
                </div>
              </div>

              {/* Description */}
              {property.description && (
                <div className="space-y-3 pt-2">
                  <h2 className="font-display text-lg font-bold text-[#0B132B]">
                    وصف العقار
                  </h2>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                    {property.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Column: Official WhatsApp + Viewing Request Form */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {/* Official WhatsApp & Phone Contacts */}
            <div className="bg-[#0B132B] text-white rounded-xl p-6 space-y-4">
              <div>
                <p className="text-xs text-[#D8B979] font-semibold">تواصل مباشر عبر واتساب أو الهاتف</p>
                <h2 className="font-display text-lg font-bold mt-1">الفاتح للعقارات</h2>
              </div>
              <WhatsAppButtons message={whatsappMessage} variant="light" layout="stack" />
              <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2">
                {WHATSAPP_CONTACTS.map((contact) => (
                  <a
                    key={contact.waNumber}
                    href={`tel:${contact.displayNumber}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-xs font-semibold text-slate-100 hover:border-[#C5A059] hover:text-[#D8B979] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                    <span dir="ltr" className="tabular-nums">
                      {contact.displayNumber}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Viewing Request Form */}
            <div
              ref={formSectionRef}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 scroll-mt-24"
            >
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#0B132B]">
                  اطلب معاينة العقار
                </h2>
                <p className="text-xs text-slate-500">
                  العقار: <span className="font-semibold text-[#0B132B]">{property.title}</span>
                </p>
              </div>

              {submittedSuccess ? (
                <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>تم إرسال طلب المعاينة بنجاح</span>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-800">
                    تم حفظ طلبك وإشعار إدارة الفاتح للعقارات لمتابعة الموعد.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedSuccess(false)}
                    className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                  >
                    إرسال طلب معاينة آخر
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="req-name" className="block text-xs font-semibold text-slate-700">
                      اسم العميل *
                    </label>
                    <input
                      ref={nameInputRef}
                      id="req-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="أدخل اسمك الكامل"
                      className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-phone" className="block text-xs font-semibold text-slate-700">
                      رقم الهاتف *
                    </label>
                    <input
                      id="req-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm text-right tabular-nums focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label htmlFor="req-date" className="block text-xs font-semibold text-slate-700">
                        التاريخ المفضل *
                      </label>
                      <input
                        id="req-date"
                        type="date"
                        min={todayLocalDate}
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="req-time" className="block text-xs font-semibold text-slate-700">
                        الوقت المفضل *
                      </label>
                      <input
                        id="req-time"
                        type="time"
                        required
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="req-notes" className="block text-xs font-semibold text-slate-700">
                      ملاحظات إضافية
                    </label>
                    <textarea
                      id="req-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="أي ملاحظات أو استفسارات إضافية..."
                      className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CalendarCheck className="w-4 h-4 text-[#C5A059]" />
                    <span>{isSubmitting ? 'جاري الإرسال...' : 'إرسال طلب المعاينة'}</span>
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxOpen && activeMedia && activeMedia.media_type === 'image' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="عرض صورة العقار بحجم كامل"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#060B19]/90 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="إغلاق العرض المكبر"
            className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full max-h-[85vh] flex items-center justify-center"
          >
            <img
              src={activeMedia.file_url}
              alt={property.title}
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full object-contain rounded-lg"
            />
            {mediaList.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevMedia}
                  aria-label="الصورة السابقة"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B132B]/80 text-white hover:bg-[#0B132B] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMedia}
                  aria-label="الصورة التالية"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-[#0B132B]/80 text-white hover:bg-[#0B132B] inline-flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
