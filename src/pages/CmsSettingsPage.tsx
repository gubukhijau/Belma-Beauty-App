import React, { useEffect, useState } from 'react';
import { Trash2, Plus, Upload } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Banner, CmsSettings } from '../types/commerce';
import { SafeImage } from '../components/SafeImage';
import { readFileAsDataURL } from '../utils/format';
import { IMG_HERO_RITUAL } from '../data/seedData';

export const CmsSettingsPage: React.FC = () => {
  const { db, updateCmsSettings, saveBanner, deleteBanner } = useStore();
  const [tab, setTab] = useState<'store' | 'login' | 'banners' | 'payments' | 'policies'>('store');
  const [settings, setSettings] = useState<CmsSettings>(db.settings);

  useEffect(() => {
    setSettings(db.settings);
  }, [db.settings]);

  // Banner creation form
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bCta, setBCta] = useState('Belanja Sekarang');
  const [bDiscount, setBDiscount] = useState('');
  const [bType, setBType] = useState<'hero' | 'special'>('hero');
  const [bImage, setBImage] = useState(db.banners[0]?.image ?? '');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateCmsSettings({
      ...settings,
      logoUrl: settings.logoUrl ?? '',
      loginImageUrl: settings.loginImageUrl ?? '',
      loginTitle: settings.loginTitle ?? '',
      loginDescription: settings.loginDescription ?? '',
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await readFileAsDataURL(f, 480, 0.85, true);
    setSettings((prev) => ({ ...prev, logoUrl: url }));
    e.target.value = '';
  };

  const handleLoginImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = await readFileAsDataURL(f, 900, 0.78);
    setSettings((prev) => ({ ...prev, loginImageUrl: url }));
    e.target.value = '';
  };

  const handleBannerImgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBImage(await readFileAsDataURL(f));
    e.target.value = '';
  };

  const handleCreateBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    saveBanner({
      title: bTitle.trim(),
      subtitle: bSubtitle.trim(),
      ctaLabel: bCta.trim() || 'Lihat Produk',
      discountLabel: bDiscount.trim() || undefined,
      image: bImage,
      type: bType,
      active: true,
      sortOrder: db.banners.length + 1,
    });
    setBTitle('');
    setBSubtitle('');
    setBDiscount('');
  };

  const toggleBannerActive = (b: Banner) => {
    saveBanner({ ...b, active: !b.active });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          Pengaturan CMS &amp; Toko
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Kelola identitas toko, banner etalase, ekspedisi, metode pembayaran, serta dokumen kebijakan.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {([
          ['store', 'Identitas & Kontak'],
          ['login', 'Halaman Login'],
          ['banners', `Banner (${db.banners.length})`],
          ['payments', 'Pembayaran & Ekspedisi'],
          ['policies', 'Kebijakan & Legal'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[40px] ${
              tab === key
                ? 'bg-[#352A25] text-[#FFFCF9]'
                : 'bg-[#FFF8F2] border border-[#EFE3D8] text-[#5A4941]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'store' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 md:p-6 space-y-5"
        >
          {/* Logo Header Upload */}
          <div className="rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-16 min-w-[140px] max-w-[220px] px-4 rounded-xl bg-[#FFF8F2] border border-dashed border-[#E7D6C8] flex items-center justify-center shrink-0">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.storeName}
                  className="max-h-12 max-w-[180px] w-auto object-contain"
                />
              ) : (
                <span className="w-10 h-10 rounded-xl bg-[#E87932] text-[#FFFCF9] font-editorial font-bold text-lg flex items-center justify-center">
                  {(settings.storeName || 'L').slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div>
                <p className="text-sm font-semibold text-[#352A25]">Logo Header</p>
                <p className="text-xs text-[#7C6A60]">
                  Ditampilkan di header aplikasi tanpa teks nama toko. Disarankan PNG/SVG transparan (tinggi proporsional).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-xs font-semibold text-[#352A25] cursor-pointer hover:bg-[#F8E5D9] transition">
                  <Upload className="w-3.5 h-3.5 text-[#E87932]" />
                  <span>{settings.logoUrl ? 'Ganti Logo' : 'Unggah Logo'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="hidden" />
                </label>
                {settings.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, logoUrl: '' }))}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#C53D3D] hover:bg-[#FDECEC] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Logo</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nama Toko</label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Judul Utama Etalase</label>
              <input
                type="text"
                value={settings.heroHeading}
                onChange={(e) => setSettings({ ...settings, heroHeading: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">WhatsApp Toko</label>
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Email Resmi</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Instagram</label>
              <input
                type="text"
                value={settings.instagram}
                onChange={(e) => setSettings({ ...settings, instagram: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Batas Peringatan Stok Menipis</label>
              <input
                type="number"
                min={1}
                value={settings.lowStockThreshold}
                onChange={(e) => setSettings({ ...settings, lowStockThreshold: Number(e.target.value) })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Alamat Toko</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Informasi Toko</label>
            <textarea
              rows={3}
              value={settings.storeInfo}
              onChange={(e) => setSettings({ ...settings, storeInfo: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
          >
            Simpan Pengaturan Toko
          </button>
        </form>
      )}

      {tab === 'login' && (
        <form
          onSubmit={handleSaveSettings}
          className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
        >
          {/* Live Preview */}
          <div className="md:col-span-5 rounded-3xl overflow-hidden bg-[#FFF8F2] border border-[#EFE3D8] relative min-h-[340px]">
            <SafeImage
              src={settings.loginImageUrl || IMG_HERO_RITUAL}
              alt={settings.loginTitle || settings.storeName}
              className="w-full h-full object-cover absolute inset-0"
            />
            <div className="relative min-h-[340px] bg-gradient-to-t from-[#352A25]/82 via-[#352A25]/25 to-transparent p-6 flex flex-col justify-end text-[#FFFCF9]">
              <p className="text-xs tracking-wide text-[#F8E5D9]">{settings.storeName}</p>
              <h2 className="font-editorial text-2xl font-semibold mt-1 leading-tight">
                {settings.loginTitle || settings.heroHeading}
              </h2>
              <p className="mt-2 text-xs text-[#FFF8F2]/85 leading-relaxed">
                {settings.loginDescription ||
                  'Platform e-commerce kecantikan & CMS multi-role dengan database Cloud Firestore yang tersinkronisasi di seluruh perangkat.'}
              </p>
            </div>
          </div>

          {/* Editor Fields */}
          <div className="md:col-span-7 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 md:p-6 space-y-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Pengaturan Tampilan Halaman Login
              </h2>
              <p className="text-xs text-[#7C6A60] mt-0.5">
                Hanya dapat diubah oleh Owner &amp; Developer. Perubahan langsung tampil di halaman masuk.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#5A4941]">Gambar Utama Halaman Login</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-semibold text-[#352A25] cursor-pointer hover:bg-[#F8E5D9] transition">
                  <Upload className="w-3.5 h-3.5 text-[#E87932]" />
                  <span>{settings.loginImageUrl ? 'Ganti Gambar Login' : 'Unggah Gambar Login'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLoginImageUpload}
                    className="hidden"
                  />
                </label>
                {settings.loginImageUrl && (
                  <button
                    type="button"
                    onClick={() => setSettings((prev) => ({ ...prev, loginImageUrl: '' }))}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#C53D3D] hover:bg-[#FDECEC] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Gunakan Default</span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Judul Halaman Login</label>
              <input
                type="text"
                value={settings.loginTitle ?? ''}
                onChange={(e) => setSettings({ ...settings, loginTitle: e.target.value })}
                placeholder={settings.heroHeading || 'Discover Beauty'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Deskripsi Halaman Login</label>
              <textarea
                rows={4}
                value={settings.loginDescription ?? ''}
                onChange={(e) => setSettings({ ...settings, loginDescription: e.target.value })}
                placeholder="Platform e-commerce kecantikan & CMS multi-role dengan database Cloud Firestore yang tersinkronisasi di seluruh perangkat."
                className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
            >
              Simpan Halaman Login
            </button>
          </div>
        </form>
      )}

      {tab === 'banners' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleCreateBanner}
            className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3.5"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Tambah Banner Promo</h2>
            <input
              type="text"
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="Judul promosi *"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              required
            />
            <textarea
              rows={2}
              value={bSubtitle}
              onChange={(e) => setBSubtitle(e.target.value)}
              placeholder="Deskripsi singkat promosi"
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={bDiscount}
                onChange={(e) => setBDiscount(e.target.value)}
                placeholder="Label promo (mis. Diskon 20%)"
                className="min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
              />
              <select
                value={bType}
                onChange={(e) => setBType(e.target.value as 'hero' | 'special')}
                className="min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
              >
                <option value="hero">Hero Slider</option>
                <option value="special">Special Offer</option>
              </select>
            </div>
            <input
              type="text"
              value={bCta}
              onChange={(e) => setBCta(e.target.value)}
              placeholder="Teks tombol CTA"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
            />
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-medium cursor-pointer">
              <Upload className="w-4 h-4 text-[#E87932]" />
              <span>Unggah Gambar Banner</span>
              <input type="file" accept="image/*" onChange={handleBannerImgUpload} className="hidden" />
            </label>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Terbitkan Banner</span>
            </button>
          </form>

          <div className="md:col-span-7 space-y-3">
            {db.banners.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-3.5 flex items-center gap-3.5"
              >
                <div className="w-24 h-16 rounded-xl overflow-hidden shrink-0 bg-[#F8E5D9]">
                  <SafeImage src={b.image} alt={b.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-[#7C6A60]">
                    {b.type === 'hero' ? 'Hero Slider' : 'Special Offer'} · {b.active ? 'Aktif' : 'Nonaktif'}
                  </p>
                  <p className="text-sm font-semibold text-[#352A25] truncate">{b.title}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleBannerActive(b)}
                    className="px-3 py-1.5 rounded-lg bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-medium"
                  >
                    {b.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBanner(b.id)}
                    className="w-9 h-9 rounded-lg hover:bg-[#FDECEC] text-[#C53D3D] flex items-center justify-center"
                    aria-label="Hapus banner"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3">
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Metode Pembayaran</h2>
            {settings.paymentMethods.map((pm, idx) => (
              <div key={pm.id} className="p-3.5 rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#352A25]">{pm.name}</p>
                  <p className="text-xs text-[#7C6A60] font-mono">{pm.accountNumber} · {pm.accountHolder}</p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pm.active}
                    onChange={(e) => {
                      const next = [...settings.paymentMethods];
                      next[idx] = { ...pm, active: e.target.checked };
                      setSettings({ ...settings, paymentMethods: next });
                    }}
                    className="accent-[#E87932]"
                  />
                  <span>{pm.active ? 'Aktif' : 'Nonaktif'}</span>
                </label>
              </div>
            ))}
          </div>

          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3">
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Ekspedisi &amp; Tarif</h2>
            {settings.couriers.map((c, idx) => (
              <div key={c.id} className="p-3.5 rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#352A25]">{c.name} {c.service}</p>
                  <p className="text-xs text-[#7C6A60]">Estimasi {c.etaDays}</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={c.rate}
                    onChange={(e) => {
                      const next = [...settings.couriers];
                      next[idx] = { ...c, rate: Number(e.target.value) };
                      setSettings({ ...settings, couriers: next });
                    }}
                    className="w-28 min-h-[38px] px-2.5 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-xs font-mono"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={c.active}
                      onChange={(e) => {
                        const next = [...settings.couriers];
                        next[idx] = { ...c, active: e.target.checked };
                        setSettings({ ...settings, couriers: next });
                      }}
                      className="accent-[#E87932]"
                    />
                    <span>Aktif</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold"
          >
            Simpan Pembayaran &amp; Ekspedisi
          </button>
        </form>
      )}

      {tab === 'policies' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Kebijakan Pengembalian</label>
            <textarea
              rows={3}
              value={settings.returnPolicy}
              onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Syarat &amp; Ketentuan</label>
            <textarea
              rows={3}
              value={settings.termsAndConditions}
              onChange={(e) => setSettings({ ...settings, termsAndConditions: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Kebijakan Privasi (Privacy Policy)</label>
            <textarea
              rows={3}
              value={settings.privacyPolicy}
              onChange={(e) => setSettings({ ...settings, privacyPolicy: e.target.value })}
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold"
          >
            Simpan Dokumen Kebijakan
          </button>
        </form>
      )}
    </div>
  );
};
