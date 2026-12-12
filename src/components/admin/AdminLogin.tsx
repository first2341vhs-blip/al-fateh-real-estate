import { AlertTriangle, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { OFFICE_INFO } from '../../config/office';
import { realEstateService } from '../../services/realEstateService';
import type { AdminRecord } from '../../types/database';
import { BrandEmblem } from '../Navbar';

interface AdminLoginProps {
  onLoginSuccess: (admin: AdminRecord) => void;
  onCancel: () => void;
}

export function AdminLogin({ onLoginSuccess, onCancel }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isLiveSupabase = realEstateService.isLiveSupabase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await realEstateService.signInAdmin(email, password);
      if (result.error || !result.admin) {
        setError(result.error || 'تعذر تسجيل الدخول، يرجى التحقق من البيانات.');
        return;
      }
      onLoginSuccess(result.admin);
    } catch {
      setError('حدث خطأ غير متوقع أثناء التحقق من الحساب.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-68px)] bg-[#FAFAFA] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-[#0B132B] text-white p-7 space-y-2">
          <div className="flex items-center gap-3">
            <BrandEmblem className="w-8 h-8 text-white shrink-0" />
            <div>
              <h1 className="font-display text-xl font-bold">لوحة إدارة {OFFICE_INFO.name}</h1>
              <p className="text-xs text-[#D8B979]">
                مخصصة فقط للأستاذ أيمن زايد والأستاذ هشام معوض
              </p>
            </div>
          </div>
        </div>

        <div className="p-7 space-y-5">
          {!isLiveSupabase && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>اتصال Supabase غير مفعّل بعد</span>
              </p>
              <p>
                يرجى إضافة <code className="font-mono">VITE_SUPABASE_URL</code> و{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> في ملف البيئة لتفعيل تسجيل الدخول عبر Supabase Auth وجدول <code className="font-mono">admins</code>.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                البريد الإلكتروني للمدير
              </label>
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-right focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700">
                كلمة المرور
              </label>
              <input
                id="admin-password"
                type="password"
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-sm text-right focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-[#0B132B] text-white text-sm font-semibold hover:bg-[#1C2541] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4 text-[#C5A059]" />
              <span>{loading ? 'جاري التحقق...' : 'تسجيل الدخول للوحة الإدارة'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>التسجيل الذاتي معطل تماماً</span>
            <button
              type="button"
              onClick={onCancel}
              className="font-semibold text-[#0B132B] hover:text-[#8C6B23] cursor-pointer"
            >
              العودة للموقع
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
