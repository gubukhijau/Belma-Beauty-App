export type UserRole = 'developer' | 'owner' | 'admin' | 'reseller' | 'customer';

export type OrderStatus =
  | 'Pending'
  | 'Menunggu Pembayaran'
  | 'Pembayaran Diverifikasi'
  | 'Diproses'
  | 'Dikemas'
  | 'Dikirim'
  | 'Selesai'
  | 'Dibatalkan';

export type PaymentStatus =
  | 'Belum Dibayar'
  | 'Menunggu Verifikasi'
  | 'Lunas'
  | 'Ditolak';

export type ShippingStatus =
  | 'Belum Dikirim'
  | 'Dijemput Kurir'
  | 'Dalam Perjalanan'
  | 'Tiba di Tujuan';

export type PermissionKey =
  | 'manage_system'
  | 'manage_users'
  | 'manage_roles'
  | 'view_finance'
  | 'manage_expenses'
  | 'manage_products'
  | 'manage_categories'
  | 'manage_orders'
  | 'manage_shipments'
  | 'manage_chat'
  | 'approve_resellers'
  | 'view_reports'
  | 'manage_cms'
  | 'reseller_pricing';

export interface RolePermissionConfig {
  role: UserRole;
  label: string;
  description: string;
  permissions: Record<PermissionKey, boolean>;
}

export interface UserAddress {
  recipientName: string;
  whatsapp: string;
  street: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  role: UserRole;
  status: 'active' | 'inactive';
  photoURL?: string;
  address: UserAddress;
  resellerStoreName?: string;
  resellerSince?: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: 'Sparkles' | 'Droplets' | 'Sun' | 'Heart' | 'Flower2' | 'Gift';
  description: string;
  active: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  description: string;
  keyIngredients: string;
  volume: string;
  images: string[];
  normalPrice: number;
  resellerPrice: number;
  discountPrice?: number;
  costPrice: number; // Modal produk for Owner/Developer profit calculation
  stock: number;
  status: 'active' | 'inactive';
  isFeatured: boolean;
  isNewest: boolean;
  rating: number;
  soldCount: number;
  whatsappUrl?: string;
  tiktokShopUrl?: string;
  shopeeUrl?: string;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  discountLabel?: string;
  targetCategoryId?: string;
  image: string;
  type: 'hero' | 'special';
  active: boolean;
  sortOrder: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number; // Effective price charged at checkout
  normalPriceSnapshot: number;
  resellerPriceSnapshot: number;
  costPriceSnapshot: number;
  priceTier: 'normal' | 'reseller';
  subtotal: number;
}

export interface OrderStatusLog {
  status: OrderStatus;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  note: string;
}

export interface ShipmentLog {
  status: ShippingStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string; // Format: ORD-YYYYMMDD-XXXX
  userId: string;
  customerName: string;
  customerRole: UserRole;
  whatsapp: string;
  address: UserAddress;
  notes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  paymentProofImage?: string;
  paymentVerifiedAt?: string;
  status: OrderStatus;
  cancelReason?: string;
  courierName: string;
  courierService: string;
  trackingNumber?: string;
  shippingStatus: ShippingStatus;
  shipmentHistory: ShipmentLog[];
  handledByAdminId?: string;
  handledByAdminName?: string;
  statusHistory: OrderStatusLog[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  participantId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  imageUrl?: string;
  productId?: string;
  createdAt: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantRole: UserRole;
  participantWhatsapp: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadForAdmin: number;
  unreadForParticipant: number;
}

export interface ResellerApplication {
  id: string;
  userId: string;
  userName: string;
  email: string;
  whatsapp: string;
  storeName: string;
  city: string;
  salesChannel: string;
  experienceNote: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  rejectReason?: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'Operasional'
  | 'Pemasaran'
  | 'Kemasan & Logistik'
  | 'Gaji & Komisi'
  | 'Restock Bahan'
  | 'Lainnya';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  amount: number;
  description: string;
  receiptImage?: string;
  createdBy: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  target: string; // userId or 'role:admin' | 'role:owner' | 'role:developer' | 'all'
  title: string;
  message: string;
  type: 'order' | 'payment' | 'shipment' | 'chat' | 'reseller' | 'stock' | 'system';
  route?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  module: string;
  details: string;
  timestamp: string;
}

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  userName: string;
  email: string;
  role: UserRole;
  device: string;
  status: 'Berhasil' | 'Gagal';
  timestamp: string;
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
  active: boolean;
}

export interface CourierConfig {
  id: string;
  name: string;
  service: string;
  rate: number;
  etaDays: string;
  active: boolean;
}

export interface CmsSettings {
  storeName: string;
  logoUrl?: string;
  loginImageUrl?: string;
  loginTitle?: string;
  loginDescription?: string;
  tagline: string;
  heroHeading: string;
  storeInfo: string;
  address: string;
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
  website: string;
  lowStockThreshold: number;
  paymentMethods: PaymentMethodConfig[];
  couriers: CourierConfig[];
  returnPolicy: string;
  termsAndConditions: string;
  privacyPolicy: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface CommerceDatabase {
  users: User[];
  roles: RolePermissionConfig[];
  categories: Category[];
  products: Product[];
  banners: Banner[];
  carts: Record<string, CartItem[]>;
  wishlists: Record<string, string[]>;
  orders: Order[];
  conversations: Conversation[];
  messages: ChatMessage[];
  resellerApplications: ResellerApplication[];
  expenses: Expense[];
  notifications: AppNotification[];
  activityLogs: ActivityLog[];
  loginHistory: LoginHistoryEntry[];
  settings: CmsSettings;
}
