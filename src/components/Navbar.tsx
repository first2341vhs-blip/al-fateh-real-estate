import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export type AppRoute = 'home' | 'properties' | 'details' | 'contact' | 'admin';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  isAdminLoggedIn: boolean;
}

export function BrandEmblem({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="36" height="36" rx="4" stroke="#C5A059" strokeWidth="1.75" />
      <path d="M12 29V15.5L20 9.5L28 15.5V29" stroke="#C5A059" strokeWidth="1.75" strokeLinejoin="round" />
      <path d="M16.5 29V20.5H23.5V29" stroke="currentColor" strokeWidth="1.5" />
      <line x1="9" y1="29" x2="31" y2="29" stroke="#C5A059" strokeWidth="1.75" />
    </svg>
  );
}

export function Navbar({ activeRoute, onNavigate, isAdminLoggedIn }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleNav = (route: AppRoute, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B132B]/95 backdrop-blur-md border-b border-white/10 text-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-3 text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059]"
        >
          <BrandEmblem className="w-8 h-8 text-white shrink-0" />
          <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            الفاتح للعقارات
          </span>
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-200"
        >
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] ${
              activeRoute === 'home'
                ? 'text-[#D8B979] border-[#C5A059]'
                : 'border-transparent hover:text-white hover:border-white/30'
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => handleNav('properties')}
            className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] ${
              activeRoute === 'properties' || activeRoute === 'details'
                ? 'text-[#D8B979] border-[#C5A059]'
                : 'border-transparent hover:text-white hover:border-white/30'
            }`}
          >
            العقارات
          </button>
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] ${
              activeRoute === 'contact'
                ? 'text-[#D8B979] border-[#C5A059]'
                : 'border-transparent hover:text-white hover:border-white/30'
            }`}
          >
            تواصل معنا
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] ${
              activeRoute === 'admin'
                ? 'text-[#D8B979] border-[#C5A059]'
                : 'border-transparent hover:text-white hover:border-white/30'
            }`}
          >
            {isAdminLoggedIn ? 'لوحة الإدارة' : 'دخول الإدارة'}
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('properties')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-sm font-semibold rounded-lg bg-[#C5A059] text-[#0B132B] hover:bg-[#D8B979] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
          >
            تصفح العقارات
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059]"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0B132B] border-t border-white/10 px-4 py-4 space-y-1.5">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`block w-full text-right px-4 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === 'home' ? 'bg-white/10 text-[#D8B979] font-bold' : 'text-slate-100 hover:bg-white/5'
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => handleNav('properties')}
            className={`block w-full text-right px-4 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === 'properties' || activeRoute === 'details'
                ? 'bg-white/10 text-[#D8B979] font-bold'
                : 'text-slate-100 hover:bg-white/5'
            }`}
          >
            جميع العقارات
          </button>
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className={`block w-full text-right px-4 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === 'contact' ? 'bg-white/10 text-[#D8B979] font-bold' : 'text-slate-100 hover:bg-white/5'
            }`}
          >
            تواصل معنا
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`block w-full text-right px-4 min-h-[44px] py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              activeRoute === 'admin' ? 'bg-white/10 text-[#D8B979] font-bold' : 'text-[#D8B979] hover:bg-white/5'
            }`}
          >
            {isAdminLoggedIn ? 'لوحة الإدارة' : 'دخول الإدارة'}
          </button>
        </div>
      )}
    </header>
  );
}
