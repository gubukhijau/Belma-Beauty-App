import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatIDR, formatShortDate, getRoleLabel } from '../utils/format';
import { exportReportToExcel, exportReportToPDF, ReportExportOptions } from '../utils/exportReports';

type ReportTab = 'sales' | 'products' | 'resellers' | 'customers' | 'admins' | 'profit';
type RangePreset = 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export const ReportsPage: React.FC = () => {
  const { db, can } = useStore();
  const canSeeFinance = can('view_finance');

  const [tab, setTab] = useState<ReportTab>('sales');
  const [preset, setPreset] = useState<RangePreset>('all');
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const dateBounds = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    if (preset === 'daily') return { from: today, to: today };
    if (preset === 'weekly') {
      return { from: new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10), to: today };
    }
    if (preset === 'monthly') {
      return { from: `${today.slice(0, 7)}-01`, to: today };
    }
    if (preset === 'yearly') {
      return { from: `${now.getFullYear()}-01-01`, to: today };
    }
    if (preset === 'custom') return { from: startDate, to: endDate };
    return { from: '2000-01-01', to: '2099-12-31' };
  }, [preset, startDate, endDate]);

  // Valid orders within date range (never counting cancelled orders as revenue!)
  const validOrders = useMemo(
    () =>
      db.orders.filter((o) => {
        if (o.status === 'Dibatalkan') return false;
        const day = o.createdAt.slice(0, 10);
        return day >= dateBounds.from && day <= dateBounds.to;
      }),
    [db.orders, dateBounds]
  );

  const scopedExpenses = useMemo(
    () => db.expenses.filter((e) => e.date >= dateBounds.from && e.date <= dateBounds.to),
    [db.expenses, dateBounds]
  );

  // Best-selling product aggregation
  const productRows = useMemo(() => {
    const map = new Map<string, { sku: string; name: string; qty: number; revenue: number; cogs: number }>();
    for (const o of validOrders) {
      for (const it of o.items) {
        const cur = map.get(it.productId) ?? {
          sku: it.sku,
          name: it.productName,
          qty: 0,
          revenue: 0,
          cogs: 0,
        };
        cur.qty += it.quantity;
        cur.revenue += it.subtotal;
        cur.cogs += it.costPriceSnapshot * it.quantity;
        map.set(it.productId, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [validOrders]);

  // Reseller performance
  const resellerRows = useMemo(() => {
    const resellers = db.users.filter((u) => u.role === 'reseller');
    return resellers.map((r) => {
      const orders = validOrders.filter((o) => o.userId === r.id);
      return {
        name: r.name,
        store: r.resellerStoreName || '-',
        orderCount: orders.length,
        total: orders.reduce((s, o) => s + o.totalAmount, 0),
      };
    });
  }, [db.users, validOrders]);

  // Admin performance (Owner & Developer)
  const adminRows = useMemo(() => {
    const admins = db.users.filter((u) => u.role === 'admin' || u.role === 'owner' || u.role === 'developer');
    return admins.map((a) => {
      const handled = validOrders.filter((o) => o.handledByAdminId === a.id);
      return {
        name: a.name,
        role: getRoleLabel(a.role),
        handledCount: handled.length,
        handledTotal: handled.reduce((s, o) => s + o.totalAmount, 0),
      };
    });
  }, [db.users, validOrders]);

  // Customer summary
  const customerRows = useMemo(() => {
    const customers = db.users.filter((u) => u.role === 'customer');
    return customers.map((c) => {
      const orders = validOrders.filter((o) => o.userId === c.id);
      return {
        name: c.name,
        whatsapp: c.whatsapp,
        city: c.address.city || '-',
        orderCount: orders.length,
        total: orders.reduce((s, o) => s + o.totalAmount, 0),
      };
    });
  }, [db.users, validOrders]);

  const totalSales = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const totalProductSubtotal = validOrders.reduce((s, o) => s + o.subtotal, 0);
  const totalCOGS = validOrders.reduce(
    (sum, o) => sum + o.items.reduce((is, it) => is + it.costPriceSnapshot * it.quantity, 0),
    0
  );
  const totalExpenses = scopedExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalProductSubtotal - totalCOGS - totalExpenses;

  const getExportConfig = (): ReportExportOptions => {
    const periodSubtitle = `Periode: ${preset === 'all' ? 'Semua Waktu' : `${dateBounds.from} s/d ${dateBounds.to}`}`;
    if (tab === 'products') {
      return {
        title: `Laporan Produk Terlaris — ${db.settings.storeName}`,
        subtitle: periodSubtitle,
        fileName: `laporan-produk-${new Date().toISOString().slice(0, 10)}`,
        summaryRows: [
          { label: 'Total SKU Terjual', value: String(productRows.length) },
          { label: 'Total Unit Terjual', value: String(productRows.reduce((s, p) => s + p.qty, 0)) },
        ],
        headers: ['SKU', 'Nama Produk', 'Unit Terjual', 'Total Penjualan'],
        rows: productRows.map((p) => [p.sku, p.name, p.qty, formatIDR(p.revenue)]),
      };
    }
    if (tab === 'resellers') {
      return {
        title: `Laporan Performa Reseller — ${db.settings.storeName}`,
        subtitle: periodSubtitle,
        fileName: `laporan-reseller-${new Date().toISOString().slice(0, 10)}`,
        summaryRows: [{ label: 'Total Reseller', value: String(resellerRows.length) }],
        headers: ['Nama Reseller', 'Nama Toko', 'Jumlah Order', 'Total Transaksi'],
        rows: resellerRows.map((r) => [r.name, r.store, r.orderCount, formatIDR(r.total)]),
      };
    }
    if (tab === 'profit' && canSeeFinance) {
      return {
        title: `Laporan Laba Rugi — ${db.settings.storeName}`,
        subtitle: periodSubtitle,
        fileName: `laporan-laba-rugi-${new Date().toISOString().slice(0, 10)}`,
        summaryRows: [
          { label: 'Penjualan Produk Valid', value: formatIDR(totalProductSubtotal) },
          { label: 'Modal Produk (COGS)', value: formatIDR(totalCOGS) },
          { label: 'Laba Kotor', value: formatIDR(totalProductSubtotal - totalCOGS) },
          { label: 'Pengeluaran', value: formatIDR(totalExpenses) },
          { label: 'Laba Bersih', value: formatIDR(netProfit) },
        ],
        headers: ['Tanggal', 'Kategori Pengeluaran', 'Keterangan', 'Nominal'],
        rows: scopedExpenses.map((e) => [e.date, e.category, e.description, formatIDR(e.amount)]),
      };
    }
    return {
      title: `Laporan Penjualan — ${db.settings.storeName}`,
      subtitle: periodSubtitle,
      fileName: `laporan-penjualan-${new Date().toISOString().slice(0, 10)}`,
      summaryRows: [
        { label: 'Total Pesanan Valid', value: String(validOrders.length) },
        { label: 'Total Nilai Transaksi', value: formatIDR(totalSales) },
      ],
      headers: ['No. Order', 'Tanggal', 'Pembeli', 'Role', 'Status', 'Total'],
      rows: validOrders.map((o) => [
        o.orderNumber,
        formatShortDate(o.createdAt),
        o.customerName,
        getRoleLabel(o.customerRole),
        o.status,
        formatIDR(o.totalAmount),
      ]),
    };
  };

  const tabs: { key: ReportTab; label: string; allowed: boolean }[] = [
    { key: 'sales', label: 'Penjualan', allowed: true },
    { key: 'products', label: 'Produk Terlaris', allowed: true },
    { key: 'resellers', label: 'Reseller', allowed: true },
    { key: 'customers', label: 'Pelanggan', allowed: true },
    { key: 'admins', label: 'Performa Admin', allowed: canSeeFinance },
    { key: 'profit', label: 'Laba Rugi', allowed: canSeeFinance },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
            Laporan Bisnis &amp; Export
          </h1>
          <p className="text-sm text-[#7C6A60] mt-1">
            Filter berdasarkan periode dan unduh laporan aktual dalam format PDF atau Excel.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportReportToPDF(getExportConfig())}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#352A25] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportToExcel(getExportConfig())}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-[#352A25] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2F7D57]" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', 'Semua'],
            ['daily', 'Harian'],
            ['weekly', 'Mingguan'],
            ['monthly', 'Bulanan'],
            ['yearly', 'Tahunan'],
            ['custom', 'Rentang Tanggal'],
          ] as [RangePreset, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium min-h-[36px] ${
                preset === key
                  ? 'bg-[#E87932] text-white'
                  : 'bg-[#FFFCF9] border border-[#EFE3D8] text-[#5A4941]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] font-mono"
            />
            <span className="text-[#7C6A60]">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] font-mono"
            />
          </div>
        )}
      </div>

      {/* Report Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {tabs
          .filter((t) => t.allowed)
          .map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[40px] ${
                tab === t.key
                  ? 'bg-[#352A25] text-[#FFFCF9]'
                  : 'bg-[#FFF8F2] border border-[#EFE3D8] text-[#5A4941]'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* Report Content Table */}
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
        {tab === 'sales' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">No. Order</th>
                  <th className="py-3 px-4 font-medium">Tanggal</th>
                  <th className="py-3 px-4 font-medium">Pembeli</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {validOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#352A25]">{o.orderNumber}</td>
                    <td className="py-3 px-4 text-[#7C6A60]">{formatShortDate(o.createdAt)}</td>
                    <td className="py-3 px-4 text-[#352A25]">
                      {o.customerName} · {getRoleLabel(o.customerRole)}
                    </td>
                    <td className="py-3 px-4">{o.status}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIDR(o.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'products' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">SKU</th>
                  <th className="py-3 px-4 font-medium">Nama Produk</th>
                  <th className="py-3 px-4 font-medium text-right">Unit Terjual</th>
                  <th className="py-3 px-4 font-medium text-right">Total Penjualan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {productRows.map((p) => (
                  <tr key={p.sku}>
                    <td className="py-3 px-4 font-mono text-[#7C6A60]">{p.sku}</td>
                    <td className="py-3 px-4 font-semibold text-[#352A25]">{p.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{p.qty}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIDR(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'resellers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">Reseller</th>
                  <th className="py-3 px-4 font-medium">Toko</th>
                  <th className="py-3 px-4 font-medium text-right">Pesanan</th>
                  <th className="py-3 px-4 font-medium text-right">Total Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {resellerRows.map((r) => (
                  <tr key={r.name}>
                    <td className="py-3 px-4 font-semibold text-[#352A25]">{r.name}</td>
                    <td className="py-3 px-4 text-[#7C6A60]">{r.store}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{r.orderCount}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIDR(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'customers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">Pelanggan</th>
                  <th className="py-3 px-4 font-medium">WhatsApp / Kota</th>
                  <th className="py-3 px-4 font-medium text-right">Order</th>
                  <th className="py-3 px-4 font-medium text-right">Total Belanja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {customerRows.map((c) => (
                  <tr key={c.name}>
                    <td className="py-3 px-4 font-semibold text-[#352A25]">{c.name}</td>
                    <td className="py-3 px-4 text-[#7C6A60]">{c.whatsapp} · {c.city}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{c.orderCount}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIDR(c.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'admins' && canSeeFinance && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">Nama Staf</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium text-right">Order Ditangani</th>
                  <th className="py-3 px-4 font-medium text-right">Nilai Transaksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {adminRows.map((a) => (
                  <tr key={a.name}>
                    <td className="py-3 px-4 font-semibold text-[#352A25]">{a.name}</td>
                    <td className="py-3 px-4 text-[#7C6A60]">{a.role}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{a.handledCount}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatIDR(a.handledTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'profit' && canSeeFinance && (
          <div className="p-5 bg-[#FFFCF9] space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-[#EFE3D8]">
              <span className="text-[#5A4941]">Penjualan Produk Valid</span>
              <span className="font-mono font-semibold tabular-nums">{formatIDR(totalProductSubtotal)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFE3D8]">
              <span className="text-[#5A4941]">Modal Produk (COGS)</span>
              <span className="font-mono text-[#7C6A60] tabular-nums">-{formatIDR(totalCOGS)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFE3D8]">
              <span className="font-semibold text-[#352A25]">Laba Kotor</span>
              <span className="font-mono font-semibold text-[#2F7D57] tabular-nums">
                {formatIDR(totalProductSubtotal - totalCOGS)}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#EFE3D8]">
              <span className="text-[#5A4941]">Total Pengeluaran Periode Ini</span>
              <span className="font-mono text-[#C53D3D] tabular-nums">-{formatIDR(totalExpenses)}</span>
            </div>
            <div className="flex justify-between py-2 text-base font-bold text-[#352A25]">
              <span>Laba Bersih</span>
              <span className="font-mono text-[#E87932] tabular-nums">{formatIDR(netProfit)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
