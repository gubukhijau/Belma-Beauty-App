import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Cloud, Loader2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { IMG_HERO_RITUAL } from '../data/seedData';
import { SafeImage } from '../components/SafeImage';
import { BOOTSTRAP_DEVELOPER_EMAIL } from '../lib/firebase';

export const AuthPage: React.FC = () => {
  const { db, signInWithGoogle } = useStore();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setError(res.error || 'Gagal masuk dengan Google.');
        return;
      }
      navigate('/');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6EDE4] flex items-center justify-center p-4">
      <div className="w-full max-w-[960px] rounded-[28px] bg-[#FFFCF9] border border-[#EFE3D8] shadow-[0_24px_60px_-24px_rgba(53,42,37,0.14)] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Left Visual Showcase */}
        <div className="md:col-span-5 relative min-h-[240px] md:min-h-[540px] bg-[#FFF8F2]">
          <SafeImage
            src={IMG_HERO_RITUAL}
            alt="Lumina Beauty Collection"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#352A25]/82 via-[#352A25]/25 to-transparent p-6 md:p-8 flex flex-col justify-end text-[#FFFCF9]">
            <p className="text-xs tracking-wide text-[#F8E5D9]">{db.settings.storeName}</p>
            <h1 className="font-editorial text-2xl md:text-3xl font-semibold mt-1 leading-tight">
              {db.settings.heroHeading}
            </h1>
            <p className="mt-2 text-xs md:text-sm text-[#FFF8F2]/85 leading-relaxed">
              Platform e-commerce kecantikan &amp; CMS multi-role dengan database Cloud Firestore yang tersinkronisasi di seluruh perangkat.
            </p>
          </div>
        </div>

        {/* Right Google Auth Panel */}
        <div className="md:col-span-7 p-6 md:p-10 flex flex-col justify-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#E87932] mb-2">
              <Cloud className="w-4 h-4" />
              <span>Firebase Authentication &amp; Cloud Firestore</span>
            </div>
            <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
              Masuk ke {db.settings.storeName}
            </h2>
            <p className="text-sm text-[#7C6A60] mt-2 leading-relaxed">
              Gunakan akun Google Anda untuk masuk secara aman tanpa perlu mengingat kata sandi tambahan.
            </p>
          </div>

          <div className="mt-7 space-y-4">
            {error && (
              <p className="text-xs font-medium text-[#C53D3D] bg-[#FDECEC] px-4 py-3 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="w-full min-h-[52px] rounded-2xl bg-[#352A25] text-[#FFFCF9] text-sm font-semibold flex items-center justify-center gap-3 hover:bg-[#4A3B34] active:scale-[0.99] transition shadow-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menghubungkan ke Google...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M12 21.5c2.6 0 4.8-.9 6.4-2.3l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.1 4.9 5.3 8.8 5.3z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.2-1 2.2-2.1 2.9l3 2.4c1.7-1.6 2.7-4 2.7-7.6z"
                    />
                  </svg>
                  <span>Lanjutkan dengan Google</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-[#EFE3D8] space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#352A25]">
              <ShieldCheck className="w-4 h-4 text-[#E87932]" />
              <span>Sistem Hak Akses Multi-Role Otomatis</span>
            </div>
            <ul className="space-y-2 text-xs text-[#5A4941] leading-relaxed">
              <li>• Pengguna baru otomatis terdaftar sebagai <strong>Pelanggan</strong> dan dapat mengajukan akun Reseller di halaman Profil.</li>
              <li>• Akun <strong>Developer</strong> utama (<span className="font-mono text-[#352A25]">{BOOTSTRAP_DEVELOPER_EMAIL}</span>) otomatis mendapat akses penuh untuk mengatur role Owner, Admin, dan Reseller.</li>
              <li>• Seluruh produk, pesanan, chat, resi, laporan, dan pengaturan CMS disimpan aman di Cloud Firestore.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
