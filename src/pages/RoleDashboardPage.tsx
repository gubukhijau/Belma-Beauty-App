import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowUpRight,
  Package,
  MessageCircle,
  Users,
  Wallet,
  Truck,
  ShieldCheck,
  AlertTriangle,
  Settings,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateTime, formatIDR, getRoleLabel } from '../utils/format';

export const RoleDashboardPage: React.FC = () => {
  const { db, currentUser, seedStarterCatalog } = useStore();
  const [seeding, setSeeding] = useState(false);
  const role = currentUser?.role ?? 'admin';

  const metrics = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const monthPrefix = todayPrefix.slice(0, 7);

    // Strictly exclude cancelled orders from revenue & profit
    const validOrders = db.orders.filter((o) => o.status !== 'Dibatalkan');
    const todayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === todayPrefix);
    const monthOrders = validOrders.filter((o) => o.createdAt.slice(0, 7) === monthPrefix);

    const todayRevenue = todayOrders.reduce((s, o) => s + o.totalAmount, 0);
    const monthRevenue = monthOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);

    const totalCOGS = validOrders.reduce(
      (sum, o) => sum + o.items.reduce((is, it) => is + it.costPriceSnapshot * it.quantity, 0),
      0
    );
    const totalExpenses = db.expenses.reduce((s, e) => s + e.amount, 0);
    const grossProfit = validOrders.reduce((s, o) => s + o.subtotal, 0) - totalCOGS;
    const netProfit = grossProfit - totalExpenses;

    const pendingOrders = db.orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Menunggu Pembayaran'
    ).length;
    const processingOrders = db.orders.filter(
      (o) => o.status === 'Pembayaran Diverifikasi' || o.status === 'Diproses' || o.status === 'Dikemas'
    ).length;
    const shippedOrders = db.orders.filter((o) => o.status === 'Dikirim').length;
    const completedOrders = db.orders.filter((o) => o.status === 'Selesai').length;
    const unreadChats = db.conversations.reduce((s, c) => s + c.unreadForAdmin, 0);
    const activeProducts = db.products.filter((p) => p.status === 'active').length;
    const lowStockProducts = db.products.filter(
      (p) => p.status === 'active' && p.stock <= db.settings.lowStockThreshold
    );
    const totalCustomers = db.users.filter((u) => u.role === 'customer').length;
    const activeResellers = db.users.filter((u) => u.role === 'reseller' && u.status === 'active').length;
    const pendingResellerApps = db.resellerApplications.filter((a) => a.status === 'pending').length;

    // 7-day sales chart data
    const chartMap: { label: string; penjualan: number; pesanan: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const isoDay = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('id-ID', { weekday: 'short' });
      const dayValid = validOrders.filter((o) => o.createdAt.slice(0, 10) === isoDay);
      chartMap.push({
        label: dayLabel,
        penjualan: dayValid.reduce((s, o) => s + o.totalAmount, 0),
        pesanan: dayValid.length,
      });
    }

    return {
      todayRevenue,
      monthRevenue,
      totalRevenue,
      totalExpenses,
      netProfit,
      grossProfit,
      validCount: validOrders.length,
      totalOrders: db.orders.length,
      pendingOrders,
      processingOrders,
      shippedOrders,
      completedOrders,
      unreadChats,
      activeProducts,
      lowStockProducts,
      totalCustomers,
      activeResellers,
      pendingResellerApps,
      chartMap,
    };
  }, [db]);

  const kpiCards = (() => {
    if (role === 'owner') {
      return [
        { label: 'Omzet Hari Ini', value: formatIDR(metrics.todayRevenue), note: 'Transaksi valid hari ini' },
        { label: 'Omzet Bulan Ini', value: formatIDR(metrics.monthRevenue), note: `${metrics.validCount} transaksi aktif` },
        { label: 'Laba Bersih', value: formatIDR(metrics.netProfit), note: `Pengeluaran ${formatIDR(metrics.totalExpenses)}` },
        { label: 'Pesanan Selesai', value: String(metrics.completedOrders), note: `${metrics.pendingOrders} belum diproses` },
        { label: 'Pelanggan & Reseller', value: `${metrics.totalCustomers} / ${metrics.activeResellers}`, note: 'Pelanggan · Reseller aktif' },
        { label: 'Total Produk', value: String(db.products.length), note: `${metrics.lowStockProducts.length} stok menipis` },
      ];
    }
    if (role === 'developer') {
      return [
        { label: 'Total Pengguna', value: String(db.users.length), note: `${db.users.filter((u) => u.status === 'active').length} akun aktif` },
        { label: 'Total Omzet Valid', value: formatIDR(metrics.totalRevenue), note: `${metrics.validCount} transaksi sah` },
        { label: 'Laba Bersih', value: formatIDR(metrics.netProfit), note: `Laba kotor ${formatIDR(metrics.grossProfit)}` },
        { label: 'Log Aktivitas', value: String(db.activityLogs.length), note: `${db.loginHistory.length} histori login` },
        { label: 'Produk & Kategori', value: `${db.products.length} / ${db.categories.length}`, note: `${db.banners.filter((b) => b.active).length} banner aktif` },
        { label: 'Permohonan Reseller', value: String(metrics.pendingResellerApps), note: 'Menunggu persetujuan' },
      ];
    }
    // Admin Operational Dashboard
    return [
      { label: 'Penjualan Hari Ini', value: formatIDR(metrics.todayRevenue), note: 'Tidak termasuk order batal' },
      { label: 'Menunggu Bayar / Baru', value: String(metrics.pendingOrders), note: `${metrics.processingOrders} sedang diproses` },
      { label: 'Dikirim / Selesai', value: `${metrics.shippedOrders} / ${metrics.completedOrders}`, note: 'Pengiriman aktif & tuntas' },
      { label: 'Chat Belum Dibalas', value: String(metrics.unreadChats), note: `${db.conversations.length} percakapan aktif` },
      { label: 'Produk Aktif', value: String(metrics.activeProducts), note: `${metrics.lowStockProducts.length} stok menipis` },
      { label: 'Pengajuan Reseller', value: String(metrics.pendingResellerApps), note: 'Perlu verifikasi Admin' },
    ];
  })();

  const quickActions = [
    { to: '/orders', label: 'Kelola Pesanan', icon: Package, show: true },
    { to: '/products', label: 'Produk & Kategori', icon: BarChart3, show: true },
    { to: '/shipments', label: 'Pengiriman & Resi', icon: Truck, show: true },
    { to: '/chat', label: `Chat (${metrics.unreadChats})`, icon: MessageCircle, show: true },
    { to: '/resellers', label: `Reseller (${metrics.pendingResellerApps})`, icon: Users, show: true },
    { to: '/finance', label: 'Keuangan & Laba Rugi', icon: Wallet, show: role === 'owner' || role === 'developer' },
    { to: '/cms', label: 'Pengaturan CMS', icon: Settings, show: role === 'owner' || role === 'developer' },
    { to: '/users', label: 'User, Role & Backup', icon: ShieldCheck, show: role === 'developer' },
  ].filter((a) => a.show);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#7C6A60]">
            Panel {getRoleLabel(role)} · {currentUser?.name}
          </p>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-0.5">
            {role === 'developer'
              ? 'Kontrol Sistem & Operasional'
              : role === 'owner'
              ? 'Ringkasan Bisnis & Keuangan'
              : 'Operasional Toko Harian'}
          </h1>
        </div>
        <Link
          to="/reports"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#352A25] text-[#FFFCF9] text-xs font-semibold hover:bg-[#4B3C35] transition self-start sm:self-auto"
        >
          <span>Buka Laporan &amp; Export</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* First-time Firestore catalog setup banner */}
      {db.products.length === 0 && (
        <div className="rounded-3xl bg-[#F8E5D9]/80 border border-[#E7CBB6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#352A25] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E87932]" />
              <span>Database Cloud Firestore Siap Diisi</span>
            </p>
            <p className="text-xs text-[#5A4941]">
              Belum ada produk di katalog Firestore Anda. Klik tombol di samping untuk memuat kategori, produk awal, banner promo, dan konfigurasi role secara otomatis.
            </p>
          </div>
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
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-xs font-semibold hover:bg-[#CC6322] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {seeding ? 'Memuat Katalog...' : 'Muat Katalog Awal ke Firestore'}
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 md:gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4 md:p-5"
          >
            <p className="text-xs text-[#7C6A60]">{card.label}</p>
            <p className="mt-1.5 font-mono text-lg md:text-xl font-bold text-[#352A25] tabular-nums truncate">
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-[#7C6A60] truncate">{card.note}</p>
          </div>
        ))}
      </div>

      {/* Quick Module Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.to}
              to={act.to}
              className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] hover:border-[#E87932] hover:bg-[#FFF8F2] transition min-h-[52px]"
            >
              <Icon className="w-4 h-4 text-[#E87932] shrink-0" />
              <span className="text-xs font-semibold text-[#352A25] truncate">{act.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Sales Trend Chart + Low Stock / Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        <div className="md:col-span-7 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Tren Penjualan 7 Hari
              </h2>
              <p className="text-xs text-[#7C6A60]">
                Dihitung dari pesanan valid (tidak termasuk pesanan dibatalkan)
              </p>
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.chartMap} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE3D8" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#7C6A60', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: '#7C6A60', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(val: unknown) => [formatIDR(Number(val) || 0), 'Penjualan']}
                  contentStyle={{
                    backgroundColor: '#FFFCF9',
                    borderColor: '#EFE3D8',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="penjualan" fill="#E87932" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock & Action Alerts */}
        <div className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Peringatan Stok Menipis
              </h2>
              <Link to="/products" className="text-xs font-medium text-[#E87932]">
                Kelola
              </Link>
            </div>
            <div className="mt-3 divide-y divide-[#EFE3D8]">
              {metrics.lowStockProducts.length === 0 ? (
                <p className="py-6 text-xs text-[#7C6A60] text-center">
                  Seluruh stok produk dalam kondisi aman.
                </p>
              ) : (
                metrics.lowStockProducts.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#352A25] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#7C6A60] font-mono">{p.sku}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#C53D3D] shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {p.stock} unit
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#EFE3D8]">
            <p className="text-xs font-semibold text-[#352A25] mb-2">Aktivitas Terbaru</p>
            <div className="space-y-2">
              {db.activityLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="text-xs">
                  <p className="text-[#352A25] font-medium truncate">
                    {log.actorName} · {log.action}
                  </p>
                  <p className="text-[11px] text-[#7C6A60] truncate">
                    {log.details} · {formatDateTime(log.timestamp)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-[#EFE3D8]">
          <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Pesanan Terbaru</h2>
          <Link to="/orders" className="text-xs font-medium text-[#E87932]">
            Lihat Semua Pesanan
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                <th className="py-3 px-4 font-medium">No. Order</th>
                <th className="py-3 px-4 font-medium">Pembeli</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
              {db.orders.slice(0, 6).map((ord) => (
                <tr key={ord.id} className="hover:bg-[#FFF8F2]/80">
                  <td className="py-3 px-4 font-mono font-medium text-[#352A25] whitespace-nowrap">
                    {ord.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-[#5A4941]">
                    {ord.customerName}
                    <span className="text-[#7C6A60]"> · {getRoleLabel(ord.customerRole)}</span>
                  </td>
                  <td className="py-3 px-4 text-[#352A25] font-medium whitespace-nowrap">
                    {ord.status}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#352A25] text-right tabular-nums whitespace-nowrap">
                    {formatIDR(ord.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
