import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MessageCircle, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatIDR, formatShortDate } from '../utils/format';

export const ResellerHubPage: React.FC = () => {
  const { db, currentUser, addToCart } = useStore();

  const myOrders = db.orders.filter((o) => o.userId === currentUser?.id);
  const validOrders = myOrders.filter((o) => o.status !== 'Dibatalkan');
  const totalSpend = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const totalPotentialProfit = validOrders.reduce(
    (sum, o) =>
      sum +
      o.items.reduce(
        (is, it) => is + Math.max(0, it.normalPriceSnapshot - it.unitPrice) * it.quantity,
        0
      ),
    0
  );

  const activeProducts = db.products.filter((p) => p.status === 'active');

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#7C6A60]">
            Mitra Reseller Resmi · {currentUser?.resellerStoreName || currentUser?.name}
          </p>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-0.5">
            Dashboard Reseller
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/catalog"
            className="min-h-[42px] px-4 rounded-xl bg-[#E87932] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#CC6322]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Order Katalog Reseller</span>
          </Link>
          <Link
            to="/chat"
            className="min-h-[42px] px-4 rounded-xl bg-[#FFF8F2] border border-[#EFE3D8] text-[#352A25] text-xs font-medium inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4 text-[#E87932]" />
            <span>Chat Admin</span>
          </Link>
        </div>
      </div>

      {/* Reseller KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Pesanan</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#352A25] tabular-nums">{myOrders.length}</p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">{validOrders.length} transaksi valid</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Transaksi</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#352A25] tabular-nums">{formatIDR(totalSpend)}</p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">Snapshot harga reseller</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Estimasi Margin Jual</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#2F7D57] tabular-nums">
            {formatIDR(totalPotentialProfit)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">Selisih harga normal vs reseller</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Reseller Sejak</p>
          <p className="mt-1 text-base font-semibold text-[#352A25]">
            {currentUser?.resellerSince ? formatShortDate(currentUser.resellerSince) : 'Aktif'}
          </p>
          <p className="text-[11px] text-[#2F7D57] mt-0.5">Status Akun Aktif</p>
        </div>
      </div>

      {/* Reseller Price Comparison Table */}
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
        <div className="p-5 border-b border-[#EFE3D8] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Daftar Harga Reseller &amp; Margin Produk
            </h2>
            <p className="text-xs text-[#7C6A60] mt-0.5">
              Harga reseller diterapkan otomatis saat Anda memasukkan produk ke keranjang.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                <th className="py-3 px-4 font-medium">Produk</th>
                <th className="py-3 px-4 font-medium text-right">Harga Normal</th>
                <th className="py-3 px-4 font-medium text-right">Harga Reseller</th>
                <th className="py-3 px-4 font-medium text-right">Margin / Unit</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
              {activeProducts.map((p) => {
                const margin = p.normalPrice - p.resellerPrice;
                return (
                  <tr key={p.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#352A25]">{p.name}</p>
                      <p className="text-[11px] text-[#7C6A60]">SKU {p.sku} · Stok {p.stock}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#7C6A60] line-through tabular-nums whitespace-nowrap">
                      {formatIDR(p.normalPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#352A25] tabular-nums whitespace-nowrap">
                      {formatIDR(p.resellerPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#2F7D57] tabular-nums whitespace-nowrap">
                      +{formatIDR(margin)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => addToCart(p.id, 1)}
                        disabled={p.stock <= 0}
                        className="px-3 py-1.5 rounded-lg bg-[#E87932] text-white font-semibold hover:bg-[#CC6322] disabled:opacity-40 whitespace-nowrap"
                      >
                        + Keranjang
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Reseller Orders */}
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Riwayat Order Terbaru</h2>
          <Link to="/orders" className="text-xs font-medium text-[#E87932] inline-flex items-center gap-1">
            <span>Semua Order</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {myOrders.length === 0 ? (
          <p className="text-xs text-[#7C6A60] py-4">Belum ada pesanan reseller.</p>
        ) : (
          <div className="divide-y divide-[#EFE3D8]">
            {myOrders.slice(0, 4).map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-mono font-semibold text-[#352A25]">{o.orderNumber}</p>
                  <p className="text-[#7C6A60] mt-0.5">
                    {formatShortDate(o.createdAt)} · {o.status}
                    {o.trackingNumber ? ` · Resi ${o.trackingNumber}` : ''}
                  </p>
                </div>
                <p className="font-mono font-semibold text-[#352A25] tabular-nums">
                  {formatIDR(o.totalAmount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
