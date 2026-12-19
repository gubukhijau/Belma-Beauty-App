import React, { useMemo, useState } from 'react';
import { Upload, Trash2, FileSpreadsheet, FileText } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ExpenseCategory } from '../types/commerce';
import { formatIDR, formatShortDate, readFileAsDataURL } from '../utils/format';
import { exportReportToExcel, exportReportToPDF } from '../utils/exportReports';
import { SafeImage } from '../components/SafeImage';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Operasional',
  'Pemasaran',
  'Kemasan & Logistik',
  'Gaji & Komisi',
  'Restock Bahan',
  'Lainnya',
];

export const FinancePage: React.FC = () => {
  const { db, addExpense, deleteExpense } = useStore();

  const [category, setCategory] = useState<ExpenseCategory>('Operasional');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | undefined>(undefined);

  // Strict financial computation excluding cancelled orders
  const summary = useMemo(() => {
    const validOrders = db.orders.filter((o) => o.status !== 'Dibatalkan');
    const cancelledOrders = db.orders.filter((o) => o.status === 'Dibatalkan');
    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalProductSales = validOrders.reduce((s, o) => s + o.subtotal, 0);
    const totalCOGS = validOrders.reduce(
      (sum, o) => sum + o.items.reduce((is, it) => is + it.costPriceSnapshot * it.quantity, 0),
      0
    );
    const grossProfit = totalProductSales - totalCOGS;
    const totalExpenses = db.expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;

    return {
      validCount: validOrders.length,
      cancelledCount: cancelledOrders.length,
      totalRevenue,
      totalProductSales,
      totalCOGS,
      grossProfit,
      totalExpenses,
      netProfit,
    };
  }, [db.orders, db.expenses]);

  const handleReceiptPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataURL(file);
    setReceiptImage(dataUrl);
    e.target.value = '';
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0 || !description.trim()) return;
    addExpense({
      category,
      date,
      amount: numAmount,
      description: description.trim(),
      receiptImage,
    });
    setAmount('');
    setDescription('');
    setReceiptImage(undefined);
  };

  const buildProfitLossExport = () => ({
    title: `Laporan Keuangan & Laba Rugi — ${db.settings.storeName}`,
    subtitle: `Dihitung dari ${summary.validCount} transaksi valid (${summary.cancelledCount} pesanan dibatalkan dikecualikan)`,
    fileName: `laporan-keuangan-${new Date().toISOString().slice(0, 10)}`,
    summaryRows: [
      { label: 'Total Pendapatan (termasuk ongkir)', value: formatIDR(summary.totalRevenue) },
      { label: 'Total Penjualan Produk', value: formatIDR(summary.totalProductSales) },
      { label: 'Total Modal Produk (COGS)', value: formatIDR(summary.totalCOGS) },
      { label: 'Laba Kotor', value: formatIDR(summary.grossProfit) },
      { label: 'Total Pengeluaran Operasional', value: formatIDR(summary.totalExpenses) },
      { label: 'Laba Bersih', value: formatIDR(summary.netProfit) },
    ],
    headers: ['Tanggal', 'Kategori', 'Keterangan', 'Dicatat Oleh', 'Nominal'],
    rows: db.expenses.map((e) => [
      e.date,
      e.category,
      e.description,
      e.createdBy,
      formatIDR(e.amount),
    ]),
  });

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[#7C6A60]">Akses Terbatas · Khusus Owner &amp; Developer</p>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-0.5">
            Keuangan &amp; Laba Rugi
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportReportToPDF(buildProfitLossExport())}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#352A25] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileText className="w-4 h-4" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportToExcel(buildProfitLossExport())}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-[#352A25] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2F7D57]" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* 6 Financial Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Pendapatan</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#352A25] tabular-nums">
            {formatIDR(summary.totalRevenue)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">{summary.validCount} transaksi valid</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Penjualan Produk</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#352A25] tabular-nums">
            {formatIDR(summary.totalProductSales)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">Tidak termasuk {summary.cancelledCount} batal</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Modal Produk (COGS)</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#5A4941] tabular-nums">
            {formatIDR(summary.totalCOGS)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">Snapshot modal transaksi</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Laba Kotor</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#2F7D57] tabular-nums">
            {formatIDR(summary.grossProfit)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">Penjualan − Modal Produk</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4">
          <p className="text-xs text-[#7C6A60]">Total Pengeluaran</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#C53D3D] tabular-nums">
            {formatIDR(summary.totalExpenses)}
          </p>
          <p className="text-[11px] text-[#7C6A60] mt-0.5">{db.expenses.length} catatan biaya</p>
        </div>
        <div className="rounded-2xl bg-[#F8E5D9] border border-[#E7CFC0] p-4">
          <p className="text-xs font-medium text-[#5A4941]">Total Laba Bersih</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#352A25] tabular-nums">
            {formatIDR(summary.netProfit)}
          </p>
          <p className="text-[11px] text-[#5A4941] mt-0.5">Laba Kotor − Pengeluaran</p>
        </div>
      </div>

      {/* Expense Module: Add + List */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAddExpense}
          className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3.5"
        >
          <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
            Catat Pengeluaran Baru
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Kategori Pengeluaran</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Tanggal</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nominal (Rp)</label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="250000"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm font-mono"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Keterangan</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail keperluan transaksi..."
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-medium text-[#352A25] cursor-pointer">
              <Upload className="w-4 h-4 text-[#E87932]" />
              <span>{receiptImage ? 'Ganti Bukti Transaksi' : 'Unggah Bukti Transaksi'}</span>
              <input type="file" accept="image/*" onChange={handleReceiptPick} className="hidden" />
            </label>
            {receiptImage && (
              <div className="w-24 h-20 rounded-xl overflow-hidden border border-[#EFE3D8]">
                <SafeImage src={receiptImage} alt="Bukti pengeluaran" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
          >
            Simpan Pengeluaran
          </button>
        </form>

        <div className="md:col-span-7 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
          <div className="p-5 border-b border-[#EFE3D8]">
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Daftar Pengeluaran ({db.expenses.length})
            </h2>
          </div>
          <div className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
            {db.expenses.map((exp) => (
              <div key={exp.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-[#7C6A60]">
                    {exp.category} · {formatShortDate(exp.date)} · {exp.createdBy}
                  </p>
                  <p className="text-sm font-medium text-[#352A25]">{exp.description}</p>
                  {exp.receiptImage && (
                    <div className="w-20 h-14 rounded-lg overflow-hidden border border-[#EFE3D8] mt-1">
                      <SafeImage src={exp.receiptImage} alt="Bukti" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold text-[#C53D3D] tabular-nums">
                    -{formatIDR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteExpense(exp.id)}
                    className="w-9 h-9 rounded-lg hover:bg-[#FDECEC] text-[#7C6A60] hover:text-[#C53D3D] flex items-center justify-center"
                    aria-label="Hapus pengeluaran"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
