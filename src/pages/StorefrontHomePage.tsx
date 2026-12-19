import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Heart,
  Plus,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Droplets,
  Sun,
  Flower2,
  Gift,
  MessageCircle,
  Tag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, getEffectivePrice } from '../utils/format';
import { Category } from '../types/commerce';
import { PWAInstallButton } from '../components/PWAInstallButton';

const CATEGORY_ICON_MAP: Record<Category['icon'], React.FC<{ className?: string }>> = {
  Sparkles,
  Droplets,
  Sun,
  Heart,
  Flower2,
  Gift,
};

export const StorefrontHomePage: React.FC = () => {
  const {
    db,
    currentUser,
    wishlistIds,
    toggleWishlist,
    addToCart,
    seedStarterCatalog,
  } = useStore();
  const navigate = useNavigate();
  const [seeding, setSeeding] = useState(false);
  const isStaff =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'owner' ||
    currentUser?.role === 'developer';

  const [heroIdx, setHeroIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const heroBanners = useMemo(
    () => db.banners.filter((b) => b.active && b.type === 'hero').sort((a, b) => a.sortOrder - b.sortOrder),
    [db.banners]
  );
  const specialBanner = useMemo(
    () => db.banners.find((b) => b.active && b.type === 'special'),
    [db.banners]
  );
  const activeCategories = useMemo(
    () => db.categories.filter((c) => c.active),
    [db.categories]
  );

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.products
      .filter((p) => p.status === 'active')
      .filter((p) => (selectedCategory === 'all' ? true : p.categoryId === selectedCategory))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
      .sort((a, b) => b.soldCount - a.soldCount);
  }, [db.products, selectedCategory, searchQuery]);

  const activeHero = heroBanners[heroIdx % Math.max(1, heroBanners.length)];
  const isReseller = currentUser?.role === 'reseller';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Editorial Greeting & Discover Beauty Heading */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#7C6A60]">
            Halo, {currentUser?.name.split(' ')[0] ?? 'Sahabat Lumina'}
            {isReseller && currentUser?.resellerStoreName
              ? ` · Reseller Resmi (${currentUser.resellerStoreName})`
              : ''}
          </p>
          <h1 className="font-editorial text-3xl md:text-4xl font-semibold text-[#352A25] tracking-tight mt-0.5">
            {db.settings.heroHeading}
          </h1>
        </div>
        {isReseller && (
          <Link
            to="/reseller-hub"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#E87932] hover:text-[#CC6322] transition self-start sm:self-auto"
          >
            <Tag className="w-4 h-4" />
            <span>Harga Reseller Aktif Otomatis · Buka Dashboard</span>
          </Link>
        )}
      </section>

      {/* 2. Hero Promotional Banner Slider */}
      {activeHero && (
        <section className="relative rounded-[24px] overflow-hidden bg-[#FFF8F2] border border-[#EFE3D8]">
          <div className="relative aspect-[16/10] sm:aspect-[16/8] w-full">
            <SafeImage
              src={activeHero.image}
              alt={activeHero.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#352A25]/82 via-[#352A25]/45 to-transparent flex items-center">
              <div className="p-6 sm:p-9 max-w-md text-[#FFFCF9]">
                {activeHero.discountLabel && (
                  <p className="text-xs font-medium tracking-wide text-[#F8E5D9]">
                    {activeHero.discountLabel}
                  </p>
                )}
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1.5 leading-snug">
                  {activeHero.title}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#FFF8F2]/85 leading-relaxed line-clamp-3">
                  {activeHero.subtitle}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        activeHero.targetCategoryId
                          ? `/catalog?cat=${activeHero.targetCategoryId}`
                          : '/catalog'
                      )
                    }
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] active:scale-[0.98] transition whitespace-nowrap"
                  >
                    {activeHero.ctaLabel || 'Shop Now'}
                  </button>
                </div>
              </div>
            </div>

            {heroBanners.length > 1 && (
              <>
                <div className="absolute bottom-4 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIdx((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)
                    }
                    className="w-9 h-9 rounded-full bg-[#FFFCF9]/90 text-[#352A25] flex items-center justify-center hover:bg-white transition"
                    aria-label="Banner sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((prev) => (prev + 1) % heroBanners.length)}
                    className="w-9 h-9 rounded-full bg-[#FFFCF9]/90 text-[#352A25] flex items-center justify-center hover:bg-white transition"
                    aria-label="Banner berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute bottom-4 left-6 flex items-center gap-1.5">
                  {heroBanners.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setHeroIdx(i)}
                      aria-label={`Slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        i === heroIdx % heroBanners.length ? 'w-6 bg-[#E87932]' : 'w-2 bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 3. Search Bar & Filter Trigger */}
      <section>
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C6A60] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari serum, moisturizer, cleanser, atau SKU..."
              className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] text-sm text-[#352A25] placeholder:text-[#9A887E] focus:outline-none focus:border-[#E87932] transition"
            />
          </div>
          <button
            type="button"
            onClick={() => navigate(`/catalog${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`)}
            className="min-h-[48px] min-w-[48px] px-4 rounded-2xl bg-[#352A25] text-[#FFFCF9] flex items-center justify-center gap-2 text-sm font-medium hover:bg-[#4B3C35] transition shrink-0"
            aria-label="Filter Katalog"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filter</span>
          </button>
        </form>
      </section>

      {/* 4. Horizontal Category Navigation */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-editorial text-xl font-semibold text-[#352A25]">Kategori Produk</h2>
          <Link
            to="/catalog"
            className="text-xs font-medium text-[#E87932] hover:text-[#CC6322] transition"
          >
            Lihat Semua
          </Link>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition whitespace-nowrap shrink-0 min-h-[44px] border ${
              selectedCategory === 'all'
                ? 'bg-[#352A25] text-[#FFFCF9] border-[#352A25]'
                : 'bg-[#FFF8F2] text-[#352A25] border-[#EFE3D8] hover:bg-[#F8E5D9]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Semua</span>
          </button>
          {activeCategories.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.icon] ?? Sparkles;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium transition whitespace-nowrap shrink-0 min-h-[44px] border ${
                  active
                    ? 'bg-[#352A25] text-[#FFFCF9] border-[#352A25]'
                    : 'bg-[#FFF8F2] text-[#352A25] border-[#EFE3D8] hover:bg-[#F8E5D9]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#F8E5D9]' : 'text-[#E87932]'}`} />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Best Sellers Product Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-editorial text-xl md:text-2xl font-semibold text-[#352A25]">
              Best Sellers
            </h2>
            <p className="text-xs text-[#7C6A60] mt-0.5">
              {isReseller
                ? 'Menampilkan harga khusus Reseller resmi untuk akun Anda'
                : 'Produk pilihan terlaris yang paling dicintai pelanggan'}
            </p>
          </div>
          <Link
            to="/catalog"
            className="text-xs font-medium text-[#E87932] hover:text-[#CC6322] whitespace-nowrap"
          >
            Jelajahi Katalog
          </Link>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-10 text-center space-y-3">
            <p className="font-editorial text-lg font-semibold text-[#352A25]">
              {db.products.length === 0 ? 'Katalog Toko Belum Diisi' : 'Produk tidak ditemukan'}
            </p>
            <p className="text-sm text-[#7C6A60]">
              {db.products.length === 0
                ? isStaff
                  ? 'Muat katalog awal (kategori, produk, banner) ke Cloud Firestore dalam sekali klik.'
                  : 'Produk sedang disiapkan oleh tim toko. Silakan kembali beberapa saat lagi.'
                : 'Coba kata kunci lain atau tampilkan semua kategori.'}
            </p>
            {db.products.length === 0 && isStaff ? (
              <button
                type="button"
                disabled={seeding}
                onClick={async () => {
                  setSeeding(true);
                  try {
                    await seedStarterCatalog();
                  } finally {
                    setSeeding(false);
                  }
                }}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] disabled:opacity-60"
              >
                {seeding ? 'Memuat Katalog...' : 'Muat Katalog Awal ke Firestore'}
              </button>
            ) : db.products.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#352A25] text-white text-sm font-medium"
              >
                Reset Pencarian
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {visibleProducts.map((product) => {
              const pricing = getEffectivePrice(product, currentUser?.role);
              const isFav = wishlistIds.includes(product.id);
              const catName = db.categories.find((c) => c.id === product.categoryId)?.name ?? 'Beauty';

              return (
                <article
                  key={product.id}
                  className="group rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative aspect-[4/3] bg-[#F8E5D9]/40 overflow-hidden">
                    <Link to={`/product/${product.id}`} className="block w-full h-full">
                      <SafeImage
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#FFFCF9]/90 backdrop-blur-xs flex items-center justify-center text-[#352A25] hover:bg-white transition shadow-xs"
                    >
                      <Heart
                        className={`w-4 h-4 ${isFav ? 'fill-[#E87932] text-[#E87932]' : 'text-[#5A4941]'}`}
                      />
                    </button>
                  </div>

                  <div className="p-3.5 md:p-4 flex-1 flex flex-col">
                    <p className="text-[11px] text-[#7C6A60] truncate">
                      {catName} · {product.volume} · ★ {product.rating.toFixed(1)}
                    </p>
                    <Link
                      to={`/product/${product.id}`}
                      className="mt-1 text-sm md:text-[15px] font-semibold text-[#352A25] leading-snug line-clamp-2 hover:text-[#E87932] transition"
                    >
                      {product.name}
                    </Link>

                    <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        {pricing.originalPrice && (
                          <p className="text-[11px] text-[#9A887E] line-through font-mono tabular-nums">
                            {formatIDR(pricing.originalPrice)}
                          </p>
                        )}
                        <p className="text-sm md:text-[15px] font-semibold text-[#352A25] font-mono tabular-nums">
                          {formatIDR(pricing.price)}
                        </p>
                        {pricing.tier === 'reseller' && (
                          <p className="text-[10px] font-medium text-[#2F7D57]">Harga Reseller</p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => addToCart(product.id, 1)}
                        aria-label={`Tambah ${product.name} ke keranjang`}
                        className="w-10 h-10 rounded-xl bg-[#E87932] text-white flex items-center justify-center hover:bg-[#CC6322] active:scale-95 transition shrink-0 disabled:bg-[#D8C9BC]"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Special Offer Promo Section */}
      {specialBanner && (
        <section className="rounded-[24px] overflow-hidden bg-[#F8E5D9] border border-[#EDD7C7] grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-6 p-6 md:p-8 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#E87932]">
              Special Offer · {specialBanner.discountLabel || 'Penawaran Terbatas'}
            </p>
            <h2 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-1.5 leading-snug">
              {specialBanner.title}
            </h2>
            <p className="text-sm text-[#5A4941] mt-2 leading-relaxed">
              {specialBanner.subtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    specialBanner.targetCategoryId
                      ? `/catalog?cat=${specialBanner.targetCategoryId}`
                      : '/catalog'
                  )
                }
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#352A25] text-[#FFFCF9] text-sm font-semibold hover:bg-[#4B3C35] transition"
              >
                {specialBanner.ctaLabel || 'Lihat Produk'}
              </button>
              <Link
                to="/chat"
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D8C1B0] bg-[#FFFCF9] text-[#352A25] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#FFF8F2] transition"
              >
                <MessageCircle className="w-4 h-4 text-[#E87932]" />
                <span>Konsultasi Admin</span>
              </Link>
            </div>
          </div>
          <div className="md:col-span-6 min-h-[200px]">
            <SafeImage
              src={specialBanner.image}
              alt={specialBanner.title}
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Quiet Editorial Store Footer */}
      <footer className="pt-6 border-t border-[#EFE3D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#7C6A60]">
        <div>
          <p className="font-semibold text-[#352A25]">{db.settings.storeName}</p>
          <p className="mt-0.5">{db.settings.address} · WhatsApp {db.settings.whatsapp}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton compact />
          <Link to="/profile" className="hover:text-[#352A25] underline underline-offset-4">
            Daftar Reseller
          </Link>
        </div>
      </footer>
    </div>
  );
};
