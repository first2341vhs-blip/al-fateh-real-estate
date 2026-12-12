import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import { PropertyCard } from '../components/PropertyCard';
import type {
  ListingType,
  Property,
  PropertyFilters,
  PropertyType,
} from '../types/database';
import { LISTING_TYPE_LABELS, PROPERTY_TYPE_LABELS } from '../utils/formatters';

interface PropertiesPageProps {
  properties: Property[];
  filters: PropertyFilters;
  onFiltersChange: (next: PropertyFilters) => void;
  onResetFilters: () => void;
  onSelectProperty: (propertyId: string) => void;
}

export function PropertiesPage({
  properties,
  filters,
  onFiltersChange,
  onResetFilters,
  onSelectProperty,
}: PropertiesPageProps) {
  const districts = useMemo(() => {
    const set = new Set<string>();
    properties.forEach((p) => {
      if (p.district) set.add(p.district);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [properties]);

  const hasActiveFilters = Boolean(
    filters.query.trim() ||
      filters.propertyType !== 'all' ||
      filters.listingType !== 'all' ||
      (filters.district !== 'all' && filters.district !== '') ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.minArea ||
      filters.maxArea ||
      filters.minBedrooms ||
      filters.sortBy !== 'newest'
  );

  const filteredProperties = useMemo(() => {
    const queryLower = filters.query.trim().toLowerCase();
    const minPrice = filters.minPrice ? Number(filters.minPrice) : null;
    const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
    const minArea = filters.minArea ? Number(filters.minArea) : null;
    const maxArea = filters.maxArea ? Number(filters.maxArea) : null;
    const minBedrooms = filters.minBedrooms ? Number(filters.minBedrooms) : null;

    const list = properties.filter((p) => {
      if (filters.propertyType !== 'all' && p.property_type !== filters.propertyType) {
        return false;
      }
      if (filters.listingType !== 'all' && p.listing_type !== filters.listingType) {
        return false;
      }
      if (filters.district !== 'all' && filters.district && p.district !== filters.district) {
        return false;
      }
      if (minPrice !== null && !Number.isNaN(minPrice) && p.price < minPrice) return false;
      if (maxPrice !== null && !Number.isNaN(maxPrice) && p.price > maxPrice) return false;
      if (minArea !== null && !Number.isNaN(minArea) && p.area < minArea) return false;
      if (maxArea !== null && !Number.isNaN(maxArea) && p.area > maxArea) return false;
      if (minBedrooms !== null && !Number.isNaN(minBedrooms) && p.bedrooms < minBedrooms) {
        return false;
      }

      if (queryLower) {
        const haystack = `${p.title} ${p.district} ${p.city ?? ''} ${p.address ?? ''} ${p.description ?? ''}`.toLowerCase();
        if (!haystack.includes(queryLower)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'area_desc':
          return b.area - a.area;
        case 'newest':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [properties, filters]);

  const propertyTypeTabs: Array<{ value: PropertyType | 'all'; label: string }> = [
    { value: 'all', label: 'الكل' },
    { value: 'apartment', label: 'شقق سكنية' },
    { value: 'villa', label: 'فلل' },
    { value: 'house', label: 'منازل' },
    { value: 'land', label: 'أراضٍ' },
    { value: 'shop', label: 'محلات تجارية' },
    { value: 'office', label: 'مكاتب إدارية' },
    { value: 'other', label: 'عقارات أخرى' },
  ];

  return (
    <div className="bg-[#FAFAFA] min-h-screen">
      {/* Page Banner */}
      <section className="bg-[#0B132B] text-white border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            جميع العقارات المتاحة
          </h1>
          <p className="text-sm text-slate-300 mt-2 max-w-2xl">
            ابحث وصفِّ العقارات حسب النوع، نوع العملية (بيع أو إيجار)، المنطقة، السعر، المساحة، وعدد الغرف.
          </p>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Filter Toolbar */}
        <section
          aria-label="تصفية العقارات"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          {/* Type Tabs & Purpose/Sort */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg self-start max-w-full overflow-x-auto sm:flex-wrap">
              {propertyTypeTabs.map((tab) => {
                const active = filters.propertyType === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => onFiltersChange({ ...filters, propertyType: tab.value })}
                    className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0B132B] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0B132B]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['all', 'sale', 'rent'] as const).map((purposeVal) => (
                  <button
                    key={purposeVal}
                    type="button"
                    onClick={() =>
                      onFiltersChange({
                        ...filters,
                        listingType: purposeVal as ListingType | 'all',
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      filters.listingType === purposeVal
                        ? 'bg-white text-[#0B132B] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B132B]'
                    }`}
                  >
                    {purposeVal === 'all' ? 'الكل' : LISTING_TYPE_LABELS[purposeVal]}
                  </button>
                ))}
              </div>

              <select
                aria-label="ترتيب العقارات"
                value={filters.sortBy}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    sortBy: e.target.value as PropertyFilters['sortBy'],
                  })
                }
                className="h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#C5A059]"
              >
                <option value="newest">الأحدث إضافة</option>
                <option value="price_asc">السعر: من الأقل للأعلى</option>
                <option value="price_desc">السعر: من الأعلى للأقل</option>
                <option value="area_desc">المساحة: الأكبر أولاً</option>
              </select>
            </div>
          </div>

          {/* Detailed Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="filter-query" className="block text-xs font-semibold text-slate-600">
                كلمة البحث أو العنوان
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="filter-query"
                  type="text"
                  value={filters.query}
                  onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
                  placeholder="ابحث باسم العقار أو المنطقة أو المواصفات..."
                  className="w-full h-10 pr-9 pl-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-district" className="block text-xs font-semibold text-slate-600">
                المنطقة
              </label>
              <select
                id="filter-district"
                value={filters.district}
                onChange={(e) => onFiltersChange({ ...filters, district: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#C5A059]"
              >
                <option value="all">كل المناطق</option>
                {districts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-bedrooms" className="block text-xs font-semibold text-slate-600">
                عدد الغرف (الحد الأدنى)
              </label>
              <input
                id="filter-bedrooms"
                type="number"
                min="0"
                value={filters.minBedrooms}
                onChange={(e) => onFiltersChange({ ...filters, minBedrooms: e.target.value })}
                placeholder="الكل"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-min-price" className="block text-xs font-semibold text-slate-600">
                أقل سعر (ج.م)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="any"
                value={filters.minPrice}
                onChange={(e) => onFiltersChange({ ...filters, minPrice: e.target.value })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-max-price" className="block text-xs font-semibold text-slate-600">
                أعلى سعر (ج.م)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="any"
                value={filters.maxPrice}
                onChange={(e) => onFiltersChange({ ...filters, maxPrice: e.target.value })}
                placeholder="بلا حد"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-min-area" className="block text-xs font-semibold text-slate-600">
                أقل مساحة (م²)
              </label>
              <input
                id="filter-min-area"
                type="number"
                min="0"
                step="any"
                value={filters.minArea}
                onChange={(e) => onFiltersChange({ ...filters, minArea: e.target.value })}
                placeholder="0"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="filter-max-area" className="block text-xs font-semibold text-slate-600">
                أعلى مساحة (م²)
              </label>
              <input
                id="filter-max-area"
                type="number"
                min="0"
                step="any"
                value={filters.maxArea}
                onChange={(e) => onFiltersChange({ ...filters, maxArea: e.target.value })}
                placeholder="بلا حد"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-[#C5A059]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
            <div className="flex items-center gap-2 tabular-nums">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8C6B23]" />
              <span>
                النتائج: <strong className="text-[#0B132B]">{filteredProperties.length}</strong> عقار
              </span>
              {filters.propertyType !== 'all' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{PROPERTY_TYPE_LABELS[filters.propertyType]}</span>
                </>
              )}
              {filters.listingType !== 'all' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{LISTING_TYPE_LABELS[filters.listingType]}</span>
                </>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6B23] hover:text-[#0B132B] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة ضبط التصفية</span>
              </button>
            )}
          </div>
        </section>

        {/* Results Grid */}
        {filteredProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onSelect={onSelectProperty}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
            <p className="font-display text-xl font-bold text-[#0B132B]">
              {properties.length === 0
                ? 'لا توجد عقارات متاحة حاليًا.'
                : 'لا توجد عقارات تطابق معايير البحث الحالية.'}
            </p>
            {hasActiveFilters && properties.length > 0 && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#C5A059]" />
                <span>عرض جميع العقارات</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
