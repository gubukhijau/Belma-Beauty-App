import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Heart, Plus, ArrowUpDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, getEffectivePrice } from '../utils/format';

export const CatalogPage: React.FC = () => {
  const { db, currentUser, wishlistIds, toggleWishlist, addToCart } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedCat, setSelectedCat] = useState(searchParams.get('cat') ?? 'all');
  const [maxPrice, setMaxPrice] = useState<number>(1000000);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price-asc' | 'price-desc'>('popular');

  const activeCategories = db.categories.filter((c) => c.active);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.products
      .filter((p) => p.status === 'active')
      .filter((p) => (selectedCat === 'all' ? true : p.categoryId === selectedCat))
      .filter((p) => {
        const eff = getEffectivePrice(p, currentUser?.role).price;
        return eff <= maxPrice;
      })
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.keyIngredients.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const pa = getEffectivePrice(a, currentUser?.role).price;
        const pb = getEffectivePrice(b, currentUser?.role).price;
        if (sortBy === 'price-asc') return pa - pb;
        if (sortBy === 'price-desc') return pb - pa;
        if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
        return b.soldCount - a.soldCount;
      });
  }, [db.products, selectedCat, maxPrice, query, sortBy, currentUser?.role]);

  const handleCatSelect = (catId: string) => {
    setSelectedCat(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('cat');
    else next.set('cat', catId);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          Katalog &amp; Kategori
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Temukan rangkaian perawatan kulit yang sesuai dengan kebutuhan kulit Anda.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#7C6A60] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari produk atau kandungan aktif..."
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm text-[#352A25] focus:outline-none focus:border-[#E87932]"
            />
          </div>

          <div className="sm:col-span-3 flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-[#7C6A60] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm text-[#352A25] focus:outline-none focus:border-[#E87932]"
            >
              <option value="popular">Terlaris</option>
              <option value="newest">Terbaru</option>
              <option value="price-asc">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
            </select>
          </div>

          <div className="sm:col-span-3 flex flex-col justify-center">
            <div className="flex items-center justify-between text-xs text-[#7C6A60] mb-1">
              <span>Batas Harga</span>
              <span className="font-mono font-medium text-[#352A25] tabular-nums">
                {formatIDR(maxPrice)}
              </span>
            </div>
            <input
              type="range"
              min={150000}
              max={1000000}
              step={25000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="accent-[#E87932] w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleCatSelect('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition min-h-[38px] ${
              selectedCat === 'all'
                ? 'bg-[#352A25] text-[#FFFCF9]'
                : 'bg-[#FFFCF9] text-[#5A4941] border border-[#EFE3D8] hover:bg-[#F8E5D9]'
            }`}
          >
            Semua Kategori
          </button>
          {activeCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleCatSelect(c.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition min-h-[38px] ${
                selectedCat === c.id
                  ? 'bg-[#352A25] text-[#FFFCF9]'
                  : 'bg-[#FFFCF9] text-[#5A4941] border border-[#EFE3D8] hover:bg-[#F8E5D9]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <p className="text-xs text-[#7C6A60] tabular-nums">
        Menampilkan {filtered.length} produk aktif
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-12 text-center">
          <p className="font-editorial text-lg font-semibold text-[#352A25]">
            Tidak ada produk yang cocok dengan filter Anda
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              handleCatSelect('all');
              setMaxPrice(1000000);
            }}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-medium"
          >
            Atur Ulang Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
          {filtered.map((product) => {
            const pricing = getEffectivePrice(product, currentUser?.role);
            const isFav = wishlistIds.includes(product.id);
            const cat = db.categories.find((c) => c.id === product.categoryId);

            return (
              <article
                key={product.id}
                className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden flex flex-col hover:-translate-y-0.5 transition-transform"
              >
                <div className="relative aspect-[4/3] bg-[#F8E5D9]/40">
                  <Link to={`/product/${product.id}`} className="block w-full h-full">
                    <SafeImage
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-[#FFFCF9]/90 flex items-center justify-center"
                    aria-label="Favorit"
                  >
                    <Heart
                      className={`w-4 h-4 ${isFav ? 'fill-[#E87932] text-[#E87932]' : 'text-[#5A4941]'}`}
                    />
                  </button>
                </div>

                <div className="p-3.5 md:p-4 flex-1 flex flex-col">
                  <p className="text-[11px] text-[#7C6A60] truncate">
                    {cat?.name ?? 'Beauty'} · Stok {product.stock} · {product.soldCount} terjual
                  </p>
                  <Link
                    to={`/product/${product.id}`}
                    className="mt-1 text-sm md:text-[15px] font-semibold text-[#352A25] line-clamp-2 hover:text-[#E87932]"
                  >
                    {product.name}
                  </Link>

                  <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                    <div>
                      {pricing.originalPrice && (
                        <p className="text-[11px] text-[#9A887E] line-through font-mono tabular-nums">
                          {formatIDR(pricing.originalPrice)}
                        </p>
                      )}
                      <p className="text-sm md:text-[15px] font-semibold text-[#352A25] font-mono tabular-nums">
                        {formatIDR(pricing.price)}
                      </p>
                      {pricing.tier === 'reseller' && (
                        <p className="text-[10px] font-medium text-[#2F7D57]">
                          Hemat {formatIDR(product.normalPrice - product.resellerPrice)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => addToCart(product.id, 1)}
                      className="w-10 h-10 rounded-xl bg-[#E87932] text-white flex items-center justify-center hover:bg-[#CC6322] disabled:bg-[#D8C9BC]"
                      aria-label="Tambah ke keranjang"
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
    </div>
  );
};
