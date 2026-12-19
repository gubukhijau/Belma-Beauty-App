import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Minus, Plus, ShoppingBag, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, getEffectivePrice } from '../utils/format';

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
