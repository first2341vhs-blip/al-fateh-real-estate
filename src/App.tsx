import { useCallback, useEffect, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { QuickWhatsAppBar } from './components/QuickWhatsAppBar';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailsPage } from './pages/PropertyDetailsPage';
import { realEstateService } from './services/realEstateService';
import type {
  AdminNotification,
  AdminRecord,
  MediaType,
  Property,
  PropertyFilters,
  PropertyMedia,
  ViewingRequest,
  ViewingStatus,
} from './types/database';

const DEFAULT_FILTERS: PropertyFilters = {
  query: '',
  propertyType: 'all',
  listingType: 'all',
  district: 'all',
  minPrice: '',
  maxPrice: '',
  minArea: '',
  maxArea: '',
  minBedrooms: '',
  sortBy: 'newest',
};

const VALID_ROUTES: AppRoute[] = ['home', 'properties', 'details', 'contact', 'admin'];

function parseHashRoute(): { route: AppRoute; propertyId: string | null } {
  if (typeof window === 'undefined') {
    return { route: 'home', propertyId: null };
  }
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'home', propertyId: null };
  if (raw.startsWith('property/')) {
    const id = decodeURIComponent(raw.slice('property/'.length)).trim();
    return id ? { route: 'details', propertyId: id } : { route: 'properties', propertyId: null };
  }
  if ((VALID_ROUTES as string[]).includes(raw) && raw !== 'details') {
    return { route: raw as AppRoute, propertyId: null };
  }
  return { route: 'home', propertyId: null };
}

function updateUrlHash(nextRoute: AppRoute, propertyId?: string | null) {
  if (typeof window === 'undefined') return;
  const targetHash =
    nextRoute === 'details' && propertyId
      ? `#property/${encodeURIComponent(propertyId)}`
      : nextRoute === 'home'
        ? ''
        : `#${nextRoute}`;
  if (window.location.hash !== targetHash) {
    if (targetHash) {
      window.history.pushState(null, '', targetHash);
    } else {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  }
}

export default function App() {
  const initialHash = parseHashRoute();
  const [route, setRoute] = useState<AppRoute>(initialHash.route);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(initialHash.propertyId);
  const [filters, setFilters] = useState<PropertyFilters>(DEFAULT_FILTERS);

  const [publishedProperties, setPublishedProperties] = useState<Property[]>([]);
  const [adminProperties, setAdminProperties] = useState<Property[]>([]);
  const [viewingRequests, setViewingRequests] = useState<ViewingRequest[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<AdminRecord | null>(null);
  const currentAdminIdRef = useRef<string | undefined>(undefined);
  currentAdminIdRef.current = currentAdmin?.id;
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshingAdmin, setIsRefreshingAdmin] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adminLoadError, setAdminLoadError] = useState<string | null>(null);

  const loadPublicData = useCallback(async () => {
    try {
      setLoadError(null);
      const published = await realEstateService.getPublishedProperties();
      setPublishedProperties(published);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      const detail =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : '';

      if (code === '42501') {
        console.warn('Supabase permission required for authenticated/anon role:', detail);
        setLoadError(
          'تعذر تحميل العقارات لأن صلاحية القراءة (GRANT SELECT) على جدول properties غير مفعلة للدور الحالي (authenticated) في Supabase.'
        );
      } else {
        console.error('Supabase properties load error:', err);
        setLoadError(
          detail
            ? `تعذر تحميل بيانات العقارات من قاعدة البيانات (${detail}).`
            : 'تعذر تحميل بيانات العقارات من قاعدة البيانات.'
        );
      }
      setPublishedProperties([]);
    }
  }, []);

  const loadAdminData = useCallback(
    async (adminId?: string) => {
      const targetAdminId = adminId ?? currentAdminIdRef.current;
      if (!targetAdminId) return;
      setIsRefreshingAdmin(true);
      try {
        const results = await Promise.allSettled([
          realEstateService.getAllPropertiesAdmin(),
          realEstateService.getViewingRequests(),
          realEstateService.getNotifications(targetAdminId),
          realEstateService.getAuthorizedAdmins(),
        ]);

      const errors: string[] = [];

      if (results[0].status === 'fulfilled') {
        setAdminProperties(results[0].value);
      } else {
        const msg =
          results[0].reason && typeof results[0].reason === 'object' && 'message' in results[0].reason
            ? String((results[0].reason as { message: unknown }).message)
            : 'تعذر قراءة جدول properties';
        errors.push(`العقارات: ${msg}`);
      }

      if (results[1].status === 'fulfilled') {
        setViewingRequests(results[1].value);
      } else {
        const msg =
          results[1].reason && typeof results[1].reason === 'object' && 'message' in results[1].reason
            ? String((results[1].reason as { message: unknown }).message)
            : 'تعذر قراءة جدول viewing_requests';
        errors.push(`طلبات المعاينة: ${msg}`);
      }

      if (results[2].status === 'fulfilled') {
        setNotifications(results[2].value);
      } else {
        const msg =
          results[2].reason && typeof results[2].reason === 'object' && 'message' in results[2].reason
            ? String((results[2].reason as { message: unknown }).message)
            : 'تعذر قراءة جدول notifications';
        errors.push(`الإشعارات: ${msg}`);
      }

      if (results[3].status === 'fulfilled') {
        setAdminsList(results[3].value);
      } else {
        const msg =
          results[3].reason && typeof results[3].reason === 'object' && 'message' in results[3].reason
            ? String((results[3].reason as { message: unknown }).message)
            : 'تعذر قراءة جدول admins';
        errors.push(`المديرون: ${msg}`);
      }

        setAdminLoadError(errors.length > 0 ? errors.join(' | ') : null);
      } finally {
        setIsRefreshingAdmin(false);
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await loadPublicData();
        const sessionAdmin = await realEstateService.getCurrentAdminSession();
        if (mounted && sessionAdmin) {
          setCurrentAdmin(sessionAdmin);
          await loadAdminData(sessionAdmin.id);
        }
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadPublicData, loadAdminData]);

  // Realtime subscription for admin notifications and viewing requests
  useEffect(() => {
    if (!currentAdmin) return;
    const unsubscribe = realEstateService.subscribeToAdminUpdates(currentAdmin.id, () => {
      void loadAdminData(currentAdmin.id);
    });
    return unsubscribe;
  }, [currentAdmin, loadAdminData]);

  // Refresh admin data when window gains focus or periodically while viewing Admin Dashboard
  useEffect(() => {
    if (!currentAdmin) return;

    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') {
        void loadAdminData(currentAdmin.id);
      }
    };

    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);

    const intervalId =
      route === 'admin'
        ? window.setInterval(() => {
            if (document.visibilityState === 'visible') {
              void loadAdminData(currentAdmin.id);
            }
          }, 15000)
        : null;

    return () => {
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [currentAdmin, route, loadAdminData]);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      setSelectedPropertyId(parsed.propertyId);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (nextRoute: AppRoute, sectionId?: string) => {
    setRoute(nextRoute);
    if (nextRoute !== 'details') {
      setSelectedPropertyId(null);
      updateUrlHash(nextRoute, null);
    }

    if (nextRoute === 'admin' && currentAdminIdRef.current) {
      void loadAdminData(currentAdminIdRef.current);
    }

    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectProperty = (propertyId: string) => {
    setSelectedPropertyId(propertyId);
    setRoute('details');
    updateUrlHash('details', propertyId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchNavigate = (partial: Partial<PropertyFilters>) => {
    setFilters({ ...DEFAULT_FILTERS, ...partial });
    setRoute('properties');
    updateUrlHash('properties', null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitViewingRequest = async (input: {
    property_id: string;
    property_title: string;
    customer_name: string;
    customer_phone: string;
    preferred_date: string;
    preferred_time: string;
    notes: string;
  }) => {
    await realEstateService.submitViewingRequest(input);
    if (currentAdmin) {
      await loadAdminData(currentAdmin.id);
    }
  };

  const handleAdminLoginSuccess = async (admin: AdminRecord) => {
    setCurrentAdmin(admin);
    await loadAdminData(admin.id);
    setRoute('admin');
    updateUrlHash('admin', null);
  };

  const handleAdminSignOut = async () => {
    await realEstateService.signOutAdmin();
    setCurrentAdmin(null);
    setAdminProperties([]);
    setViewingRequests([]);
    setNotifications([]);
    setAdminsList([]);
    setRoute('home');
    updateUrlHash('home', null);
  };

  const handleSaveProperty = async (
    payload: Omit<Property, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Property> => {
    const saved = await realEstateService.saveProperty(payload);
    await Promise.all([loadPublicData(), loadAdminData()]);
    return saved;
  };

  const handleTogglePublish = async (id: string, nextState: boolean) => {
    await realEstateService.togglePublishProperty(id, nextState);
    await Promise.all([loadPublicData(), loadAdminData()]);
  };

  const handleDeleteProperty = async (id: string) => {
    await realEstateService.deleteProperty(id);
    await Promise.all([loadPublicData(), loadAdminData()]);
  };

  const handleUploadMedia = async (
    propertyId: string,
    file: File,
    mediaType: MediaType,
    displayOrder: number
  ): Promise<PropertyMedia> => {
    const created = await realEstateService.uploadPropertyMedia(
      propertyId,
      file,
      mediaType,
      displayOrder
    );
    await Promise.all([loadPublicData(), loadAdminData()]);
    return created;
  };

  const handleDeleteMedia = async (
    propertyId: string,
    mediaId: string,
    fileUrl?: string
  ) => {
    await realEstateService.removePropertyMedia(propertyId, mediaId, fileUrl);
    await Promise.all([loadPublicData(), loadAdminData()]);
  };

  const handleSetPrimaryMedia = async (propertyId: string, mediaId: string) => {
    await realEstateService.setPrimaryMedia(propertyId, mediaId);
    await Promise.all([loadPublicData(), loadAdminData()]);
  };

  const handleUpdateViewingStatus = async (id: string, status: ViewingStatus) => {
    await realEstateService.updateViewingStatus(id, status);
    await loadAdminData();
  };

  const handleMarkNotificationRead = async (id: string) => {
    await realEstateService.markNotificationRead(id);
    await loadAdminData();
  };

  const handleMarkAllNotificationsRead = async () => {
    await realEstateService.markAllNotificationsRead(currentAdmin?.id);
    await loadAdminData();
  };

  const selectedProperty =
    publishedProperties.find((p) => p.id === selectedPropertyId) ??
    (currentAdmin ? adminProperties.find((p) => p.id === selectedPropertyId) ?? null : null);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#0F172A]">
      <Navbar
        activeRoute={route}
        onNavigate={handleNavigate}
        isAdminLoggedIn={Boolean(currentAdmin)}
      />

      {loadError && route !== 'admin' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-medium text-amber-900">
          {loadError}
        </div>
      )}

      <div className="flex-1">
        {isLoading ? (
          <div className="max-w-[1280px] mx-auto px-4 py-16 space-y-6">
            <div className="h-56 rounded-2xl bg-slate-200 animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
              <div className="h-64 rounded-xl bg-slate-200 animate-pulse" />
            </div>
          </div>
        ) : route === 'home' ? (
          <HomePage
            properties={publishedProperties}
            onSelectProperty={handleSelectProperty}
            onSearchNavigate={handleSearchNavigate}
          />
        ) : route === 'properties' ? (
          <PropertiesPage
            properties={publishedProperties}
            filters={filters}
            onFiltersChange={setFilters}
            onResetFilters={() => setFilters(DEFAULT_FILTERS)}
            onSelectProperty={handleSelectProperty}
          />
        ) : route === 'contact' ? (
          <ContactPage onBrowseProperties={() => handleNavigate('properties')} />
        ) : route === 'details' && selectedProperty ? (
          <PropertyDetailsPage
            property={selectedProperty}
            onBack={() => handleNavigate('properties')}
            onSubmitViewingRequest={handleSubmitViewingRequest}
          />
        ) : route === 'admin' ? (
          currentAdmin ? (
            <AdminDashboard
              currentAdmin={currentAdmin}
              adminsList={adminsList}
              properties={adminProperties}
              viewingRequests={viewingRequests}
              notifications={notifications}
              onSignOut={handleAdminSignOut}
              onSaveProperty={handleSaveProperty}
              onTogglePublish={handleTogglePublish}
              onDeleteProperty={handleDeleteProperty}
              onUploadMedia={handleUploadMedia}
              onDeleteMedia={handleDeleteMedia}
              onSetPrimaryMedia={handleSetPrimaryMedia}
              onUpdateViewingStatus={handleUpdateViewingStatus}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onPreviewStorefront={() => handleNavigate('home')}
              onViewProperty={handleSelectProperty}
              onRefreshData={() => loadAdminData(currentAdmin.id)}
              isRefreshing={isRefreshingAdmin}
              adminError={adminLoadError}
            />
          ) : (
            <AdminLogin
              onLoginSuccess={handleAdminLoginSuccess}
              onCancel={() => handleNavigate('home')}
            />
          )
        ) : (
          <HomePage
            properties={publishedProperties}
            onSelectProperty={handleSelectProperty}
            onSearchNavigate={handleSearchNavigate}
          />
        )}
      </div>

      {route !== 'admin' && (
        <>
          <QuickWhatsAppBar
            message={
              route === 'details' && selectedProperty
                ? `السلام عليكم، أستفسر عن العقار: "${selectedProperty.title}" في ${selectedProperty.district}.`
                : undefined
            }
          />
          <Footer onNavigate={handleNavigate} />
        </>
      )}
    </div>
  );
}
