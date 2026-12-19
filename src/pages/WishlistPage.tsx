import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, getEffectivePrice } from '../utils/format';

export const WishlistPage: React.FC = () => {
  const { db, currentUser, wishlistIds, toggleWishlist, addToCart } = useStore();
  const products = db.products.filter((p) => wishlistIds.includes(p.id) && p.status === 'active');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          Produk Favorit
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Daftar produk incaran yang Anda simpan untuk pembelian berikutnya.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-12 text-center">
          <Heart className="w-8 h-8 text-[#E87932] mx-auto mb-3" />
          <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
            Belum ada produk favorit
          </h2>
          <p className="text-sm text-[#7C6A60] mt-1">
            Ketuk ikon hati pada produk yang Anda sukai untuk menyimpannya di sini.
          </p>
          <Link
            to="/catalog"
            className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
          >
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
          {products.map((product) => {
            const pricing = getEffectivePrice(product, currentUser?.role);
            return (
              <div
                key={product.id}
                className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden flex flex-col"
              >
                <Link to={`/product/${product.id}`} className="aspect-[4/3] block bg-[#F8E5D9]/40">
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="p-4 flex-1 flex flex-col">
                  <Link
                    to={`/product/${product.id}`}
                    className="text-sm font-semibold text-[#352A25] line-clamp-2 hover:text-[#E87932]"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-[#352A25] tabular-nums">
                    {formatIDR(pricing.price)}
                  </p>
                  <div className="mt-auto pt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart(product.id, 1)}
                      className="flex-1 min-h-[42px] rounded-xl bg-[#E87932] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#CC6322]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Keranjang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="w-10 h-10 rounded-xl border border-[#E7D6C8] bg-[#FFFCF9] text-[#7C6A60] hover:text-[#C53D3D] flex items-center justify-center"
                      aria-label="Hapus dari favorit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
