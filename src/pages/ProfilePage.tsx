import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User as UserIcon, Store, LogOut, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getRoleLabel } from '../utils/format';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const ProfilePage: React.FC = () => {
  const {
    db,
    currentUser,
    updateProfile,
    submitResellerApplication,
    logout,
  } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [whatsapp, setWhatsapp] = useState(currentUser?.whatsapp ?? '');
  const [address, setAddress] = useState(
    currentUser?.address ?? {
      recipientName: currentUser?.name ?? '',
      whatsapp: currentUser?.whatsapp ?? '',
      street: '',
      province: '',
      city: '',
      district: '',
      postalCode: '',
    }
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Reseller Application form
  const [storeName, setStoreName] = useState('');
  const [city, setCity] = useState(currentUser?.address.city ?? '');
  const [salesChannel, setSalesChannel] = useState('');
  const [experienceNote, setExperienceNote] = useState('');
  const [resellerErr, setResellerErr] = useState('');
  const [submittingReseller, setSubmittingReseller] = useState(false);

  if (!currentUser) return null;

  const myApplication = db.resellerApplications.find((a) => a.userId === currentUser.id);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({ name, whatsapp, address });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleApplyReseller = async (e: React.FormEvent) => {
    e.preventDefault();
    setResellerErr('');
    if (!storeName.trim() || !city.trim() || !salesChannel.trim()) {
      setResellerErr('Lengkapi nama toko, kota, dan kanal penjualan Anda.');
      return;
    }
    setSubmittingReseller(true);
    try {
      const res = await submitResellerApplication({ storeName, city, salesChannel, experienceNote });
      if (!res.ok) {
        setResellerErr(res.error || 'Gagal mengirim permohonan.');
      }
    } finally {
      setSubmittingReseller(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5">
        <div className="flex items-center gap-4">
          {currentUser.photoURL ? (
            <img
              src={currentUser.photoURL}
              alt={currentUser.name}
              className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[#EFE3D8]"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#E87932] text-white font-editorial text-xl font-bold flex items-center justify-center shrink-0">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs text-[#7C6A60]">{getRoleLabel(currentUser.role)}</p>
            <h1 className="font-editorial text-2xl font-semibold text-[#352A25] truncate">
              {currentUser.name}
            </h1>
            <p className="text-xs text-[#7C6A60] truncate">
              {currentUser.email}
              {currentUser.whatsapp ? ` · ${currentUser.whatsapp}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="min-h-[40px] px-4 rounded-xl border border-[#E7D6C8] bg-[#FFFCF9] text-xs font-semibold text-[#C53D3D] inline-flex items-center gap-1.5 hover:bg-[#FDECEC] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Profile & Address Editor */}
        <form
          onSubmit={handleSaveProfile}
          className="md:col-span-7 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-[#E87932]" />
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Edit Profil &amp; Alamat Utama
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nomor WhatsApp</label>
              <input
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Alamat Jalan</label>
            <input
              type="text"
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Provinsi</label>
              <input
                type="text"
                value={address.province}
                onChange={(e) => setAddress({ ...address, province: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Kota/Kabupaten</label>
              <input
                type="text"
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Kecamatan</label>
              <input
                type="text"
                value={address.district}
                onChange={(e) => setAddress({ ...address, district: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Kode Pos</label>
              <input
                type="text"
                value={address.postalCode}
                onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] disabled:opacity-60"
          >
            {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
          </button>
        </form>

        {/* Right Column: Google Account Info + Reseller Application */}
        <div className="md:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2F7D57]" />
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Keamanan Akun Google
              </h2>
            </div>
            <p className="text-xs text-[#5A4941] leading-relaxed">
              Akun Anda diamankan melalui <strong>Firebase Authentication (Google Sign-In)</strong>. Tidak ada kata sandi yang disimpan di database toko.
            </p>
            <p className="text-[11px] text-[#7C6A60] font-mono">
              Email terverifikasi: {currentUser.email}
            </p>
          </div>

          {/* Reseller Application Card for Customers */}
          {currentUser.role === 'customer' && (
            <div className="rounded-3xl bg-[#F8E5D9]/65 border border-[#EDD7C7] p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#E87932]" />
                <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                  Ajukan Akun Reseller
                </h2>
              </div>
              {myApplication && myApplication.status === 'pending' ? (
                <div className="p-3.5 rounded-2xl bg-[#FFFCF9] text-xs space-y-1">
                  <p className="font-semibold text-[#E87932]">Permohonan Sedang Ditinjau Admin</p>
                  <p className="text-[#5A4941]">
                    Toko: <strong>{myApplication.storeName}</strong> ({myApplication.city}). Anda akan mendapat notifikasi setelah disetujui.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleApplyReseller} className="space-y-3">
                  <p className="text-xs text-[#5A4941] leading-relaxed">
                    Dapatkan harga grosir khusus reseller secara otomatis di seluruh katalog setelah disetujui Admin.
                  </p>
                  {myApplication?.status === 'rejected' && (
                    <p className="text-xs text-[#C53D3D] bg-[#FDECEC] p-2.5 rounded-xl">
                      Pengajuan sebelumnya ditolak: {myApplication.rejectReason || 'Silakan lengkapi data Anda.'}
                    </p>
                  )}
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Nama Toko / Usaha Anda *"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                    required
                  />
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Kota Domisili *"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                    required
                  />
                  <input
                    type="text"
                    value={salesChannel}
                    onChange={(e) => setSalesChannel(e.target.value)}
                    placeholder="Kanal Jual (IG, Shopee, Butik Offline) *"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                    required
                  />
                  <textarea
                    rows={2}
                    value={experienceNote}
                    onChange={(e) => setExperienceNote(e.target.value)}
                    placeholder="Ceritakan pengalaman penjualan Anda..."
                    className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                  />
                  {resellerErr && <p className="text-xs text-[#C53D3D]">{resellerErr}</p>}
                  <button
                    type="submit"
                    disabled={submittingReseller}
                    className="w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-xs font-semibold hover:bg-[#CC6322] disabled:opacity-60"
                  >
                    {submittingReseller ? 'Mengirim...' : 'Kirim Permohonan Reseller'}
                  </button>
                </form>
              )}
            </div>
          )}

          {currentUser.role === 'reseller' && (
            <div className="rounded-3xl bg-[#E9F6EF] border border-[#CBEAD9] p-5 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#2F7D57] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-semibold text-[#2F7D57]">Reseller Resmi Aktif</p>
                <p className="text-[#352A25] mt-1">
                  Toko: <strong>{currentUser.resellerStoreName || currentUser.name}</strong>. Seluruh transaksi otomatis menggunakan harga reseller.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
