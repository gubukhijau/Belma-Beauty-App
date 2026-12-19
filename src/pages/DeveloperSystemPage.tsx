import React, { useState } from 'react';
import {
  Download,
  Upload,
  Send,
  Database,
  Sparkles,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PermissionKey, UserRole } from '../types/commerce';
import { formatDateTime, getRoleLabel } from '../utils/format';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../lib/firebase';

const PERMISSION_LABELS: { key: PermissionKey; label: string }[] = [
  { key: 'manage_products', label: 'Produk' },
  { key: 'manage_orders', label: 'Order' },
  { key: 'manage_shipments', label: 'Resi' },
  { key: 'manage_chat', label: 'Chat' },
  { key: 'approve_resellers', label: 'Reseller' },
  { key: 'view_finance', label: 'Keuangan' },
  { key: 'manage_cms', label: 'CMS' },
  { key: 'manage_users', label: 'Users' },
];

export const DeveloperSystemPage: React.FC = () => {
  const {
    db,
    currentUser,
    toggleUserStatus,
    updateUserRole,
    updateRolePermission,
    broadcastNotification,
    exportDatabaseBackup,
    restoreDatabaseBackup,
    seedStarterCatalog,
  } = useStore();

  const [tab, setTab] = useState<'users' | 'rbac' | 'logs' | 'backup'>('users');
  const [seeding, setSeeding] = useState(false);

  // Broadcast notification
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifTarget, setNotifTarget] = useState('all');

  const handleDownloadBackup = () => {
    const json = exportDatabaseBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumina-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await restoreDatabaseBackup(String(reader.result));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMsg.trim()) return;
    await broadcastNotification(notifTitle, notifMsg, notifTarget);
    setNotifTitle('');
    setNotifMsg('');
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedStarterCatalog();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#7C6A60]">Super Admin · Akses Sistem Tertinggi</p>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25] mt-0.5">
          Pengguna, Hak Akses &amp; Sistem Cloud
        </h1>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {([
          ['users', `Akun Pengguna (${db.users.length})`],
          ['rbac', 'Matriks Hak Akses'],
          ['logs', 'Log Aktivitas & Login'],
          ['backup', 'Cloud Firestore & Backup'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap min-h-[40px] ${
              tab === key
                ? 'bg-[#352A25] text-[#FFFCF9]'
                : 'bg-[#FFF8F2] border border-[#EFE3D8] text-[#5A4941]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 flex items-start gap-3">
            <Users className="w-5 h-5 text-[#E87932] shrink-0 mt-0.5" />
            <div className="text-xs text-[#5A4941] leading-relaxed">
              <p className="font-semibold text-[#352A25]">Manajemen Akun Berbasis Google Sign-In</p>
              <p className="mt-1">
                Setiap pengguna baru ( calon Owner, Admin, Reseller, atau Pelanggan ) cukup masuk menggunakan akun Google mereka terlebih dahulu. Setelah muncul di daftar di bawah, Anda dapat mempromosikan role atau menonaktifkan akun secara langsung.
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                    <th className="py-3 px-4 font-medium">Pengguna</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                  {db.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#352A25]">{u.name}</p>
                        <p className="text-[11px] text-[#7C6A60]">
                          {u.email}
                          {u.whatsapp ? ` · ${u.whatsapp}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          disabled={u.id === currentUser?.id}
                          onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#FFF8F2] border border-[#E7D6C8] text-xs"
                        >
                          <option value="developer">Developer</option>
                          <option value="owner">Owner</option>
                          <option value="admin">Admin</option>
                          <option value="reseller">Reseller</option>
                          <option value="customer">Pelanggan</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <span className={u.status === 'active' ? 'text-[#2F7D57] font-semibold' : 'text-[#C53D3D] font-semibold'}>
                          {u.status === 'active' ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.id !== currentUser?.id && (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u.id)}
                            className="px-3 py-1.5 rounded-lg border border-[#E7D6C8] bg-[#FFF8F2] text-xs font-medium hover:bg-[#F8E5D9]"
                          >
                            {u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                  <th className="py-3 px-4 font-medium">Role</th>
                  {PERMISSION_LABELS.map((p) => (
                    <th key={p.key} className="py-3 px-3 font-medium text-center">{p.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                {db.roles.map((r) => (
                  <tr key={r.role}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#352A25]">{getRoleLabel(r.role)}</p>
                      <p className="text-[11px] text-[#7C6A60] max-w-[220px]">{r.description}</p>
                    </td>
                    {PERMISSION_LABELS.map((p) => (
                      <td key={p.key} className="py-3.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={r.permissions[p.key]}
                          disabled={r.role === 'developer'}
                          onChange={(e) => updateRolePermission(r.role, p.key, e.target.checked)}
                          className="w-4 h-4 accent-[#E87932] cursor-pointer disabled:opacity-50"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
            <div className="p-4 border-b border-[#EFE3D8]">
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Log Aktivitas ({db.activityLogs.length})
              </h2>
            </div>
            <div className="divide-y divide-[#EFE3D8] bg-[#FFFCF9] max-h-[420px] overflow-y-auto">
              {db.activityLogs.map((log) => (
                <div key={log.id} className="p-3.5 text-xs">
                  <p className="font-semibold text-[#352A25]">
                    {log.action} · <span className="font-normal text-[#7C6A60]">{log.module}</span>
                  </p>
                  <p className="text-[#5A4941] mt-0.5">{log.details}</p>
                  <p className="text-[11px] text-[#7C6A60] mt-1 font-mono">
                    {log.actorName} ({getRoleLabel(log.actorRole)}) · {formatDateTime(log.timestamp)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
            <div className="p-4 border-b border-[#EFE3D8]">
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Histori Login ({db.loginHistory.length})
              </h2>
            </div>
            <div className="divide-y divide-[#EFE3D8] bg-[#FFFCF9] max-h-[420px] overflow-y-auto">
              {db.loginHistory.map((h) => (
                <div key={h.id} className="p-3.5 text-xs flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#352A25] truncate">
                      {h.userName} · {getRoleLabel(h.role)}
                    </p>
                    <p className="text-[11px] text-[#7C6A60] truncate">
                      {h.email} · {h.device}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={h.status === 'Berhasil' ? 'text-[#2F7D57] font-semibold' : 'text-[#C53D3D] font-semibold'}>
                      {h.status}
                    </p>
                    <p className="text-[10px] font-mono text-[#7C6A60]">{formatDateTime(h.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'backup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#E87932]" />
              <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
                Koneksi Cloud Firestore &amp; Backup
              </h2>
            </div>
            <div className="rounded-2xl bg-[#FFFCF9] border border-[#EFE3D8] p-3.5 text-xs space-y-1.5">
              <p className="text-[#7C6A60]">
                Project ID: <span className="font-mono font-semibold text-[#352A25]">{FIREBASE_PROJECT_ID}</span>
              </p>
              <p className="text-[#7C6A60] break-all">
                Database ID: <span className="font-mono font-semibold text-[#352A25]">{FIRESTORE_DATABASE_ID}</span>
              </p>
              <p className="text-[11px] text-[#5A4941] pt-1">
                Untuk deployment Vercel, salin nilai <span className="font-mono">VITE_FIREBASE_*</span> dari <span className="font-mono">firebase-applet-config.json</span> ke Environment Variables proyek Vercel Anda.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleSeedCatalog}
                disabled={seeding}
                className="min-h-[44px] px-4 rounded-xl bg-[#E87932] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#CC6322] disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{seeding ? 'Menginisialisasi...' : 'Inisialisasi Katalog Awal ke Firestore'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="min-h-[44px] px-4 rounded-xl bg-[#352A25] text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Backup JSON</span>
              </button>
              <label className="min-h-[44px] px-4 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-[#352A25] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 text-[#E87932]" />
                <span>Pulihkan JSON</span>
                <input type="file" accept="application/json" onChange={handleRestoreUpload} className="hidden" />
              </label>
            </div>
          </div>

          <form
            onSubmit={handleSendBroadcast}
            className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3.5"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              Kirim Notifikasi Sistem
            </h2>
            <select
              value={notifTarget}
              onChange={(e) => setNotifTarget(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
            >
              <option value="all">Semua Pengguna</option>
              <option value="role:admin">Semua Admin</option>
              <option value="role:owner">Owner</option>
              <option value="role:reseller">Semua Reseller</option>
            </select>
            <input
              type="text"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="Judul pengumuman *"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
              required
            />
            <textarea
              rows={2}
              value={notifMsg}
              onChange={(e) => setNotifMsg(e.target.value)}
              placeholder="Isi pesan notifikasi..."
              className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
              required
            />
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Notifikasi</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
