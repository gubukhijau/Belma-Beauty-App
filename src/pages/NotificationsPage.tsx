import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateTime } from '../utils/format';

export const NotificationsPage: React.FC = () => {
  const { myNotifications, markNotificationRead, markAllNotificationsRead } = useStore();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
            Notifikasi
          </h1>
          <p className="text-sm text-[#7C6A60] mt-1">
            Pembaruan pesanan, pengiriman, percakapan, reseller, dan sistem.
          </p>
        </div>
        {myNotifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF8F2] border border-[#EFE3D8] text-xs font-medium text-[#352A25] hover:bg-[#F8E5D9] min-h-[40px]"
          >
            <CheckCheck className="w-4 h-4 text-[#E87932]" />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
      </div>

      {myNotifications.length === 0 ? (
        <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-12 text-center">
          <Bell className="w-8 h-8 text-[#E87932] mx-auto mb-3" />
          <p className="font-editorial text-lg font-semibold text-[#352A25]">
            Belum ada notifikasi baru
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#EFE3D8] rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
          {myNotifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                if (n.route) navigate(n.route);
              }}
              className={`w-full text-left p-4 md:p-5 flex items-start justify-between gap-4 transition hover:bg-[#F8E5D9]/45 ${
                n.isRead ? 'bg-[#FFFCF9]' : 'bg-[#FFF8F2]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs text-[#7C6A60]">
                  {n.type.toUpperCase()} · {formatDateTime(n.createdAt)}
                  {!n.isRead ? ' · Belum dibaca' : ''}
                </p>
                <p className="text-sm font-semibold text-[#352A25] mt-1">{n.title}</p>
                <p className="text-xs text-[#5A4941] mt-0.5 leading-relaxed">{n.message}</p>
              </div>
              {!n.isRead && (
                <span className="text-[11px] font-semibold text-[#E87932] shrink-0">Baru</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
