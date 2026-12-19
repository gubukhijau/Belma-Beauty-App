import React, { useState } from 'react';
import { CheckCircle2, XCircle, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateTime, formatIDR } from '../utils/format';

export const ResellerApprovalsPage: React.FC = () => {
  const { db, reviewResellerApplication } = useStore();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const activeResellers = db.users.filter((u) => u.role === 'reseller');

  return (
    <div className="space-y-7">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          Manajemen &amp; Persetujuan Reseller
        </h1>
        <p className="text-sm text-[#7C6A60] mt-1">
          Tinjau permohonan akun reseller baru. Persetujuan akan otomatis mengaktifkan role dan harga khusus reseller.
        </p>
      </div>

      {/* Applications List */}
      <section className="space-y-3.5">
        <h2 className="font-editorial text-xl font-semibold text-[#352A25]">
          Permohonan Pendaftaran ({db.resellerApplications.length})
        </h2>
        {db.resellerApplications.length === 0 ? (
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-8 text-center text-sm text-[#7C6A60]">
            Belum ada permohonan reseller.
          </div>
        ) : (
          db.resellerApplications.map((app) => (
            <div
              key={app.id}
              className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#7C6A60]">
                    {formatDateTime(app.createdAt)} ·{' '}
                    <span
                      className={
                        app.status === 'approved'
                          ? 'text-[#2F7D57] font-semibold'
                          : app.status === 'rejected'
                          ? 'text-[#C53D3D] font-semibold'
                          : 'text-[#E87932] font-semibold'
                      }
                    >
                      {app.status === 'pending'
                        ? 'Menunggu Persetujuan'
                        : app.status === 'approved'
                        ? 'Disetujui'
                        : 'Ditolak'}
                    </span>
                  </p>
                  <h3 className="text-base font-semibold text-[#352A25] mt-1">
                    {app.userName} — {app.storeName}
                  </h3>
                  <p className="text-xs text-[#5A4941] mt-0.5">
                    {app.city} · WA {app.whatsapp} · {app.email}
                  </p>
                  <p className="text-xs text-[#7C6A60] mt-1">
                    Kanal Penjualan: {app.salesChannel}
                  </p>
                  <p className="text-xs text-[#5A4941] mt-1.5 leading-relaxed">
                    {app.experienceNote}
                  </p>
                </div>

                {app.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => reviewResellerApplication(app.id, 'approved')}
                      className="min-h-[42px] px-4 rounded-xl bg-[#2F7D57] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Setujui</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectId(app.id)}
                      className="min-h-[42px] px-4 rounded-xl bg-[#FDECEC] text-[#C53D3D] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                  </div>
                )}
              </div>

              {rejectId === app.id && (
                <div className="p-3.5 rounded-2xl bg-[#FDECEC] space-y-2.5">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Masukkan alasan penolakan..."
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#F5C2C2] text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        reviewResellerApplication(app.id, 'rejected', rejectReason);
                        setRejectId(null);
                        setRejectReason('');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#C53D3D] text-white text-xs font-semibold"
                    >
                      Konfirmasi Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRejectId(null); setRejectReason(''); }}
                      className="px-4 py-2 rounded-xl bg-white text-xs text-[#5A4941]"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </section>

      {/* Active Reseller Performance Table */}
      <section className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
        <div className="p-5 border-b border-[#EFE3D8] flex items-center gap-2">
          <Users className="w-4 h-4 text-[#E87932]" />
          <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
            Daftar Reseller Aktif &amp; Performa ({activeResellers.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                <th className="py-3 px-4 font-medium">Nama &amp; Toko</th>
                <th className="py-3 px-4 font-medium">Kontak</th>
                <th className="py-3 px-4 font-medium text-right">Order Valid</th>
                <th className="py-3 px-4 font-medium text-right">Total Transaksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
              {activeResellers.map((res) => {
                const orders = db.orders.filter(
                  (o) => o.userId === res.id && o.status !== 'Dibatalkan'
                );
                const total = orders.reduce((s, o) => s + o.totalAmount, 0);
                return (
                  <tr key={res.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#352A25]">{res.name}</p>
                      <p className="text-[11px] text-[#7C6A60]">{res.resellerStoreName || 'Reseller Resmi'}</p>
                    </td>
                    <td className="py-3 px-4 text-[#5A4941]">
                      {res.whatsapp} · {res.address.city || 'Indonesia'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{orders.length}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#352A25] tabular-nums">
                      {formatIDR(total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
