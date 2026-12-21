import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Upload,
  CheckCircle2,
  XCircle,
  Truck,
  ChevronDown,
  ChevronUp,
  Copy,
  Send,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus, ShippingStatus } from '../types/commerce';
import {
  formatDateTime,
  formatIDR,
  getOrderStatusStyle,
  getRoleLabel,
  readFileAsDataURL,
} from '../utils/format';
import { SafeImage } from '../components/SafeImage';

const ALL_STATUSES: OrderStatus[] = [
  'Pending',
  'Menunggu Pembayaran',
  'Pembayaran Diverifikasi',
  'Diproses',
  'Dikemas',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
];

export const OrdersPage: React.FC = () => {
  const {
    db,
    currentUser,
    can,
    submitPaymentProof,
    confirmOrderPayment,
    updateOrderStatus,
    updateShipment,
    pushToast,
  } = useStore();

  const isStaff = can('manage_orders');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'customer' | 'reseller'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Inline manual resi input for Admin/Staff
  const [resiOrderId, setResiOrderId] = useState<string | null>(null);
  const [resiCourier, setResiCourier] = useState('');
  const [resiNumber, setResiNumber] = useState('');
  const [resiStatus, setResiStatus] = useState<ShippingStatus>('Dijemput Kurir');
  const [resiNote, setResiNote] = useState('');
  const [savingResi, setSavingResi] = useState(false);

  // Strict RBAC isolation: Customer & Reseller can ONLY view their own orders
  const scopedOrders = useMemo(() => {
    const base = isStaff
      ? db.orders
      : db.orders.filter((o) => o.userId === currentUser?.id);
    return base
      .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter))
      .filter((o) => (roleFilter === 'all' ? true : o.customerRole === roleFilter));
  }, [db.orders, isStaff, currentUser?.id, statusFilter, roleFilter]);

  const handleUploadProof = async (orderId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await readFileAsDataURL(file);
    submitPaymentProof(orderId, url);
    e.target.value = '';
  };

  const handleConfirmCancel = (order: Order) => {
    if (!cancelReason.trim()) return;
    updateOrderStatus(order.id, 'Dibatalkan', undefined, cancelReason.trim());
    setCancelOrderId(null);
    setCancelReason('');
  };

  const openResiEditor = (order: Order) => {
    setResiOrderId(order.id);
    setResiCourier(order.courierName || db.settings.couriers[0]?.name || 'JNE');
    setResiNumber(order.trackingNumber ?? '');
    setResiStatus(order.shippingStatus === 'Belum Dikirim' ? 'Dijemput Kurir' : order.shippingStatus);
    setResiNote('');
  };

  const handleSaveResi = async (order: Order, e: React.FormEvent) => {
    e.preventDefault();
    if (!resiNumber.trim()) return;
    setSavingResi(true);
    try {
      await updateShipment(order.id, resiCourier, resiNumber.trim(), resiStatus, resiNote.trim());
      setResiOrderId(null);
      setResiNote('');
    } finally {
      setSavingResi(false);
    }
  };

  const handleCopyResi = async (trackingNumber: string) => {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      pushToast('success', 'Nomor resi disalin', trackingNumber);
    } catch {
      pushToast('info', 'Nomor resi', trackingNumber);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
            {isStaff ? 'Manajemen Pesanan' : 'Pesanan Saya'}
          </h1>
          <p className="text-sm text-[#7C6A60] mt-1">
            {isStaff
              ? 'Verifikasi pembayaran, perbarui tahapan pesanan, kelola pesanan reseller, dan histori status.'
              : 'Pantau status pembayaran, nomor resi, dan riwayat pesanan Anda.'}
          </p>
        </div>
        {isStaff && (
          <Link
            to="/shipments"
            className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#352A25] text-[#FFFCF9] text-xs font-semibold self-start sm:self-auto"
          >
            <Truck className="w-4 h-4" />
            <span>Input Resi &amp; Pengiriman</span>
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap min-h-[38px] ${
              statusFilter === 'all'
                ? 'bg-[#352A25] text-[#FFFCF9]'
                : 'bg-[#FFF8F2] text-[#5A4941] border border-[#EFE3D8]'
            }`}
          >
            Semua ({isStaff ? db.orders.length : db.orders.filter((o) => o.userId === currentUser?.id).length})
          </button>
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap min-h-[38px] ${
                statusFilter === st
                  ? 'bg-[#352A25] text-[#FFFCF9]'
                  : 'bg-[#FFF8F2] text-[#5A4941] border border-[#EFE3D8]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {isStaff && (
          <div className="inline-flex p-1 rounded-xl bg-[#FFF8F2] border border-[#EFE3D8]">
            {(['all', 'customer', 'reseller'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium min-h-[34px] ${
                  roleFilter === r ? 'bg-[#E87932] text-white' : 'text-[#7C6A60]'
                }`}
              >
                {r === 'all' ? 'Semua Pembeli' : r === 'reseller' ? 'Order Reseller' : 'Order Pelanggan'}
              </button>
            ))}
          </div>
        )}
      </div>

      {scopedOrders.length === 0 ? (
        <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-12 text-center">
          <Package className="w-8 h-8 text-[#E87932] mx-auto mb-3" />
          <p className="font-editorial text-lg font-semibold text-[#352A25]">
            Belum ada pesanan pada kategori ini
          </p>
          {!isStaff && (
            <Link
              to="/catalog"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-semibold"
            >
              Mulai Berbelanja
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {scopedOrders.map((order) => {
            const expanded = expandedId === order.id;
            const stStyle = getOrderStatusStyle(order.status);
            const canBuyerCancel =
              !isStaff &&
              (order.status === 'Pending' || order.status === 'Menunggu Pembayaran');

            return (
              <article
                key={order.id}
                className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden"
              >
                {/* Header Summary */}
                <div className="p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C6A60]">
                      <span className="font-mono font-semibold text-[#352A25]">
                        {order.orderNumber}
                      </span>
                      <span>·</span>
                      <span>{formatDateTime(order.createdAt)}</span>
                      {isStaff && (
                        <>
                          <span>·</span>
                          <span className="text-[#352A25] font-medium">
                            {order.customerName} ({getRoleLabel(order.customerRole)})
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className={`px-2.5 py-1 rounded-lg font-semibold ${stStyle.bgColor} ${stStyle.textColor}`}>
                        {order.status}
                      </span>
                      <span className="text-[#7C6A60]">
                        Pembayaran: <strong className="text-[#352A25]">{order.paymentStatus}</strong> ({order.paymentMethod})
                      </span>
                      {order.trackingNumber && (
                        <span className="font-mono text-[#352A25]">
                          · Resi {order.courierName}: {order.trackingNumber}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-[#7C6A60]">Total Pembayaran</p>
                      <p className="font-mono text-base font-bold text-[#352A25] tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : order.id)}
                      className="w-10 h-10 rounded-xl bg-[#FFFCF9] border border-[#EFE3D8] flex items-center justify-center text-[#352A25]"
                      aria-label="Detail pesanan"
                    >
                      {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Detail Panel */}
                {expanded && (
                  <div className="border-t border-[#EFE3D8] bg-[#FFFCF9] p-4 md:p-5 space-y-5">
                    {/* Items Snapshot */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-[#352A25]">Detail Produk (Snapshot Harga)</p>
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#FFF8F2] shrink-0">
                              <SafeImage src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#352A25] truncate">{item.productName}</p>
                              <p className="text-[#7C6A60] font-mono tabular-nums">
                                {item.quantity} × {formatIDR(item.unitPrice)}
                                {item.priceTier === 'reseller' ? ' (Tarif Reseller)' : ''}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-[#352A25] tabular-nums shrink-0">
                            {formatIDR(item.subtotal)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2.5 border-t border-[#EFE3D8] text-xs space-y-1">
                        <div className="flex justify-between text-[#7C6A60]">
                          <span>Subtotal</span>
                          <span className="font-mono tabular-nums">{formatIDR(order.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-[#7C6A60]">
                          <span>Ongkir ({order.courierName} {order.courierService})</span>
                          <span className="font-mono tabular-nums">{formatIDR(order.shippingCost)}</span>
                        </div>
                        <div className="flex justify-between font-semibold text-[#352A25] text-sm pt-1">
                          <span>Total</span>
                          <span className="font-mono tabular-nums">{formatIDR(order.totalAmount)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Shipping Address & Payment Proof */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3.5 rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] space-y-1">
                        <p className="font-semibold text-[#352A25]">Alamat &amp; Pengiriman</p>
                        <p className="text-[#352A25]">{order.address.recipientName} · {order.whatsapp}</p>
                        <p className="text-[#5A4941]">
                          {order.address.street}, Kec. {order.address.district}, {order.address.city}, {order.address.province} {order.address.postalCode}
                        </p>
                        {order.notes && <p className="text-[#7C6A60] italic">Catatan: {order.notes}</p>}
                        {order.trackingNumber ? (
                          <div className="mt-2 p-2.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] text-[#7C6A60]">
                                Nomor Resi · {order.courierName} ({order.shippingStatus})
                              </p>
                              <p className="font-mono text-sm font-bold text-[#E87932] truncate">
                                {order.trackingNumber}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyResi(order.trackingNumber!)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-[#FFF8F2] border border-[#E7D6C8] text-[11px] font-semibold text-[#352A25] inline-flex items-center gap-1 shrink-0 hover:bg-[#F8E5D9]"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin</span>
                            </button>
                          </div>
                        ) : order.status === 'Dikirim' ? (
                          <p className="pt-1 text-[11px] text-[#7C6A60]">
                            Paket sedang dikirim. Nomor resi akan segera diinput Admin.
                          </p>
                        ) : null}
                      </div>

                      <div className="p-3.5 rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] space-y-2">
                        <p className="font-semibold text-[#352A25]">Status Pembayaran</p>
                        <p className="text-[#5A4941]">
                          {order.paymentMethod} · <strong>{order.paymentStatus}</strong>
                        </p>
                        {order.paymentProofImage && (
                          <div className="w-32 h-24 rounded-xl overflow-hidden border border-[#EFE3D8]">
                            <SafeImage src={order.paymentProofImage} alt="Bukti pembayaran" className="w-full h-full object-cover" />
                          </div>
                        )}
                        {!isStaff && order.paymentStatus === 'Belum Dibayar' && order.status !== 'Dibatalkan' && (
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E87932] text-white font-semibold cursor-pointer hover:bg-[#CC6322]">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Unggah Bukti Bayar</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleUploadProof(order.id, e)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EFE3D8]">
                      {isStaff && order.status !== 'Dibatalkan' && order.status !== 'Selesai' && (
                        <>
                          {order.paymentStatus !== 'Lunas' && (
                            <button
                              type="button"
                              onClick={() => confirmOrderPayment(order.id)}
                              className="min-h-[40px] px-3.5 rounded-xl bg-[#2F7D57] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Konfirmasi Pembayaran</span>
                            </button>
                          )}

                          <select
                            value={order.status}
                            onChange={(e) => {
                              const nextSt = e.target.value as OrderStatus;
                              updateOrderStatus(order.id, nextSt);
                              if (nextSt === 'Dikirim') {
                                openResiEditor(order);
                              }
                            }}
                            className="min-h-[40px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-xs font-medium text-[#352A25]"
                          >
                            {ALL_STATUSES.filter((s) => s !== 'Dibatalkan').map((st) => (
                              <option key={st} value={st}>
                                Ubah Status: {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => (resiOrderId === order.id ? setResiOrderId(null) : openResiEditor(order))}
                            className="min-h-[40px] px-3.5 rounded-xl bg-[#352A25] text-[#FFFCF9] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Truck className="w-4 h-4" />
                            <span>{order.trackingNumber ? 'Ubah Resi' : 'Input Resi Manual'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setCancelOrderId(order.id)}
                            className="min-h-[40px] px-3.5 rounded-xl bg-[#FDECEC] text-[#C53D3D] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Batalkan</span>
                          </button>
                        </>
                      )}

                      {!isStaff && order.status === 'Dikirim' && (
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(order.id, 'Selesai', 'Pesanan dikonfirmasi diterima pelanggan')}
                          className="min-h-[40px] px-4 rounded-xl bg-[#2F7D57] text-white text-xs font-semibold"
                        >
                          Konfirmasi Pesanan Diterima
                        </button>
                      )}

                      {canBuyerCancel && (
                        <button
                          type="button"
                          onClick={() => setCancelOrderId(order.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-[#FDECEC] text-[#C53D3D] text-xs font-semibold"
                        >
                          Batalkan Pesanan
                        </button>
                      )}
                    </div>

                    {/* Inline Manual Resi Input Form for Admin/Staff */}
                    {isStaff && resiOrderId === order.id && (
                      <form
                        onSubmit={(e) => handleSaveResi(order, e)}
                        className="p-4 rounded-2xl bg-[#FFF8F2] border border-[#E87932] space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-[#352A25] inline-flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-[#E87932]" />
                            <span>Input Resi Manual — {order.orderNumber}</span>
                          </p>
                          <button
                            type="button"
                            onClick={() => setResiOrderId(null)}
                            className="text-xs text-[#7C6A60] hover:text-[#352A25]"
                          >
                            Tutup
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Ekspedisi</label>
                            <input
                              type="text"
                              list={`couriers-${order.id}`}
                              value={resiCourier}
                              onChange={(e) => setResiCourier(e.target.value)}
                              placeholder="JNE / J&T / SiCepat"
                              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                              required
                            />
                            <datalist id={`couriers-${order.id}`}>
                              {db.settings.couriers.map((c) => (
                                <option key={c.id} value={c.name} />
                              ))}
                            </datalist>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Nomor Resi *</label>
                            <input
                              type="text"
                              value={resiNumber}
                              onChange={(e) => setResiNumber(e.target.value)}
                              placeholder="Contoh: JP1234567890"
                              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-mono"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Status Pengiriman</label>
                            <select
                              value={resiStatus}
                              onChange={(e) => setResiStatus(e.target.value as ShippingStatus)}
                              className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                            >
                              <option value="Dijemput Kurir">Dijemput Kurir</option>
                              <option value="Dalam Perjalanan">Dalam Perjalanan</option>
                              <option value="Tiba di Tujuan">Tiba di Tujuan</option>
                            </select>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={resiNote}
                          onChange={(e) => setResiNote(e.target.value)}
                          placeholder="Catatan pengiriman (opsional, mis. paket diserahkan ke gerai J&T)"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                        />
                        <button
                          type="submit"
                          disabled={savingResi}
                          className="min-h-[40px] px-4 rounded-xl bg-[#E87932] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#CC6322] disabled:opacity-60"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{savingResi ? 'Menyimpan...' : 'Simpan Resi & Beri Tahu Pelanggan'}</span>
                        </button>
                      </form>
                    )}

                    {/* Cancel Reason Form */}
                    {cancelOrderId === order.id && (
                      <div className="p-3.5 rounded-2xl bg-[#FDECEC] space-y-2.5">
                        <p className="text-xs font-semibold text-[#C53D3D]">Alasan Pembatalan Pesanan</p>
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Tuliskan alasan pembatalan..."
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#F5C2C2] text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmCancel(order)}
                            className="px-4 py-2 rounded-xl bg-[#C53D3D] text-white text-xs font-semibold"
                          >
                            Konfirmasi Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => { setCancelOrderId(null); setCancelReason(''); }}
                            className="px-4 py-2 rounded-xl bg-white text-xs font-medium text-[#5A4941]"
                          >
                            Kembali
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Status History Timeline */}
                    <div className="pt-2 border-t border-[#EFE3D8]">
                      <p className="text-xs font-semibold text-[#352A25] mb-2.5">Riwayat Status Pesanan</p>
                      <div className="space-y-2">
                        {order.statusHistory.map((h, idx) => (
                          <div key={`${h.timestamp}-${idx}`} className="flex items-start justify-between gap-3 text-xs">
                            <div>
                              <span className="font-semibold text-[#352A25]">{h.status}</span>
                              <span className="text-[#7C6A60]"> — {h.note} ({h.actorName})</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#7C6A60] shrink-0">
                              {formatDateTime(h.timestamp)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
