import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, Truck, CreditCard, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { formatIDR } from '../utils/format';
import { UserAddress } from '../types/commerce';

export const CartCheckoutPage: React.FC = () => {
  const {
    db,
    currentUser,
    cartItems,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useStore();
  const navigate = useNavigate();

  const activeCouriers = db.settings.couriers.filter((c) => c.active);
  const activePayments = db.settings.paymentMethods.filter((p) => p.active);

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [createdOrderNo, setCreatedOrderNo] = useState<string>('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [address, setAddress] = useState<UserAddress>(
    currentUser?.address ?? {
      recipientName: currentUser?.name ?? '',
      whatsapp: currentUser?.whatsapp ?? '',
      street: '',
      province: '',
      city: '',
      district: '',
      postalCode: '',
    }
  );
  const [notes, setNotes] = useState('');
  const [courierId, setCourierId] = useState(activeCouriers[0]?.id ?? '');
  const [paymentMethodId, setPaymentMethodId] = useState(activePayments[0]?.id ?? '');

  const selectedCourier = activeCouriers.find((c) => c.id === courierId) ?? activeCouriers[0];
  const selectedPayment = activePayments.find((p) => p.id === paymentMethodId) ?? activePayments[0];
  const shippingCost = selectedCourier?.rate ?? 0;
  const grandTotal = cartSubtotal + shippingCost;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (
      !address.recipientName.trim() ||
      !address.whatsapp.trim() ||
      !address.street.trim() ||
      !address.province.trim() ||
      !address.city.trim() ||
      !address.district.trim() ||
      !address.postalCode.trim()
    ) {
      setError('Mohon lengkapi seluruh informasi penerima dan alamat pengiriman.');
      return;
    }

    if (!selectedCourier || !selectedPayment) {
      setError('Ekspedisi atau metode pembayaran belum tersedia.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await placeOrder({
        address,
        notes,
        courierId: selectedCourier.id,
        paymentMethodId: selectedPayment.id,
      });
      if (!res.ok) {
        setError(res.error || 'Gagal memproses pesanan.');
        return;
      }
      setCreatedOrderNo(res.order?.orderNumber ?? '');
      setStep('done');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'done') {
    return (
      <div className="max-w-lg mx-auto rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#E9F6EF] text-[#2F7D57] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-editorial text-2xl font-semibold text-[#352A25]">
          Pesanan Berhasil Dibuat
        </h1>
        <p className="text-sm text-[#5A4941]">
          Nomor pesanan Anda{' '}
          <span className="font-mono font-semibold text-[#352A25]">{createdOrderNo}</span> telah tercatat dengan harga terkunci.
        </p>
        {selectedPayment && (
          <div className="rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] p-4 text-left text-xs space-y-1">
            <p className="font-semibold text-[#352A25]">{selectedPayment.name}</p>
            <p className="font-mono text-sm text-[#E87932] font-semibold">
              {selectedPayment.accountNumber}
            </p>
            <p className="text-[#7C6A60]">a.n. {selectedPayment.accountHolder}</p>
            <p className="text-[#5A4941] pt-1">{selectedPayment.instructions}</p>
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="flex-1 min-h-[46px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
          >
            Lihat &amp; Konfirmasi Pesanan
          </button>
          <Link
            to="/"
            className="flex-1 min-h-[46px] rounded-xl border border-[#E7D6C8] bg-[#FFFCF9] text-[#352A25] text-sm font-medium inline-flex items-center justify-center"
          >
            Belanja Lagi
          </Link>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-12 text-center">
        <ShoppingBag className="w-8 h-8 text-[#E87932] mx-auto mb-3" />
        <h1 className="font-editorial text-xl font-semibold text-[#352A25]">
          Keranjang Belanja Masih Kosong
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Tambahkan produk skincare pilihan Anda untuk memulai checkout.
        </p>
        <Link
          to="/catalog"
          className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-[#E87932] text-white text-sm font-semibold"
        >
          Mulai Belanja
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
            {step === 'cart' ? 'Keranjang Belanja' : 'Checkout Pesanan'}
          </h1>
          <p className="text-xs text-[#7C6A60] mt-1">
            {currentUser?.role === 'reseller'
              ? 'Tarif Reseller Resmi diterapkan otomatis dan disimpan sebagai snapshot transaksi'
              : 'Periksa kembali item pesanan dan detail alamat pengiriman Anda'}
          </p>
        </div>
        {step === 'checkout' && (
          <button
            type="button"
            onClick={() => setStep('cart')}
            className="text-xs font-medium text-[#E87932] hover:underline"
          >
            Ubah Keranjang
          </button>
        )}
      </div>

      {step === 'cart' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-3">
            {cartItems.map(({ product, quantity, unitPrice, tier }) => (
              <div
                key={product.id}
                className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-3.5 flex gap-3.5 items-center"
              >
                <Link
                  to={`/product/${product.id}`}
                  className="w-20 h-20 rounded-xl overflow-hidden bg-[#F8E5D9]/50 shrink-0"
                >
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/product/${product.id}`}
                    className="text-sm font-semibold text-[#352A25] line-clamp-1 hover:text-[#E87932]"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-[#7C6A60] mt-0.5 font-mono tabular-nums">
                    {formatIDR(unitPrice)} {tier === 'reseller' ? '· Harga Reseller' : ''}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-xl border border-[#E7D6C8] bg-[#FFFCF9]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity - 1)}
                        className="w-9 h-9 flex items-center justify-center text-[#352A25]"
                        aria-label="Kurangi"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-xs font-semibold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(product.id, quantity + 1)}
                        className="w-9 h-9 flex items-center justify-center text-[#352A25]"
                        aria-label="Tambah"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[#7C6A60] hover:text-[#C53D3D]"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Ringkasan Belanja
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[#5A4941]">
                <span>Subtotal Produk</span>
                <span className="font-mono font-semibold text-[#352A25] tabular-nums">
                  {formatIDR(cartSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5A4941]">
                <span>Estimasi Ongkos Kirim</span>
                <span className="font-mono text-[#7C6A60] tabular-nums">
                  {formatIDR(shippingCost)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#EFE3D8] flex justify-between text-base font-semibold text-[#352A25]">
                <span>Total Sementara</span>
                <span className="font-mono text-[#E87932] tabular-nums">
                  {formatIDR(grandTotal)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep('checkout')}
              className="w-full min-h-[48px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] transition"
            >
              Lanjut ke Checkout
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 space-y-5">
            {/* Shipping Form */}
            <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4">
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Alamat Pengiriman
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Nama Penerima *</label>
                  <input
                    type="text"
                    value={address.recipientName}
                    onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Nomor WhatsApp *</label>
                  <input
                    type="tel"
                    value={address.whatsapp}
                    onChange={(e) => setAddress({ ...address, whatsapp: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Alamat Lengkap *</label>
                <textarea
                  rows={2}
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                  className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Provinsi *</label>
                  <input
                    type="text"
                    value={address.province}
                    onChange={(e) => setAddress({ ...address, province: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Kota / Kabupaten *</label>
                  <input
                    type="text"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Kecamatan *</label>
                  <input
                    type="text"
                    value={address.district}
                    onChange={(e) => setAddress({ ...address, district: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4941] mb-1">Kode Pos *</label>
                  <input
                    type="text"
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Catatan Pesanan (Opsional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Bungkus kado / kirim sore"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                />
              </div>
            </div>

            {/* Courier Picker */}
            <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#E87932]" />
                <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Pilih Ekspedisi</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeCouriers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCourierId(c.id)}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      courierId === c.id
                        ? 'border-[#E87932] bg-[#F8E5D9]/55'
                        : 'border-[#EFE3D8] bg-[#FFFCF9] hover:border-[#D8C1B0]'
                    }`}
                  >
                    <div className="flex justify-between items-center text-sm font-semibold text-[#352A25]">
                      <span>{c.name} {c.service}</span>
                      <span className="font-mono tabular-nums">{formatIDR(c.rate)}</span>
                    </div>
                    <p className="text-xs text-[#7C6A60] mt-0.5">Estimasi {c.etaDays}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Picker */}
            <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#E87932]" />
                <h2 className="font-editorial text-lg font-semibold text-[#352A25]">Metode Pembayaran</h2>
              </div>
              <div className="space-y-2">
                {activePayments.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethodId(pm.id)}
                    className={`w-full p-3.5 rounded-2xl border text-left transition ${
                      paymentMethodId === pm.id
                        ? 'border-[#E87932] bg-[#F8E5D9]/55'
                        : 'border-[#EFE3D8] bg-[#FFFCF9] hover:border-[#D8C1B0]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#352A25]">{pm.name}</p>
                    <p className="text-xs text-[#7C6A60] mt-0.5">
                      {pm.accountNumber} · {pm.accountHolder}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4">
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Ringkasan Checkout ({cartItems.length} item)
            </h2>
            <div className="divide-y divide-[#EFE3D8]">
              {cartItems.map(({ product, quantity, unitPrice }) => (
                <div key={product.id} className="py-2.5 flex justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-[#352A25] truncate">{product.name}</p>
                    <p className="text-[#7C6A60] tabular-nums">
                      {quantity} × {formatIDR(unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#352A25] shrink-0 tabular-nums">
                    {formatIDR(unitPrice * quantity)}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#EFE3D8] space-y-2 text-sm">
              <div className="flex justify-between text-[#5A4941]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatIDR(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5A4941]">
                <span>Ongkos Kirim ({selectedCourier?.name})</span>
                <span className="font-mono tabular-nums">{formatIDR(shippingCost)}</span>
              </div>
              <div className="pt-2 border-t border-[#EFE3D8] flex justify-between text-base font-bold text-[#352A25]">
                <span>Total Bayar</span>
                <span className="font-mono text-[#E87932] tabular-nums">{formatIDR(grandTotal)}</span>
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#C53D3D] bg-[#FDECEC] p-3 rounded-xl font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322] active:scale-[0.99] transition disabled:opacity-60"
            >
              {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
