import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#352A25] text-[#FFFCF9] font-medium transition hover:bg-[#4B3C35] active:scale-[0.98] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7D6C8] bg-[#FFF8F2] text-[#352A25] font-medium transition hover:bg-[#F8E5D9] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Smartphone className="w-4 h-4 text-[#E87932]" />
        <span>{isIOS ? 'Pasang di iOS' : 'Aplikasi PWA / APK'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A25]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFCF9] border border-[#EFE3D8] p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-editorial text-xl font-semibold text-[#352A25]">
                Pasang Lumina Beauty
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#7C6A60] hover:bg-[#F8E5D9] transition"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-[#5A4941] leading-relaxed">
              {isIOS ? (
                <>
                  <p>1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah bawah Safari.</p>
                  <p>2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</p>
                  <p>3. Ketuk <strong>Tambah</strong> untuk membuka Lumina Beauty seperti aplikasi native.</p>
                </>
              ) : (
                <>
                  <p>Aplikasi ini siap dipasang sebagai <strong>PWA (Android, iOS, Desktop)</strong> maupun dikemas menjadi <strong>Android APK</strong> melalui Capacitor (`capacitor.config.ts` telah terkonfigurasi).</p>
                  <p className="text-xs text-[#7C6A60]">
                    Pada Chrome Android / Desktop, buka menu browser lalu pilih <strong>Install App</strong> atau <strong>Tambahkan ke Layar Utama</strong>.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] transition"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
