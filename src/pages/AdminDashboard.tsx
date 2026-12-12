import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  Edit3,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { OFFICE_INFO } from '../config/office';
import { BrandEmblem } from '../components/Navbar';
import { PropertyFormModal } from '../components/admin/PropertyFormModal';
import type {
  AdminNotification,
  AdminRecord,
  MediaType,
  Property,
  PropertyMedia,
  ViewingRequest,
  ViewingStatus,
} from '../types/database';
import {
  buildWhatsAppLink,
  formatArea,
  formatDateArabic,
  formatDateTimeArabic,
  formatPrice,
  formatTimeArabic,
  LISTING_TYPE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  VIEWING_STATUS_LABELS,
} from '../utils/formatters';

type AdminTab = 'overview' | 'properties' | 'requests' | 'notifications' | 'admins';

interface AdminDashboardProps {
  currentAdmin: AdminRecord;
  adminsList: AdminRecord[];
  properties: Property[];
  viewingRequests: ViewingRequest[];
  notifications: AdminNotification[];
  onSignOut: () => Promise<void>;
  onSaveProperty: (
    payload: Omit<Property, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ) => Promise<Property>;
  onTogglePublish: (id: string, nextState: boolean) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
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
  onUpdateViewingStatus: (id: string, status: ViewingStatus) => Promise<void>;
  onMarkNotificationRead: (id: string) => Promise<void>;
  onMarkAllNotificationsRead: () => Promise<void>;
  onPreviewStorefront: () => void;
  onViewProperty?: (propertyId: string) => void;
  onRefreshData?: () => Promise<void>;
  isRefreshing?: boolean;
  adminError?: string | null;
}

export function AdminDashboard({
  currentAdmin,
  adminsList,
  properties,
  viewingRequests,
  notifications,
  onSignOut,
  onSaveProperty,
  onTogglePublish,
  onDeleteProperty,
  onUploadMedia,
  onDeleteMedia,
  onSetPrimaryMedia,
  onUpdateViewingStatus,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onPreviewStorefront,
  onViewProperty,
  onRefreshData,
  isRefreshing = false,
  adminError,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [propertySearch, setPropertySearch] = useState('');
  const [propertyStatusFilter, setPropertyStatusFilter] = useState<'all' | 'published' | 'hidden'>('all');
  const [requestStatusFilter, setRequestStatusFilter] = useState<ViewingStatus | 'all'>('all');
  const [editingProperty, setEditingProperty] = useState<Property | null | undefined>(undefined);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingPublishId, setTogglingPublishId] = useState<string | null>(null);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const [markingNotificationId, setMarkingNotificationId] = useState<string | null>(null);
  const [markingAllNotifications, setMarkingAllNotifications] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const stats = useMemo(() => {
    const published = properties.filter((p) => p.status !== 'hidden').length;
    const hidden = properties.length - published;
    const featured = properties.filter((p) => p.featured).length;
    const pendingRequests = viewingRequests.filter((r) => r.status === 'pending').length;
    const confirmedRequests = viewingRequests.filter((r) => r.status === 'confirmed').length;

    return {
      totalProperties: properties.length,
      published,
      hidden,
      featured,
      totalRequests: viewingRequests.length,
      pendingRequests,
      confirmedRequests,
    };
  }, [properties, viewingRequests]);

  const filteredProperties = useMemo(() => {
    const q = propertySearch.trim().toLowerCase();
    return properties.filter((p) => {
      if (propertyStatusFilter === 'published' && p.status === 'hidden') return false;
      if (propertyStatusFilter === 'hidden' && p.status !== 'hidden') return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        (p.city ?? '').toLowerCase().includes(q) ||
        (p.address ?? '').toLowerCase().includes(q)
      );
    });
  }, [properties, propertySearch, propertyStatusFilter]);

  const filteredRequests = useMemo(() => {
    if (requestStatusFilter === 'all') return viewingRequests;
    return viewingRequests.filter((r) => r.status === requestStatusFilter);
  }, [viewingRequests, requestStatusFilter]);

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'properties', label: 'إدارة العقارات', icon: Building2, count: properties.length },
    { id: 'requests', label: 'طلبات المعاينة', icon: CalendarClock, count: stats.pendingRequests },
    { id: 'notifications', label: 'الإشعارات', icon: Bell, count: unreadCount },
    { id: 'admins', label: 'المديرون', icon: ShieldCheck },
  ];

  const propertyToDelete = useMemo(
    () => properties.find((p) => p.id === confirmDeleteId) ?? null,
    [properties, confirmDeleteId]
  );

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    setActionError(null);
    setActionSuccess(null);
    setDeleting(true);
    try {
      await onDeleteProperty(confirmDeleteId);
      setConfirmDeleteId(null);
      setActionSuccess('تم حذف العقار وجميع الصور والفيديوهات المرتبطة به بنجاح.');
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      setActionError(msg || 'تعذر حذف العقار من قاعدة البيانات.');
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleTogglePublishClick = async (id: string, nextPublished: boolean) => {
    setActionError(null);
    setActionSuccess(null);
    setTogglingPublishId(id);
    try {
      await onTogglePublish(id, nextPublished);
      setActionSuccess(nextPublished ? 'تم نشر العقار للزوار بنجاح.' : 'تم إخفاء العقار عن الزوار بنجاح.');
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      setActionError(msg || 'تعذر تحديث حالة نشر العقار.');
    } finally {
      setTogglingPublishId(null);
    }
  };

  const handleViewingStatusChange = async (id: string, nextStatus: ViewingStatus) => {
    setActionError(null);
    setActionSuccess(null);
    setUpdatingRequestId(id);
    try {
      await onUpdateViewingStatus(id, nextStatus);
      setActionSuccess(`تم تحديث حالة طلب المعاينة إلى «${VIEWING_STATUS_LABELS[nextStatus]}».`);
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      setActionError(msg || 'تعذر تحديث حالة طلب المعاينة.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleMarkNotificationReadClick = async (id: string) => {
    setActionError(null);
    setMarkingNotificationId(id);
    try {
      await onMarkNotificationRead(id);
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      setActionError(msg || 'تعذر تحديث حالة الإشعار.');
    } finally {
      setMarkingNotificationId(null);
    }
  };

  const handleMarkAllNotificationsReadClick = async () => {
    setActionError(null);
    setMarkingAllNotifications(true);
    try {
      await onMarkAllNotificationsRead();
    } catch (err) {
      const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
      setActionError(msg || 'تعذر تحديث الإشعارات.');
    } finally {
      setMarkingAllNotifications(false);
    }
  };

  const handleTabChange = (nextTab: AdminTab) => {
    setActiveTab(nextTab);
    if (
      onRefreshData &&
      (nextTab === 'overview' || nextTab === 'requests' || nextTab === 'notifications')
    ) {
      void onRefreshData();
    }
  };

  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#F4F5F7] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-[272px] bg-[#0B132B] text-white shrink-0 border-b lg:border-b-0 lg:border-l border-white/10 flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <BrandEmblem className="w-8 h-8 text-white shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base font-bold truncate">{currentAdmin.full_name}</p>
              {currentAdmin.email && (
                <p className="text-xs text-[#D8B979] truncate">{currentAdmin.email}</p>
              )}
            </div>
          </div>

          <nav aria-label="قائمة لوحة التحكم" className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#C5A059] text-[#0B132B] font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`text-xs tabular-nums px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-[#0B132B]/15 text-[#0B132B]'
                          : 'bg-white/10 text-[#D8B979]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onPreviewStorefront}
            className="flex-1 lg:w-full px-3.5 py-2.5 rounded-lg border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
          >
            عرض واجهة العملاء
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex-1 lg:w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-white/5 text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-[1200px] w-full space-y-8">
        {/* Top Action Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#8C6B23]">{OFFICE_INFO.name}</p>
            <h1 className="font-display text-2xl font-bold text-[#0B132B] mt-0.5">
              {navItems.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {onRefreshData && (
              <button
                type="button"
                disabled={isRefreshing}
                onClick={() => void onRefreshData()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-[#0B132B] text-xs font-semibold hover:border-[#C5A059] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-[#8C6B23] ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setEditingProperty(null)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#C5A059]" />
              <span>إضافة عقار جديد</span>
            </button>
          </div>
        </div>

        {(adminError || actionError) && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 space-y-1"
          >
            <p className="font-bold">تنبيه من قاعدة البيانات:</p>
            <p>{actionError || adminError}</p>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-medium text-emerald-800 flex items-center justify-between gap-3"
          >
            <span>{actionSuccess}</span>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="text-xs font-bold text-emerald-900 hover:underline cursor-pointer"
            >
              إخفاء
            </button>
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-medium text-slate-500">إجمالي العقارات</p>
                <p className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                  {stats.totalProperties}
                </p>
                <p className="text-xs text-slate-600 tabular-nums">
                  {stats.published} منشور · {stats.hidden} مخفي
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-medium text-slate-500">العقارات المميزة</p>
                <p className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                  {stats.featured}
                </p>
                <p className="text-xs text-slate-500">مميزة بواسطة الإدارة</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-medium text-slate-500">طلبات المعاينة</p>
                <p className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                  {stats.totalRequests}
                </p>
                <p className="text-xs text-amber-700 font-medium tabular-nums">
                  {stats.pendingRequests} قيد الانتظار · {stats.confirmedRequests} مؤكد
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                <p className="text-xs font-medium text-slate-500">إشعارات غير مقروءة</p>
                <p className="font-display text-3xl font-bold text-[#0B132B] tabular-nums">
                  {unreadCount}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('notifications')}
                  className="text-xs font-semibold text-[#8C6B23] hover:underline cursor-pointer"
                >
                  عرض الإشعارات
                </button>
              </div>
            </div>

            {/* Recent Viewing Requests */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0B132B]">
                  أحدث طلبات المعاينة
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  className="text-xs font-semibold text-[#8C6B23] hover:underline cursor-pointer"
                >
                  عرض جميع الطلبات
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {viewingRequests.slice(0, 5).map((req) => (
                  <div
                    key={req.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#0B132B]">
                        {req.customer_name || 'عميل'} ·{' '}
                        <span dir="ltr" className="tabular-nums font-medium text-slate-600">
                          {req.customer_phone || '—'}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        {req.property_title ?? req.property_id} — التاريخ:{' '}
                        <span className="tabular-nums">{formatDateArabic(req.preferred_date)}</span>
                        {req.preferred_time ? ` · الساعة ${formatTimeArabic(req.preferred_time)}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#8C6B23] whitespace-nowrap">
                      {VIEWING_STATUS_LABELS[req.status] ?? req.status ?? 'قيد الانتظار'}
                    </span>
                  </div>
                ))}
                {viewingRequests.length === 0 && (
                  <p className="p-8 text-center text-sm text-slate-500">لا توجد طلبات معاينة مسجلة حالياً.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: PROPERTIES */}
        {activeTab === 'properties' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={propertySearch}
                    onChange={(e) => setPropertySearch(e.target.value)}
                    placeholder="ابحث باسم العقار أو المنطقة..."
                    className="w-full h-10 pr-9 pl-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C5A059]"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                  {(
                    [
                      { id: 'all', label: `الكل (${properties.length})` },
                      { id: 'published', label: `منشور (${stats.published})` },
                      { id: 'hidden', label: `مخفي (${stats.hidden})` },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setPropertyStatusFilter(st.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        propertyStatusFilter === st.id
                          ? 'bg-white text-[#0B132B] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B132B]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                عرض {filteredProperties.length} من أصل {properties.length} عقار
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {filteredProperties.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-3.5 px-4">العقار</th>
                        <th className="py-3.5 px-4">النوع والعملية</th>
                        <th className="py-3.5 px-4">المنطقة</th>
                        <th className="py-3.5 px-4">المساحة</th>
                        <th className="py-3.5 px-4">السعر</th>
                        <th className="py-3.5 px-4">الحالة</th>
                        <th className="py-3.5 px-4">النشر</th>
                        <th className="py-3.5 px-4">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProperties.map((prop) => {
                        const thumb = prop.media?.find((m) => m.media_type === 'image')?.file_url;
                        return (
                          <tr key={prop.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3 min-w-[200px]">
                                <div className="w-14 h-10 rounded-md overflow-hidden bg-[#0B132B] shrink-0">
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={prop.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#C5A059]">
                                      <Building2 className="w-4 h-4" />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  {onViewProperty ? (
                                    <button
                                      type="button"
                                      onClick={() => onViewProperty(prop.id)}
                                      className="font-semibold text-[#0B132B] hover:text-[#8C6B23] text-right line-clamp-1 cursor-pointer"
                                    >
                                      {prop.title}
                                    </button>
                                  ) : (
                                    <p className="font-semibold text-[#0B132B] line-clamp-1">
                                      {prop.title}
                                    </p>
                                  )}
                                  <p className="text-xs text-slate-500">
                                    {prop.featured ? 'مميز · ' : ''}
                                    {(prop.media ?? []).length} وسائط
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {PROPERTY_TYPE_LABELS[prop.property_type]} · {LISTING_TYPE_LABELS[prop.listing_type]}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                              {prop.district}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                              {formatArea(prop.area)}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-[#0B132B] tabular-nums whitespace-nowrap">
                              {formatPrice(prop.price, prop.listing_type)}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                              {PROPERTY_STATUS_LABELS[prop.status] ?? 'منشور'}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                disabled={togglingPublishId === prop.id}
                                onClick={() =>
                                  handleTogglePublishClick(prop.id, prop.status === 'hidden')
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                                  prop.status !== 'hidden'
                                    ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {prop.status !== 'hidden' ? (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>{togglingPublishId === prop.id ? 'جاري التحديث...' : 'منشور'}</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    <span>{togglingPublishId === prop.id ? 'جاري التحديث...' : 'مخفي'}</span>
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingProperty(prop)}
                                  title="تعديل العقار والوسائط"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B132B] hover:border-[#C5A059] cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>تعديل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(prop.id)}
                                  title="حذف العقار"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600">لا توجد عقارات مسجلة حالياً.</p>
                  <button
                    type="button"
                    onClick={() => setEditingProperty(null)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B132B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#C5A059]" />
                    <span>إضافة أول عقار</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: VIEWING REQUESTS */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg self-start w-fit">
              {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((status) => {
                const count =
                  status === 'all'
                    ? viewingRequests.length
                    : viewingRequests.filter((r) => r.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setRequestStatusFilter(status)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      requestStatusFilter === status
                        ? 'bg-[#0B132B] text-white'
                        : 'text-slate-600 hover:text-[#0B132B]'
                    }`}
                  >
                    {status === 'all' ? 'الكل' : VIEWING_STATUS_LABELS[status]} ({count})
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {filteredRequests.map((req) => {
                const safePhone = req.customer_phone ?? '';
                const digitsOnly = safePhone.replace(/[^0-9]/g, '');
                const waDigits = digitsOnly.startsWith('01') ? `2${digitsOnly}` : digitsOnly;
                const statusLabel = VIEWING_STATUS_LABELS[req.status] ?? req.status ?? 'قيد الانتظار';
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-bold text-[#0B132B]">{req.customer_name || 'عميل'}</span>
                        <span aria-hidden="true">·</span>
                        <a
                          href={`tel:${safePhone}`}
                          dir="ltr"
                          className="tabular-nums font-semibold text-[#8C6B23] hover:underline"
                        >
                          {safePhone || '—'}
                        </a>
                        <span aria-hidden="true">·</span>
                        <span className="text-xs font-semibold text-slate-600">
                          {statusLabel}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-slate-800">
                        العقار المطلوب: {req.property_title ?? req.property_id}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
                        <span>التاريخ المفضل: {formatDateArabic(req.preferred_date)}</span>
                        {req.preferred_time && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>الوقت المفضل: {formatTimeArabic(req.preferred_time)}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>تاريخ الإرسال: {formatDateTimeArabic(req.created_at)}</span>
                      </div>

                      {req.notes && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                          ملاحظات إضافية: {req.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`tel:${safePhone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B132B] hover:border-[#C5A059]"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>اتصال بالعميل</span>
                      </a>
                      {waDigits && (
                        <a
                          href={buildWhatsAppLink(
                            waDigits,
                            `مرحباً ${req.customer_name}، نتواصل معكم من ${OFFICE_INFO.name} بخصوص طلب معاينة ${req.property_title ?? 'العقار'}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B132B] hover:border-[#C5A059]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب العميل</span>
                        </a>
                      )}

                      <select
                        aria-label="تحديث حالة الطلب"
                        disabled={updatingRequestId === req.id}
                        value={req.status in VIEWING_STATUS_LABELS ? req.status : 'pending'}
                        onChange={(e) =>
                          handleViewingStatusChange(req.id, e.target.value as ViewingStatus)
                        }
                        className="h-9 px-3 rounded-lg bg-[#0B132B] text-white text-xs font-semibold focus:outline-none disabled:opacity-50 cursor-pointer"
                      >
                        {(Object.keys(VIEWING_STATUS_LABELS) as ViewingStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {VIEWING_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}

              {filteredRequests.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  {viewingRequests.length === 0
                    ? 'لا توجد طلبات معاينة مسجلة حالياً.'
                    : 'لا توجد طلبات معاينة ضمن هذه الحالة.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <p className="text-xs font-semibold text-slate-600 tabular-nums">
                {unreadCount} إشعار جديد
              </p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAllNotifications}
                  onClick={handleMarkAllNotificationsReadClick}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C6B23] hover:text-[#0B132B] disabled:opacity-50 cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>{markingAllNotifications ? 'جاري التحديث...' : 'تحديد الكل كمقروء'}</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    notif.is_read ? 'bg-white' : 'bg-[#F6EFE0]/45'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#0B132B]">{notif.title}</h3>
                      <span
                        className={`text-[11px] font-semibold ${
                          notif.is_read ? 'text-slate-400' : 'text-[#8C6B23]'
                        }`}
                      >
                        {notif.is_read ? 'تمت قراءته' : 'جديد'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600">{notif.message}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {formatDateTimeArabic(notif.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {notif.request_id && (
                      <button
                        type="button"
                        onClick={() => {
                          setRequestStatusFilter('all');
                          setActiveTab('requests');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B132B] hover:border-[#C5A059] cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5 text-[#8C6B23]" />
                        <span>عرض الطلبات</span>
                      </button>
                    )}

                    {!notif.is_read && (
                      <button
                        type="button"
                        disabled={markingNotificationId === notif.id}
                        onClick={() => handleMarkNotificationReadClick(notif.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#0B132B] hover:bg-slate-50 disabled:opacity-50 shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{markingNotificationId === notif.id ? 'جاري التحديث...' : 'تمت القراءة'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {notifications.length === 0 && (
                <p className="p-10 text-center text-sm text-slate-500">لا توجد إشعارات حالياً.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB: ADMINS */}
        {activeTab === 'admins' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0B132B]">
                مديرو {OFFICE_INFO.name} (2 فقط)
              </h2>
              <p className="text-xs text-slate-500">
                يقتصر النظام على مديرَين اثنين فقط بصلاحيات كاملة متساوية عبر Supabase Auth وجدول admins، ولا يُسمح بإنشاء حسابات إدارية ذاتياً.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {adminsList.length > 0
                ? adminsList.map((adm) => (
                    <div
                      key={adm.id}
                      className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-display text-base font-bold text-[#0B132B]">
                          {adm.full_name}
                        </p>
                        <span className="text-xs font-semibold text-[#8C6B23]">صلاحيات كاملة</span>
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        مُفعّل بتاريخ: {formatDateArabic(adm.created_at)}
                      </p>
                    </div>
                  ))
                : OFFICE_INFO.authorizedAdmins.map((adminName) => (
                    <div
                      key={adminName}
                      className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-display text-base font-bold text-[#0B132B]">
                          {adminName}
                        </p>
                        <span className="text-xs font-semibold text-[#8C6B23]">صلاحيات كاملة</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        يتم ربط الحساب عند إنشاء الدخول عبر Supabase Auth وجدول admins
                      </p>
                    </div>
                  ))}
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Property Modal */}
      {editingProperty !== undefined && (
        <PropertyFormModal
          property={editingProperty}
          onClose={() => setEditingProperty(undefined)}
          onSaveProperty={onSaveProperty}
          onUploadMedia={onUploadMedia}
          onDeleteMedia={onDeleteMedia}
          onSetPrimaryMedia={onSetPrimaryMedia}
          onViewProperty={onViewProperty}
        />
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#060B19]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#0B132B]">
              تأكيد حذف العقار
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              هل أنت متأكد من رغبتك في حذف العقار{' '}
              {propertyToDelete ? (
                <span className="font-bold text-[#0B132B]">«{propertyToDelete.title}»</span>
              ) : null}{' '}
              نهائياً؟ سيتم حذف سجل العقار وجميع الصور والفيديوهات المرتبطة به من قاعدة البيانات ومساحة التخزين، ولا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'جاري الحذف...' : 'تأكيد الحذف النهائي'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
