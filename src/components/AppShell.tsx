import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ShoppingBag,
  Home,
  LayoutGrid,
  Heart,
  Package,
  User as UserIcon,
  MessageCircle,
  BarChart3,
  Wallet,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Store,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getRoleLabel } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

interface NavLinkItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    db,
    currentUser,
    cartCount,
    unreadNotificationCount,
    logout,
  } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const role = currentUser?.role ?? 'customer';
  const isStaff = role === 'admin' || role === 'owner' || role === 'developer';

  const unreadChats = db.conversations.reduce((sum, c) => {
    if (isStaff) return sum + c.unreadForAdmin;
    if (c.participantId === currentUser?.id) return sum + c.unreadForParticipant;
    return sum;
  }, 0);

  const pendingResellers = db.resellerApplications.filter((a) => a.status === 'pending').length;

  // Primary navigation links (Top Bar on Tablet/Desktop: strictly 5 clean links)
  const topNavLinks: NavLinkItem[] = (() => {
    if (role === 'developer') {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
        { to: '/users', label: 'Pengguna', icon: ShieldCheck },
        { to: '/finance', label: 'Keuangan', icon: Wallet },
        { to: '/cms', label: 'CMS', icon: Settings },
        { to: '/store', label: 'Toko', icon: Store },
      ];
    }
    if (role === 'owner') {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
        { to: '/finance', label: 'Keuangan', icon: Wallet },
        { to: '/orders', label: 'Pesanan', icon: Package },
        { to: '/reports', label: 'Laporan', icon: BarChart3 },
        { to: '/store', label: 'Toko', icon: Store },
      ];
    }
    if (role === 'admin') {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
        { to: '/products', label: 'Produk', icon: LayoutGrid },
        { to: '/orders', label: 'Pesanan', icon: Package },
        { to: '/chat', label: 'Chat', icon: MessageCircle, badge: unreadChats },
        { to: '/reports', label: 'Laporan', icon: BarChart3 },
      ];
    }
    if (role === 'reseller') {
      return [
        { to: '/', label: 'Beranda', icon: Home },
        { to: '/catalog', label: 'Katalog', icon: LayoutGrid },
        { to: '/reseller-hub', label: 'Reseller', icon: BarChart3 },
        { to: '/orders', label: 'Pesanan', icon: Package },
        { to: '/chat', label: 'Chat', icon: MessageCircle, badge: unreadChats },
      ];
    }
    return [
      { to: '/', label: 'Beranda', icon: Home },
      { to: '/catalog', label: 'Kategori', icon: LayoutGrid },
      { to: '/wishlist', label: 'Favorit', icon: Heart },
      { to: '/orders', label: 'Pesanan', icon: Package },
      { to: '/profile', label: 'Profil', icon: UserIcon },
    ];
  })();

  // Mobile Bottom Navigation (5 ergonomic thumb-zone tabs)
  const bottomTabs: NavLinkItem[] = (() => {
    if (isStaff) {
      return [
        { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
        { to: '/orders', label: 'Pesanan', icon: Package },
        role === 'admin'
          ? { to: '/products', label: 'Produk', icon: LayoutGrid }
          : { to: '/finance', label: 'Keuangan', icon: Wallet },
        { to: '/chat', label: 'Chat', icon: MessageCircle, badge: unreadChats },
      ];
    }
    return [
      { to: '/', label: 'Home', icon: Home },
      { to: '/catalog', label: 'Categories', icon: LayoutGrid },
      { to: '/wishlist', label: 'Wishlist', icon: Heart },
      { to: '/orders', label: 'Orders', icon: Package },
      { to: '/profile', label: 'Profile', icon: UserIcon },
    ];
  })();

  // Extended Drawer Menu for all staff/shopper modules
  const drawerLinks: NavLinkItem[] = (() => {
    const items: NavLinkItem[] = [];
    if (isStaff) {
      items.push({ to: '/dashboard', label: `Dashboard ${getRoleLabel(role)}`, icon: BarChart3 });
      items.push({ to: '/products', label: 'Manajemen Produk & Kategori', icon: LayoutGrid });
      items.push({ to: '/orders', label: 'Manajemen Order', icon: Package });
      items.push({ to: '/shipments', label: 'Pengiriman & Resi', icon: Truck });
      items.push({ to: '/resellers', label: 'Persetujuan Reseller', icon: Users, badge: pendingResellers });
      items.push({ to: '/chat', label: 'Chat Pelanggan', icon: MessageCircle, badge: unreadChats });
      items.push({ to: '/reports', label: 'Laporan Penjualan', icon: BarChart3 });
      if (role === 'owner' || role === 'developer') {
        items.push({ to: '/finance', label: 'Keuangan & Pengeluaran', icon: Wallet });
        items.push({ to: '/cms', label: 'Pengaturan CMS & Banner', icon: Settings });
      }
      if (role === 'developer') {
        items.push({ to: '/users', label: 'Pengguna, Role & Sistem', icon: ShieldCheck });
      }
      items.push({ to: '/store', label: 'Pratinjau Etalase Toko', icon: Store });
      items.push({ to: '/profile', label: 'Profil Saya', icon: UserIcon });
    } else {
      items.push({ to: '/', label: 'Beranda Toko', icon: Home });
      items.push({ to: '/catalog', label: 'Katalog & Kategori', icon: LayoutGrid });
      if (role === 'reseller') {
        items.push({ to: '/reseller-hub', label: 'Dashboard Reseller', icon: BarChart3 });
      }
      items.push({ to: '/wishlist', label: 'Produk Favorit', icon: Heart });
      items.push({ to: '/cart', label: 'Keranjang Belanja', icon: ShoppingBag, badge: cartCount });
      items.push({ to: '/orders', label: 'Pesanan & Lacak Resi', icon: Package });
      items.push({ to: '/chat', label: 'Chat Admin', icon: MessageCircle, badge: unreadChats });
      items.push({ to: '/profile', label: 'Profil & Reseller', icon: UserIcon });
    }
    return items;
  })();

  const isActivePath = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  return (
    <div className="min-h-screen bg-[#F6EDE4] md:py-4 md:px-4 lg:px-6">
      {/* Tablet-centered luxury app shell on desktop, edge-to-edge on mobile */}
      <div className="mx-auto max-w-[1040px] min-h-screen md:min-h-[calc(100vh-2rem)] bg-[#FFFCF9] md:rounded-[28px] md:border md:border-[#EFE3D8] md:shadow-[0_20px_60px_-24px_rgba(53,42,37,0.12)] flex flex-col overflow-x-clip">
        {/* Clean 3-Zone Sticky Top Bar (compact <= 56px on mobile) */}
        <header className="sticky top-0 z-30 bg-[#FFFCF9]/92 backdrop-blur-md border-b border-[#EFE3D8] px-4 md:px-7 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8 pt-safe">
          {/* Zone 1: Logo Only */}
          <Link
            to={isStaff ? '/dashboard' : '/'}
            className="flex items-center shrink-0 group"
            aria-label={db.settings.storeName}
            title={db.settings.storeName}
          >
            {db.settings.logoUrl ? (
              <img
                src={db.settings.logoUrl}
                alt={db.settings.storeName}
                className="h-9 md:h-10 max-w-[160px] w-auto object-contain"
              />
            ) : (
              <span className="w-9 h-9 rounded-xl bg-[#E87932] text-[#FFFCF9] font-editorial font-bold text-lg flex items-center justify-center shadow-xs">
                {(db.settings.storeName || 'L').slice(0, 1).toUpperCase()}
              </span>
            )}
          </Link>

          {/* Zone 2: Clean Single-Line Nav Links (Tablet & Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#7C6A60]">
            {topNavLinks.map((item) => {
              const active = isActivePath(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-[#352A25] font-semibold' : 'hover:text-[#352A25]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className="ml-1.5 text-[11px] font-mono tabular-nums text-[#E87932] font-semibold">
                      ({item.badge})
                    </span>
                  ) : null}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#E87932] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Contextual Primary Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/notifications"
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#352A25] hover:bg-[#FFF8F2] transition"
              aria-label="Notifikasi"
            >
              <Bell className="w-[19px] h-[19px]" />
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E87932] text-[10px] font-mono font-semibold text-white flex items-center justify-center tabular-nums">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </Link>

            {!isStaff && (
              <Link
                to="/cart"
                className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#352A25] hover:bg-[#FFF8F2] transition"
                aria-label="Keranjang Belanja"
              >
                <ShoppingBag className="w-[19px] h-[19px]" />
                {cartCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#352A25] text-[10px] font-mono font-semibold text-white flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#352A25] hover:bg-[#FFF8F2] transition"
              aria-label="Buka Menu Navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 md:px-7 py-5 md:py-7 pb-24 md:pb-10">
          {children}
        </main>

        {/* Mobile Fixed Bottom Navigation (Thumb-zone <= 60px) */}
        <nav
          aria-label="Navigasi Bawah"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFCF9]/95 backdrop-blur-md border-t border-[#EFE3D8] pb-safe"
        >
          <div className="grid grid-cols-5 h-[58px] items-center max-w-[1040px] mx-auto">
            {bottomTabs.map((tab) => {
              const Icon = tab.icon;
              const active = isActivePath(tab.to);
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                    active ? 'text-[#E87932]' : 'text-[#7C6A60]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium mt-1 truncate max-w-[68px]">
                    {tab.label}
                  </span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute top-1 right-3.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#E87932] text-[9px] font-mono font-bold text-white flex items-center justify-center">
                      {tab.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            {isStaff && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex flex-col items-center justify-center min-h-[44px] text-[#7C6A60] hover:text-[#352A25]"
              >
                <Menu className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-1">Menu</span>
              </button>
            )}
          </div>
        </nav>
      </div>

      {/* Navigation & Role Switcher Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#352A25]/40 backdrop-blur-xs">
          <div
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="w-full max-w-[340px] bg-[#FFFCF9] h-full flex flex-col border-l border-[#EFE3D8] shadow-2xl overflow-y-auto">
            <div className="p-5 border-b border-[#EFE3D8] flex items-center justify-between gap-3 bg-[#FFF8F2]">
              <div className="flex items-center gap-3 min-w-0">
                {currentUser?.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.name}
                    className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#EFE3D8]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-[#E87932] text-white font-editorial font-bold text-sm flex items-center justify-center shrink-0">
                    {(currentUser?.name || 'LM').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs text-[#7C6A60]">{getRoleLabel(role)}</p>
                  <p className="text-base font-semibold text-[#352A25] truncate">
                    {currentUser?.name ?? 'Tamu'}
                  </p>
                  <p className="text-xs text-[#7C6A60] truncate">{currentUser?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#7C6A60] hover:bg-[#F8E5D9]"
                aria-label="Tutup Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 space-y-1">
              <p className="px-3 pb-1 text-xs font-medium text-[#7C6A60]">Menu Akses</p>
              {drawerLinks.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition min-h-[44px] ${
                      active
                        ? 'bg-[#F8E5D9] text-[#352A25] font-semibold'
                        : 'text-[#5A4941] hover:bg-[#FFF8F2]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#E87932]' : 'text-[#7C6A60]'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span className="font-mono text-xs font-semibold text-[#E87932] tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}

            </div>

            <div className="p-4 border-t border-[#EFE3D8] space-y-2.5 bg-[#FFF8F2]">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  setDrawerOpen(false);
                  navigate('/login');
                }}
                className="w-full flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#E7D6C8] bg-[#FFFCF9] text-sm font-medium text-[#C53D3D] hover:bg-[#FDECEC] transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
