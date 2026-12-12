import {
  ArrowLeft,
  Building,
  Building2,
  Home,
  Landmark,
  Layers,
  Map,
  Search,
  Store,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { BrandEmblem } from '../components/Navbar';
import { PropertyCard } from '../components/PropertyCard';
import { WhatsAppButtons } from '../components/WhatsAppButtons';
import { OFFICE_INFO } from '../config/office';
import type {
  ListingType,
  Property,
  PropertyFilters,
  PropertyType,
} from '../types/database';
import {
  LISTING_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
  PROPERTY_TYPE_PLURAL_LABELS,
} from '../utils/formatters';

interface HomePageProps {
  properties: Property[];
  onSelectProperty: (propertyId: string) => void;
  onSearchNavigate: (initialFilters: Partial<PropertyFilters>) => void;
}

const CATEGORY_CARDS: Array<{
  type: PropertyType;
  icon: typeof Building2;
}> = [
  { type: 'apartment', icon: Building2 },
  { type: 'villa', icon: Home },
  { type: 'house', icon: Building },
  { type: 'land', icon: Map },
  { type: 'shop', icon: Store },
  { type: 'office', icon: Landmark },
  { type: 'other', icon: Layers },
];

export function HomePage({
  properties,
  onSelectProperty,
  onSearchNavigate,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<PropertyType | 'all'>('all');
  const [selectedPurpose, setSelectedPurpose] = useState<ListingType | 'all'>('all');
  const [maxPrice, setMaxPrice] = useState('');

  const featuredProperties = properties
    .filter((p) => p.featured && p.status !== 'hidden')
    .slice(0, 6);

  const latestProperties = [...properties]
    .filter((p) => p.status !== 'hidden')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    onSearchNavigate({
      query: searchQuery,
      propertyType: selectedType,
      listingType: selectedPurpose,
      maxPrice,
    });
  };

  return (
    <div className="bg-[#FAFAFA]">
      {/* Hero Section */}
      <section className="relative bg-[#0B132B] text-white overflow-hidden border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-22">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl space-y-5"
          >
            <div className="inline-flex items-center gap-3 text-sm text-[#D8B979] font-medium">
              <BrandEmblem className="w-6 h-6 text-white shrink-0" />
              <span>{OFFICE_INFO.name}</span>
            </div>

            <h1
              className="font-display font-bold leading-[1.2] text-white"
              style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              تصفح العقارات المتاحة للبيع والإيجار بكل وضوح وسهولة
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {OFFICE_INFO.activitySummary}، من شقق سكنية وفلل ومنازل وأراضٍ ومحلات تجارية ومكاتب إدارية، مع إمكانية حجز موعد معاينة مباشرة أو التواصل عبر واتساب.
            </p>
          </motion.div>

          {/* Search Bar */}
          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 bg-white text-[#0F172A] rounded-xl p-4 sm:p-5 shadow-xl shadow-black/25 border border-white/20"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
                <label htmlFor="hero-search-query" className="block text-xs font-semibold text-slate-600">
                  البحث بالمنطقة أو اسم العقار
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="hero-search-query"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="اكتب المنطقة أو اسم العقار..."
                    className="w-full h-11 pr-10 pl-3.5 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label htmlFor="hero-property-type" className="block text-xs font-semibold text-slate-600">
                  نوع العقار
                </label>
                <select
                  id="hero-property-type"
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value as PropertyType | 'all')}
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-[#0F172A] focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors"
                >
                  <option value="all">جميع الأنواع</option>
                  {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((type) => (
                    <option key={type} value={type}>
                      {PROPERTY_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label htmlFor="hero-purpose" className="block text-xs font-semibold text-slate-600">
                  نوع العملية
                </label>
                <select
                  id="hero-purpose"
                  value={selectedPurpose}
                  onChange={(e) => setSelectedPurpose(e.target.value as ListingType | 'all')}
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-[#0F172A] focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors"
                >
                  <option value="all">بيع وإيجار</option>
                  {(Object.keys(LISTING_TYPE_LABELS) as ListingType[]).map((p) => (
                    <option key={p} value={p}>
                      {LISTING_TYPE_LABELS[p]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label htmlFor="hero-max-price" className="block text-xs font-semibold text-slate-600 whitespace-nowrap">
                  أقصى سعر (ج.م)
                </label>
                <input
                  id="hero-max-price"
                  type="number"
                  min="0"
                  step="any"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="الكل"
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-[#0F172A] tabular-nums placeholder:text-slate-400 focus:outline-none focus:border-[#C5A059] focus:bg-white transition-colors"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-2">
                <button
                  type="submit"
                  className="w-full h-11 px-5 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
                >
                  <Search className="w-4 h-4 text-[#C5A059]" />
                  <span>بحث</span>
                </button>
              </div>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Property Categories */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#0B132B]">
              أنواع العقارات
            </h2>
            <p className="text-sm text-slate-600">اختر نوع العقار لعرض الوحدات المتوفرة</p>
          </div>
          <button
            type="button"
            onClick={() => onSearchNavigate({})}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B132B] hover:text-[#8C6B23] transition-colors whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            <span>تصفح كل التصنيفات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {CATEGORY_CARDS.map((item) => {
            const Icon = item.icon;
            const count = properties.filter((p) => p.property_type === item.type).length;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => onSearchNavigate({ propertyType: item.type })}
                className="bg-white border border-slate-200 rounded-xl p-4 text-right hover:border-[#C5A059] hover:-translate-y-0.5 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3 min-h-[104px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
              >
                <Icon className="w-5 h-5 text-[#8C6B23]" />
                <div>
                  <p className="font-display text-sm font-bold text-[#0B132B]">
                    {PROPERTY_TYPE_PLURAL_LABELS[item.type]}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">{count} متاح</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Properties (Only rendered if admin-featured properties exist) */}
      {featuredProperties.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#8C6B23]">اختيارات الإدارة</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B]">
                العقارات المميزة
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSearchNavigate({})}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B132B] hover:text-[#8C6B23] transition-colors whitespace-nowrap cursor-pointer self-start sm:self-auto"
            >
              <span>عرض جميع العقارات</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onSelect={onSelectProperty}
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest / Available Properties */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B132B]">
                أحدث العقارات المضافة
              </h2>
              <p className="text-sm text-slate-600">
                العقارات المنشورة والمتاحة حالياً عبر {OFFICE_INFO.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSearchNavigate({ sortBy: 'newest' })}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B132B] hover:text-[#8C6B23] transition-colors whitespace-nowrap cursor-pointer self-start sm:self-auto"
            >
              <span>عرض جميع العقارات</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {latestProperties.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {latestProperties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  onSelect={onSelectProperty}
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 bg-[#FAFAFA] border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#0B132B]">
                لا توجد عقارات متاحة حاليًا.
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                يمكنكم التواصل مباشرة عبر أرقام واتساب الرسمية للاستفسار عن العقارات المتوفرة لدى {OFFICE_INFO.name}.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Official WhatsApp Contact Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-[#0B132B] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              تواصل مباشرة عبر واتساب
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              للاستفسار عن أي عقار للبيع أو الإيجار أو لتنسيق موعد معاينة، تواصل معنا على أحد الرقمين الرسميين لمكتب {OFFICE_INFO.name}.
            </p>
          </div>
          <WhatsAppButtons variant="light" layout="row" />
        </div>
      </section>
    </div>
  );
}
