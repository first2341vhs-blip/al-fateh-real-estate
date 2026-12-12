import { Building2, Eye, ImagePlus, PlayCircle, Star, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  ListingType,
  MediaType,
  Property,
  PropertyMedia,
  PropertyStatus,
  PropertyType,
} from '../../types/database';
import {
  LISTING_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../../utils/formatters';

interface PropertyFormModalProps {
  property: Property | null;
  onClose: () => void;
  onSaveProperty: (
    payload: Omit<Property, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ) => Promise<Property>;
  onUploadMedia: (
    propertyId: string,
    file: File,
    mediaType: MediaType,
    displayOrder: number
  ) => Promise<PropertyMedia>;
  onDeleteMedia: (
    propertyId: string,
    mediaId: string,
    fileUrl?: string
  ) => Promise<void>;
  onSetPrimaryMedia: (propertyId: string, mediaId: string) => Promise<void>;
  onViewProperty?: (propertyId: string) => void;
}

function getReadableErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = String((err as { message: unknown }).message || '').trim();
    if (msg) return msg;
  }
  return fallback;
}

function detectMediaType(file: File): MediaType {
  if (file.type.startsWith('video/')) return 'video';
  if (/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(file.name)) return 'video';
  return 'image';
}

export function PropertyFormModal({
  property,
  onClose,
  onSaveProperty,
  onUploadMedia,
  onDeleteMedia,
  onSetPrimaryMedia,
  onViewProperty,
}: PropertyFormModalProps) {
  const [savedPropertyId, setSavedPropertyId] = useState<string | undefined>(property?.id);
  const [mediaList, setMediaList] = useState<PropertyMedia[]>(property?.media ?? []);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [previewMedia, setPreviewMedia] = useState<PropertyMedia | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);

  const [title, setTitle] = useState(property?.title ?? '');
  const [propertyType, setPropertyType] = useState<PropertyType>(
    property?.property_type ?? 'apartment'
  );
  const [listingType, setListingType] = useState<ListingType>(property?.listing_type ?? 'sale');
  const [status, setStatus] = useState<PropertyStatus>(property?.status ?? 'published');
  const [price, setPrice] = useState(property ? String(property.price) : '');
  const [area, setArea] = useState(property ? String(property.area) : '');
  const [bedrooms, setBedrooms] = useState(property ? String(property.bedrooms) : '0');
  const [bathrooms, setBathrooms] = useState(property ? String(property.bathrooms) : '0');
  const [city, setCity] = useState(property?.city ?? '');
  const [district, setDistrict] = useState(property?.district ?? '');
  const [address, setAddress] = useState(property?.address ?? '');
  const [description, setDescription] = useState(property?.description ?? '');
  const [featured, setFeatured] = useState(property?.featured ?? false);

  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [mediaImgErrors, setMediaImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploadingMedia) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving, uploadingMedia]);

  const isPublished = status !== 'hidden';

  const handleTogglePublishedCheckbox = (checked: boolean) => {
    if (checked) {
      setStatus((prev) => (prev === 'hidden' ? 'published' : prev));
    } else {
      setStatus('hidden');
    }
  };

  const uploadFilesForProperty = async (targetPropertyId: string, filesToUpload: File[]) => {
    setUploadingMedia(true);
    try {
      const uploadedItems: PropertyMedia[] = [];
      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        const mediaType = detectMediaType(file);
        const displayOrder = mediaList.length + i;
        const created = await onUploadMedia(targetPropertyId, file, mediaType, displayOrder);
        uploadedItems.push(created);
      }
      setMediaList((prev) => [...prev, ...uploadedItems]);
      return uploadedItems.length;
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');

    const parsedPrice = Number(price);
    const parsedArea = Number(area);
    if (!title.trim() || !district.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setError('يرجى إدخال اسم العقار والمنطقة والسعر بشكل صحيح.');
      return;
    }

    setSaving(true);
    try {
      const isEditingExisting = Boolean(savedPropertyId);
      const result = await onSaveProperty({
        id: savedPropertyId,
        title: title.trim(),
        property_type: propertyType,
        listing_type: listingType,
        status,
        price: parsedPrice,
        area: Number.isNaN(parsedArea) ? 0 : parsedArea,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        city: city.trim() || null,
        district: district.trim(),
        address: address.trim() || null,
        description: description.trim() || null,
        featured,
        media: mediaList,
      });
      setSavedPropertyId(result.id);
      if (result.media) {
        setMediaList(result.media);
      }

      if (pendingFiles.length > 0) {
        try {
          const uploadedCount = await uploadFilesForProperty(result.id, pendingFiles);
          setPendingFiles([]);
          setStatusMessage(
            `تم حفظ العقار ورفع ${uploadedCount} ملف/ملفات في property-media بنجاح.`
          );
        } catch (uploadErr) {
          setStatusMessage('تم حفظ بيانات العقار، لكن تعذر رفع بعض الملفات:');
          setError(
            getReadableErrorMessage(
              uploadErr,
              'حدث خطأ أثناء رفع الملفات إلى مساحة التخزين property-media.'
            )
          );
        }
      } else {
        setStatusMessage(
          isEditingExisting
            ? 'تم حفظ تعديلات العقار بنجاح مع الإبقاء على الوسائط الحالية.'
            : 'تم حفظ بيانات العقار بنجاح. يمكنك إضافة الصور والفيديوهات أو عرض صفحة العقار.'
        );
      }
    } catch (err) {
      setError(
        getReadableErrorMessage(
          err,
          'تعذر حفظ العقار. تأكد من الاتصال بقاعدة البيانات والصلاحيات.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const selectedArray = Array.from(files);
    e.target.value = '';
    setError('');
    setStatusMessage('');

    if (!savedPropertyId) {
      setPendingFiles((prev) => [...prev, ...selectedArray]);
      setStatusMessage(
        `تم تجهيز ${selectedArray.length} ملف/ملفات وسيتم رفعها تلقائياً عند الضغط على حفظ العقار.`
      );
      return;
    }

    try {
      const count = await uploadFilesForProperty(savedPropertyId, selectedArray);
      setStatusMessage(`تم رفع ${count} ملف/ملفات وحفظها في property-media بنجاح.`);
    } catch (err) {
      setError(
        getReadableErrorMessage(
          err,
          'حدث خطأ أثناء رفع الملفات إلى مساحة التخزين property-media.'
        )
      );
    }
  };

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveMedia = async (media: PropertyMedia) => {
    if (!savedPropertyId) return;
    setError('');
    setStatusMessage('');
    setDeletingMediaId(media.id);
    try {
      await onDeleteMedia(savedPropertyId, media.id, media.file_url);
      setMediaList((prev) => prev.filter((m) => m.id !== media.id));
      if (previewMedia?.id === media.id) {
        setPreviewMedia(null);
      }
      setStatusMessage('تم حذف الملف من قاعدة البيانات ومساحة التخزين بنجاح.');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'تعذر حذف الملف من قاعدة البيانات أو التخزين.'));
    } finally {
      setDeletingMediaId(null);
    }
  };

  const handleSetPrimary = async (mediaId: string) => {
    if (!savedPropertyId) return;
    setError('');
    setStatusMessage('');
    try {
      await onSetPrimaryMedia(savedPropertyId, mediaId);
      setMediaList((prev) => {
        const target = prev.find((m) => m.id === mediaId);
        if (!target) return prev;
        const reordered = [target, ...prev.filter((m) => m.id !== mediaId)];
        return reordered.map((m, idx) => ({ ...m, display_order: idx }));
      });
      setStatusMessage('تم تعيين الصورة الرئيسية بنجاح.');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'تعذر تحديث ترتيب الصورة الرئيسية.'));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-modal-title"
      className="fixed inset-0 z-50 bg-[#060B19]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-[#0B132B] text-white px-6 py-4 flex items-center justify-between">
          <h2 id="property-modal-title" className="font-display text-lg font-bold">
            {savedPropertyId ? 'تعديل بيانات العقار وإدارة الوسائط' : 'إضافة عقار جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto space-y-6">
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          {statusMessage && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex flex-wrap items-center justify-between gap-2">
              <span>{statusMessage}</span>
              {savedPropertyId && onViewProperty && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewProperty(savedPropertyId);
                  }}
                  className="px-3 py-1 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  عرض صفحة العقار
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
                <label htmlFor="prop-title" className="block text-xs font-semibold text-slate-700">
                  عنوان العقار *
                </label>
                <input
                  id="prop-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="أدخل اسم أو عنوان العقار"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-type" className="block text-xs font-semibold text-slate-700">
                  نوع العقار *
                </label>
                <select
                  id="prop-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#C5A059]"
                >
                  {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((t) => (
                    <option key={t} value={t}>
                      {PROPERTY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-listing" className="block text-xs font-semibold text-slate-700">
                  نوع العرض *
                </label>
                <select
                  id="prop-listing"
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value as ListingType)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#C5A059]"
                >
                  {(Object.keys(LISTING_TYPE_LABELS) as ListingType[]).map((p) => (
                    <option key={p} value={p}>
                      {LISTING_TYPE_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-status" className="block text-xs font-semibold text-slate-700">
                  حالة العقار *
                </label>
                <select
                  id="prop-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#C5A059]"
                >
                  {(Object.keys(PROPERTY_STATUS_LABELS) as PropertyStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {PROPERTY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-price" className="block text-xs font-semibold text-slate-700">
                  السعر (ج.م) *
                </label>
                <input
                  id="prop-price"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-area" className="block text-xs font-semibold text-slate-700">
                  المساحة (م²) *
                </label>
                <input
                  id="prop-area"
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-city" className="block text-xs font-semibold text-slate-700">
                  المحافظة / المدينة
                </label>
                <input
                  id="prop-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="مثال: القاهرة / الجيزة"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-district" className="block text-xs font-semibold text-slate-700">
                  المنطقة *
                </label>
                <input
                  id="prop-district"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="أدخل المنطقة"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-bedrooms" className="block text-xs font-semibold text-slate-700">
                  عدد الغرف
                </label>
                <input
                  id="prop-bedrooms"
                  type="number"
                  min="0"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prop-bathrooms" className="block text-xs font-semibold text-slate-700">
                  عدد الحمامات
                </label>
                <input
                  id="prop-bathrooms"
                  type="number"
                  min="0"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
                <label htmlFor="prop-address" className="block text-xs font-semibold text-slate-700">
                  العنوان التفصيلي
                </label>
                <input
                  id="prop-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="اسم الشارع أو الوصف المكاني"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3 space-y-1.5">
                <label htmlFor="prop-description" className="block text-xs font-semibold text-slate-700">
                  وصف العقار
                </label>
                <textarea
                  id="prop-description"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="أدخل تفاصيل ومواصفات العقار..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => handleTogglePublishedCheckbox(e.target.checked)}
                  className="w-4 h-4 accent-[#0B132B]"
                />
                <span>منشور للزوار</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#C5A059]"
                />
                <span>عقار مميز (Featured)</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                إغلاق
              </button>
              <button
                type="submit"
                disabled={saving || uploadingMedia}
                className="px-6 py-2.5 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? 'جاري الحفظ...'
                  : savedPropertyId
                    ? 'حفظ التعديلات'
                    : pendingFiles.length > 0
                      ? `حفظ العقار ورفع (${pendingFiles.length}) ملفات`
                      : 'حفظ العقار'}
              </button>
            </div>
          </form>

          {/* Media Management Section */}
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B132B]">
                  إدارة الصور والفيديوهات ({mediaList.length})
                </h3>
                <p className="text-xs text-slate-500">
                  {savedPropertyId
                    ? 'يمكنك معاينة الوسائط الحالية، إضافة صور أو فيديوهات جديدة، أو حذف أي ملف دون المساس بباقي الملفات.'
                    : 'يمكنك اختيار الصور والفيديوهات الآن وسيتم رفعها تلقائياً بمجرد الضغط على حفظ العقار.'}
                </p>
              </div>

              <label
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  uploadingMedia
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-[#C5A059] text-[#0B132B] hover:bg-[#D8B979] cursor-pointer'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{uploadingMedia ? 'جاري الرفع...' : 'رفع صور أو فيديو جديد'}</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  disabled={uploadingMedia}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {pendingFiles.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <p className="text-xs font-semibold text-amber-900">
                  ملفات جاهزة للرفع عند حفظ العقار ({pendingFiles.length}):
                </p>
                <div className="flex flex-wrap gap-2">
                  {pendingFiles.map((file, idx) => (
                    <span
                      key={`${file.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-amber-200 text-xs text-slate-700"
                    >
                      <span>{detectMediaType(file) === 'video' ? 'فيديو:' : 'صورة:'}</span>
                      <span className="max-w-[160px] truncate" dir="ltr">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePendingFile(idx)}
                        aria-label="إزالة الملف المجهز"
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {previewMedia && (
              <div className="rounded-xl border border-slate-200 bg-[#0B132B] overflow-hidden">
                <div className="px-4 py-2.5 flex items-center justify-between text-xs text-white border-b border-white/10">
                  <span className="font-semibold">
                    معاينة {previewMedia.media_type === 'video' ? 'الفيديو' : 'الصورة'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewMedia(null)}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>إغلاق المعاينة</span>
                  </button>
                </div>
                <div className="p-3 flex items-center justify-center bg-black/40 max-h-[340px]">
                  {previewMedia.media_type === 'video' ? (
                    <video
                      key={previewMedia.id}
                      src={previewMedia.file_url}
                      controls
                      className="max-h-[300px] w-full object-contain rounded-lg"
                    />
                  ) : (
                    <img
                      src={previewMedia.file_url}
                      alt="معاينة صورة العقار"
                      referrerPolicy="no-referrer"
                      className="max-h-[300px] w-auto object-contain rounded-lg"
                    />
                  )}
                </div>
              </div>
            )}

            {mediaList.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {mediaList.map((m, idx) => {
                  const isPrimary = idx === 0 && m.media_type === 'image';
                  const isDeleting = deletingMediaId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="relative group rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-[4/3]"
                    >
                      {m.media_type === 'video' ? (
                        <video
                          src={m.file_url}
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover bg-[#0B132B]"
                        />
                      ) : !mediaImgErrors[m.id] ? (
                        <img
                          src={m.file_url}
                          alt={`وسائط العقار ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          onError={() => setMediaImgErrors((prev) => ({ ...prev, [m.id]: true }))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#0B132B] text-[#C5A059]">
                          <Building2 className="w-6 h-6" />
                        </div>
                      )}

                      {m.media_type === 'video' && (
                        <div className="absolute top-2 right-2 bg-[#0B132B]/85 text-[#D8B979] px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 pointer-events-none">
                          <PlayCircle className="w-3 h-3" />
                          <span>فيديو</span>
                        </div>
                      )}

                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-black/75 flex items-center justify-between gap-1">
                        {m.media_type === 'image' ? (
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(m.id)}
                            className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded cursor-pointer ${
                              isPrimary
                                ? 'bg-[#C5A059] text-[#0B132B] font-bold'
                                : 'text-white hover:text-[#D8B979]'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            <span>{isPrimary ? 'رئيسية' : 'تعيين رئيسية'}</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-200 px-1">مقطع فيديو</span>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewMedia(m)}
                            aria-label="معاينة الملف"
                            title="معاينة"
                            className="p-1 text-slate-200 hover:text-white cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleRemoveMedia(m)}
                            aria-label="حذف الملف"
                            title="حذف الملف"
                            className="p-1 text-red-300 hover:text-red-200 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : pendingFiles.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                <ImagePlus className="w-6 h-6 text-slate-400" />
                <span>لا توجد صور أو فيديوهات مرفوعة لهذا العقار بعد.</span>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
