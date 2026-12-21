import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Minus, Plus, ShoppingBag, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, getEffectivePrice } from '../utils/format';

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

function buildWhatsappFallback(phone: string, productName: string, qty: number, total: number): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const message = `Halo, saya ingin pesan *${productName}* (${qty}x) total ${formatIDR(total)}. Mohon info ketersediaan stok ya.`;
  return normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(message)}` : '';
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.55c.18 0 .42-.07.65.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.09.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.75 1.24 1.61 2 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
  </svg>
);

const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.94a6.33 6.33 0 0 0-.96-.08A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.18 8.18 0 0 0 4.76 1.52V6.94a4.84 4.84 0 0 1-1-.25z" />
  </svg>
);

const ShopeeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.5 7.5h-3.09a4.5 4.5 0 0 0-8.82 0H4.5a1 1 0 0 0-1 .93l-.85 11.5A2 2 0 0 0 4.65 22h14.7a2 2 0 0 0 2-2.07l-.85-11.5a1 1 0 0 0-1-.93zM12 4.5a2.99 2.99 0 0 1 2.9 3H9.1a2.99 2.99 0 0 1 2.9-3zm.14 13.78c-1.85 0-3.16-.75-3.68-1.92l1.25-.66c.42.82 1.25 1.32 2.45 1.32 1.13 0 1.88-.47 1.88-1.22 0-.65-.49-1.01-1.69-1.26l-.96-.2c-1.74-.35-2.63-1.11-2.63-2.37 0-1.45 1.29-2.46 3.16-2.46 1.62 0 2.79.66 3.31 1.67l-1.23.65c-.38-.66-1.09-1.07-2.08-1.07-1.02 0-1.67.44-1.67 1.11 0 .6.44.93 1.54 1.16l.97.2c1.89.38 2.78 1.15 2.78 2.47 0 1.56-1.36 2.59-3.4 2.59z" />
  </svg>
);

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, currentUser, wishlistIds, toggleWishlist, addToCart } = useStore();

  const product = db.products.find((p) => p.id === id);
  const [selectedImg, setSelectedImg] = useState(0);
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-10 text-center">
        <p className="font-editorial text-xl font-semibold text-[#352A25]">Produk tidak ditemukan</p>
        <Link
          to="/catalog"
          className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#352A25] text-white text-sm font-medium"
        >
          Kembali ke Katalog
        </Link>
      </div>
    );
  }

  const pricing = getEffectivePrice(product, currentUser?.role);
  const isFav = wishlistIds.includes(product.id);
  const cat = db.categories.find((c) => c.id === product.categoryId);
  const isReseller = currentUser?.role === 'reseller';
  const images = product.images.length > 0 ? product.images : [''];

  const handleBuyNow = () => {
    addToCart(product.id, qty);
    navigate('/cart');
  };

  const whatsappHref =
    getSafeExternalUrl(product.whatsappUrl) ||
    buildWhatsappFallback(db.settings.whatsapp, product.name, qty, pricing.price * qty);
  const tiktokHref = getSafeExternalUrl(product.tiktokShopUrl);
  const shopeeHref = getSafeExternalUrl(product.shopeeUrl);

  return (
    <div className="space-y-7">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#7C6A60] hover:text-[#352A25] transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali</span>
      </button>

      {/* Contiguous Gallery + Purchase Module */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
        {/* Product Gallery */}
        <div className="md:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-[#FFF8F2] border border-[#EFE3D8]">
            <SafeImage
              src={images[selectedImg] ?? images[0]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex items-center gap-2.5">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImg(i)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition ${
                    i === selectedImg ? 'border-[#E87932]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Details */}
        <div className="md:col-span-6 space-y-5">
          <div>
            <p className="text-xs text-[#7C6A60]">
              {cat?.name ?? 'Beauty'} · SKU {product.sku} · {product.volume} · ★ {product.rating.toFixed(1)} ({product.soldCount} terjual)
            </p>
            <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-1.5 leading-snug">
              {product.name}
            </h1>
          </div>

          <div className="p-4 rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8]">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold text-[#352A25] tabular-nums">
                {formatIDR(pricing.price)}
              </span>
              {pricing.originalPrice && (
                <span className="font-mono text-sm text-[#9A887E] line-through tabular-nums">
                  {formatIDR(pricing.originalPrice)}
                </span>
              )}
            </div>
            {isReseller ? (
              <p className="mt-1.5 text-xs font-medium text-[#2F7D57]">
                Harga Khusus Reseller Aktif · Estimasi margin jual {formatIDR(product.normalPrice - product.resellerPrice)} / unit
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-[#7C6A60]">
                Tersedia stok: <strong className="text-[#352A25] tabular-nums">{product.stock} unit</strong> · Harga dikunci saat checkout
              </p>
            )}
          </div>

          <div className="space-y-2 text-sm text-[#5A4941] leading-relaxed">
            <p>{product.description}</p>
            <p className="text-xs text-[#7C6A60]">
              <strong className="text-[#352A25]">Kandungan Utama:</strong> {product.keyIngredients}
            </p>
          </div>

          {/* Quantity & Actions */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#352A25]">Jumlah</span>
              <div className="inline-flex items-center rounded-xl border border-[#E7D6C8] bg-[#FFF8F2]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#352A25] hover:bg-[#F8E5D9] rounded-l-xl"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-mono text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-[#352A25] hover:bg-[#F8E5D9] rounded-r-xl"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product.id, qty)}
                className="min-h-[48px] px-5 rounded-xl border border-[#352A25] bg-[#FFFCF9] text-[#352A25] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#FFF8F2] transition disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Tambah Keranjang</span>
              </button>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
                className="min-h-[48px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] transition disabled:opacity-40"
              >
                Beli Sekarang · {formatIDR(pricing.price * qty)}
              </button>
            </div>

            {/* 3 External Channel Order CTAs: WhatsApp, TikTok Shop, Shopee */}
            <div className="pt-2 space-y-2">
              <p className="text-[11px] font-medium text-[#7C6A60]">Atau pesan langsung melalui:</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#1F8A4C] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#19733F] transition"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Order via WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Nomor/link WhatsApp belum diatur"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#1F8A4C]/50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <WhatsAppIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Order via WhatsApp</span>
                  </button>
                )}

                {tiktokHref ? (
                  <a
                    href={tiktokHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#171717] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2E2E2E] transition"
                  >
                    <TikTokIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">TikTok Shop</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Link TikTok Shop belum diatur di Manajemen Produk"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#171717]/40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <TikTokIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">TikTok Shop</span>
                  </button>
                )}

                {shopeeHref ? (
                  <a
                    href={shopeeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#EE4D2D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#D63F22] transition"
                  >
                    <ShopeeIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Shopee</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Link Shopee belum diatur di Manajemen Produk"
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#EE4D2D]/45 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <ShopeeIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Shopee</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#5A4941] hover:text-[#E87932] min-h-[40px]"
              >
                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E87932] text-[#E87932]' : ''}`} />
                <span>{isFav ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}</span>
              </button>
              <span className="text-[#D8C9BC]">·</span>
              <Link
                to="/chat"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A4941] hover:text-[#E87932] min-h-[40px]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Tanya Admin</span>
              </Link>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFE3D8] flex items-start gap-2.5 text-xs text-[#7C6A60]">
            <ShieldCheck className="w-4 h-4 text-[#2F7D57] shrink-0 mt-0.5" />
            <span>{db.settings.returnPolicy}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
