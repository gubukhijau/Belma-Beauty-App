import { OrderStatus, Product, UserRole } from '../types/commerce';

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'developer':
      return 'Developer';
    case 'owner':
      return 'Owner';
    case 'admin':
      return 'Admin';
    case 'reseller':
      return 'Reseller';
    case 'customer':
      return 'Pelanggan';
  }
}

export function getEffectivePrice(product: Product, role?: UserRole | null): {
  price: number;
  originalPrice?: number;
  tier: 'normal' | 'reseller';
} {
  if (role === 'reseller') {
    return {
      price: product.resellerPrice,
      originalPrice: product.normalPrice,
      tier: 'reseller',
    };
  }
  if (product.discountPrice && product.discountPrice < product.normalPrice) {
    return {
      price: product.discountPrice,
      originalPrice: product.normalPrice,
      tier: 'normal',
    };
  }
  return {
    price: product.normalPrice,
    tier: 'normal',
  };
}

export function getOrderStatusStyle(status: OrderStatus): {
  textColor: string;
  bgColor: string;
} {
  switch (status) {
    case 'Selesai':
      return { textColor: 'text-[#2F7D57]', bgColor: 'bg-[#E9F6EF]' };
    case 'Dibatalkan':
      return { textColor: 'text-[#C53D3D]', bgColor: 'bg-[#FDECEC]' };
    case 'Dikirim':
    case 'Pembayaran Diverifikasi':
      return { textColor: 'text-[#9A5320]', bgColor: 'bg-[#F8E5D9]' };
    case 'Diproses':
    case 'Dikemas':
      return { textColor: 'text-[#6E492D]', bgColor: 'bg-[#FFF3E6]' };
    default:
      return { textColor: 'text-[#7C6A60]', bgColor: 'bg-[#F5ECE4]' };
  }
}

export function generateOrderNumber(existingOrderNumbers: string[]): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const prefix = `ORD-${y}${m}${d}-`;
  const todaySeqs = existingOrderNumbers
    .filter((code) => code.startsWith(prefix))
    .map((code) => parseInt(code.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n));
  const next = todaySeqs.length > 0 ? Math.max(...todaySeqs) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function readFileAsDataURL(
  file: File,
  maxDimension = 720,
  quality = 0.72,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result);
      if (!file.type.startsWith('image/')) {
        resolve(rawUrl);
        return;
      }
      if (preserveTransparency && file.type === 'image/svg+xml' && rawUrl.length <= 120000) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        if (preserveTransparency && (file.type === 'image/png' || file.type === 'image/webp')) {
          const png = canvas.toDataURL('image/png');
          if (png.length <= 340000) {
            resolve(png);
            return;
          }
        }
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed.length <= 340000 ? compressed : canvas.toDataURL('image/jpeg', 0.45));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
}
