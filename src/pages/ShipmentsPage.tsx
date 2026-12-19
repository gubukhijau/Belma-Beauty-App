import React, { useState } from 'react';
import { Truck, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, ShippingStatus } from '../types/commerce';
import { formatDateTime } from '../utils/format';

const SHIPPING_STATUSES: ShippingStatus[] = [
  'Belum Dikirim',
  'Dijemput Kurir',
  'Dalam Perjalanan',
  'Tiba di Tujuan',
];

export const ShipmentsPage: React.FC = () => {
  const { db, updateShipment } = useStore();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingStatus, setShippingStatus] = useState<ShippingStatus>('Dijemput Kurir');
  const [note, setNote] = useState('');

  const shippableOrders = db.orders.filter((o) => o.status !== 'Dibatalkan');

  const openShipmentEditor = (order: Order) => {
    setSelectedOrder(order);
    setCourierName(order.courierName);
    setTrackingNumber(order.trackingNumber ?? '');
    setShippingStatus(order.shippingStatus === 'Belum Dikirim' ? 'Dijemput Kurir' : order.shippingStatus);
    setNote('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !trackingNumber.trim()) return;
    updateShipment(selectedOrder.id, courierName, trackingNumber, shippingStatus, note);
    setSelectedOrder(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          Manajemen Pengiriman &amp; Resi
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Pilih ekspedisi, input atau perbarui nomor resi, dan kirim notifikasi pelacakan otomatis kepada pelanggan.
        </p>
      </div>

      {selectedOrder && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-[#FFF8F2] border border-[#E87932] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#7C6A60]">Update Pengiriman</p>
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                {selectedOrder.orderNumber} · {selectedOrder.customerName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="text-xs font-medium text-[#7C6A60] hover:text-[#352A25]"
            >
              Tutup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Ekspedisi</label>
              <select
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              >
                {db.settings.couriers.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nomor Resi *</label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Contoh: JNE20261219001"
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Status Pengiriman</label>
              <select
                value={shippingStatus}
                onChange={(e) => setShippingStatus(e.target.value as ShippingStatus)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              >
                {SHIPPING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4941] mb-1">Catatan Pengiriman</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Paket telah diserahkan ke gerai ekspedisi Kemang"
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
            />
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#E87932] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#CC6322]"
          >
            <Send className="w-4 h-4" />
            <span>Simpan Resi &amp; Kirim Notifikasi Pelanggan</span>
          </button>
        </form>
      )}

      <div className="space-y-3.5">
        {shippableOrders.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <Truck className="w-4 h-4 text-[#E87932] shrink-0" />
                <span className="font-mono font-semibold text-[#352A25]">{o.orderNumber}</span>
                <span className="text-[#7C6A60]">· {o.customerName}</span>
              </div>
              <p className="text-xs text-[#5A4941]">
                {o.courierName} ({o.courierService}) · Status: <strong>{o.shippingStatus}</strong>
              </p>
              <p className="text-xs text-[#7C6A60]">
                {o.trackingNumber ? (
                  <>
                    Resi: <span className="font-mono font-semibold text-[#352A25]">{o.trackingNumber}</span>
                  </>
                ) : (
                  'Nomor resi belum diinput'
                )}
                {' · '}
                {o.address.city}, {o.address.province}
              </p>
              {o.shipmentHistory.length > 0 && (
                <p className="text-[11px] text-[#7C6A60]">
                  Terakhir: {o.shipmentHistory[o.shipmentHistory.length - 1].note} ({formatDateTime(o.shipmentHistory[o.shipmentHistory.length - 1].timestamp)})
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => openShipmentEditor(o)}
              className="min-h-[42px] px-4 rounded-xl bg-[#352A25] text-[#FFFCF9] text-xs font-semibold hover:bg-[#4B3C35] shrink-0"
            >
              {o.trackingNumber ? 'Ubah Resi / Status' : 'Input Resi'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
