import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_DEVELOPER_EMAIL,
  db as firestore,
  googleProvider,
  handleFirestoreError,
  isQuotaError,
  OperationType,
} from '../lib/firebase';
import {
  ActivityLog,
  AppNotification,
  Banner,
  CartItem,
  Category,
  ChatMessage,
  CmsSettings,
  CommerceDatabase,
  Conversation,
  Expense,
  Order,
  OrderItemSnapshot,
  OrderStatus,
  PermissionKey,
  Product,
  ResellerApplication,
  RolePermissionConfig,
  ShippingStatus,
  ToastItem,
  User,
  UserAddress,
  UserRole,
} from '../types/commerce';
import {
  DEFAULT_ROLES,
  DEFAULT_SETTINGS,
  EMPTY_DATABASE,
  getStarterProducts,
  STARTER_BANNERS,
  STARTER_CATEGORIES,
} from '../data/seedData';
import { generateOrderNumber, getEffectivePrice } from '../utils/format';

interface CheckoutPayload {
  address: UserAddress;
  notes: string;
  courierId: string;
  paymentMethodId: string;
}

interface StoreContextValue {
  db: CommerceDatabase;
  currentUser: User | null;
  authReady: boolean;
  loadingData: boolean;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastItem['type'], title: string, description?: string) => void;
  can: (permission: PermissionKey) => boolean;

  // Firebase Auth
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: { name: string; whatsapp: string; address: UserAddress }) => Promise<void>;
  refreshData: () => Promise<void>;

  // Firestore Initialization (Developer / Owner / Admin one-click seed)
  seedStarterCatalog: () => Promise<void>;

  // Cart & Wishlist
  cartItems: { product: Product; quantity: number; unitPrice: number; tier: 'normal' | 'reseller' }[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  // Orders & Shipments
  placeOrder: (payload: CheckoutPayload) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  submitPaymentProof: (orderId: string, proofImage: string) => Promise<void>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, note?: string, cancelReason?: string) => Promise<void>;
  confirmOrderPayment: (orderId: string) => Promise<void>;
  updateShipment: (orderId: string, courierName: string, trackingNumber: string, shippingStatus: ShippingStatus, note: string) => Promise<void>;

  // Products & Categories
  saveProduct: (product: Omit<Product, 'id' | 'createdAt' | 'soldCount' | 'rating'> & { id?: string }) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveCategory: (cat: Omit<Category, 'id'> & { id?: string }) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;

  // Reseller
  submitResellerApplication: (payload: { storeName: string; city: string; salesChannel: string; experienceNote: string }) => Promise<{ ok: boolean; error?: string }>;
  reviewResellerApplication: (appId: string, decision: 'approved' | 'rejected', rejectReason?: string) => Promise<void>;

  // Realtime Chat
  sendChatMessage: (payload: { conversationId?: string; text: string; imageUrl?: string; productId?: string }) => Promise<string | null>;
  markConversationRead: (conversationId: string) => Promise<void>;

  // Finance & Expenses
  addExpense: (payload: Omit<Expense, 'id' | 'createdBy' | 'createdAt'>) => Promise<void>;
  deleteExpense: (expenseId: string) => Promise<void>;

  // Notifications
  myNotifications: AppNotification[];
  unreadNotificationCount: number;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  broadcastNotification: (title: string, message: string, target: string) => Promise<void>;

  // Developer / Users / Roles / CMS
  toggleUserStatus: (userId: string) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole) => Promise<void>;
  updateRolePermission: (role: UserRole, key: PermissionKey, value: boolean) => Promise<void>;
  saveBanner: (banner: Omit<Banner, 'id'> & { id?: string }) => Promise<void>;
  deleteBanner: (bannerId: string) => Promise<void>;
  updateCmsSettings: (settings: CmsSettings) => Promise<void>;
  exportDatabaseBackup: () => string;
  restoreDatabaseBackup: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function cleanUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<CommerceDatabase>(EMPTY_DATABASE);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((type: ToastItem['type'], title: string, description?: string) => {
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const reportError = useCallback(
    (error: unknown, fallbackTitle: string) => {
      if (isQuotaError(error)) {
        pushToast('error', 'Kuota Firestore harian tercapai', 'Kuota akan direset besok pukul 00:00 Pacific.');
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      pushToast('error', fallbackTitle, message.slice(0, 140));
    },
    [pushToast]
  );

  // 1. Load public storefront catalog (bounded getDocs)
  const loadPublicCatalog = useCallback(async () => {
    try {
      const [catSnap, prodSnap, bnrSnap, setSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'categories'), limit(50))),
        getDocs(query(collection(firestore, 'products'), limit(100))),
        getDocs(query(collection(firestore, 'banners'), limit(20))),
        getDoc(doc(firestore, 'settings', 'store')),
      ]);

      const categories = catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
      const products = prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
      const banners = bnrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Banner, 'id'>) }));
      const rawSettings = setSnap.exists() ? (setSnap.data() as CmsSettings) : DEFAULT_SETTINGS;
      const settings: CmsSettings = {
        ...rawSettings,
        paymentMethods: (rawSettings.paymentMethods ?? []).filter(
          (p) => p.id !== 'pm-cod' && !/\bcod\b/i.test(p.name)
        ),
      };

      setDb((prev) => ({ ...prev, categories, products, banners, settings }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'products/categories/banners/settings');
    }
  }, []);

  // 2. Load authenticated user's role-scoped collections from Cloud Firestore
  const loadScopedCollections = useCallback(async (user: User) => {
    const isStaff = ['admin', 'owner', 'developer'].includes(user.role);
    const isOwner = ['owner', 'developer'].includes(user.role);
    const isDev = user.role === 'developer';

    try {
      const [rolesSnap, cartSnap, wishSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'roles'), limit(10))),
        getDoc(doc(firestore, 'carts', user.id)),
        getDoc(doc(firestore, 'wishlists', user.id)),
      ]);

      const roles =
        rolesSnap.docs.length > 0
          ? rolesSnap.docs.map((d) => d.data() as RolePermissionConfig)
          : DEFAULT_ROLES;

      const userCart = cartSnap.exists() ? ((cartSnap.data().items as CartItem[]) ?? []) : [];
      const userWishlist = wishSnap.exists() ? ((wishSnap.data().productIds as string[]) ?? []) : [];

      const ordersQuery = isStaff
        ? query(collection(firestore, 'orders'), limit(150))
        : query(collection(firestore, 'orders'), where('userId', '==', user.id), limit(100));
      const ordersSnap = await getDocs(ordersQuery);
      const orders = ordersSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const appsQuery = isStaff
        ? query(collection(firestore, 'reseller_applications'), limit(100))
        : query(collection(firestore, 'reseller_applications'), where('userId', '==', user.id), limit(20));
      const appsSnap = await getDocs(appsQuery);
      const resellerApplications = appsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ResellerApplication, 'id'>) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      let users: User[] = [user];
      if (isStaff) {
        const usersSnap = await getDocs(query(collection(firestore, 'users'), limit(150)));
        users = usersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<User, 'id'>) }));
      }

      let expenses: Expense[] = [];
      let activityLogs: ActivityLog[] = [];
      if (isOwner) {
        const [expSnap, logSnap] = await Promise.all([
          getDocs(query(collection(firestore, 'expenses'), limit(150))),
          getDocs(query(collection(firestore, 'activity_logs'), limit(100))),
        ]);
        expenses = expSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }))
          .sort((a, b) => b.date.localeCompare(a.date));
        activityLogs = logSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }))
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      }

      let loginHistory: CommerceDatabase['loginHistory'] = [];
      if (isDev) {
        const lgnSnap = await getDocs(query(collection(firestore, 'login_history'), limit(100)));
        loginHistory = lgnSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CommerceDatabase['loginHistory'][number], 'id'>) }))
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      }

      setDb((prev) => ({
        ...prev,
        roles,
        users,
        carts: { ...prev.carts, [user.id]: userCart },
        wishlists: { ...prev.wishlists, [user.id]: userWishlist },
        orders,
        resellerApplications,
        expenses,
        activityLogs,
        loginHistory,
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'scoped-collections');
    }
  }, []);

  const refreshData = useCallback(async () => {
    setLoadingData(true);
    try {
      await loadPublicCatalog();
      if (currentUser) {
        await loadScopedCollections(currentUser);
      }
    } catch (err) {
      reportError(err, 'Gagal menyinkronkan data Cloud Firestore');
    } finally {
      setLoadingData(false);
    }
  }, [loadPublicCatalog, loadScopedCollections, currentUser, reportError]);

  // 3. Auth readiness gate & user profile provisioning in Cloud Firestore
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      setLoadingData(true);

      try {
        await loadPublicCatalog();
      } catch (err) {
        console.error(err);
      }

      if (!fbUser) {
        setCurrentUser(null);
        setDb((prev) => ({
          ...EMPTY_DATABASE,
          categories: prev.categories,
          products: prev.products,
          banners: prev.banners,
          settings: prev.settings,
        }));
        setAuthReady(true);
        setLoadingData(false);
        return;
      }

      const userRef = doc(firestore, 'users', fbUser.uid);
      const nowIso = new Date().toISOString();
      const isBootstrapDev =
        fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAP_DEVELOPER_EMAIL;

      try {
        const snap = await getDoc(userRef);
        let profile: User;

        if (!snap.exists()) {
          const newProfile: Omit<User, 'id'> = {
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna Lumina',
            email: fbUser.email || '',
            whatsapp: '',
            role: isBootstrapDev ? 'developer' : 'customer',
            status: 'active',
            ...(fbUser.photoURL ? { photoURL: fbUser.photoURL } : {}),
            address: {
              recipientName: fbUser.displayName || '',
              whatsapp: '',
              street: '',
              province: '',
              city: '',
              district: '',
              postalCode: '',
            },
            createdAt: nowIso,
            lastLoginAt: nowIso,
          };
          await setDoc(userRef, newProfile);
          profile = { id: fbUser.uid, ...newProfile };
        } else {
          const existingData = snap.data() as Omit<User, 'id'>;
          profile = { id: fbUser.uid, ...existingData, lastLoginAt: nowIso };
          await updateDoc(userRef, {
            lastLoginAt: nowIso,
            ...(fbUser.photoURL ? { photoURL: fbUser.photoURL } : {}),
          });
        }

        // Record login audit (best-effort)
        const loginDocId = `lgn-${Date.now()}-${fbUser.uid.slice(0, 6)}`;
        setDoc(doc(firestore, 'login_history', loginDocId), {
          userId: fbUser.uid,
          userName: profile.name,
          email: profile.email,
          role: profile.role,
          device: /android|iphone|ipad/i.test(navigator.userAgent) ? 'Mobile Browser / PWA' : 'Desktop Web',
          status: 'Berhasil',
          timestamp: nowIso,
        }).catch(() => {});

        if (active) {
          setCurrentUser(profile);
          await loadScopedCollections(profile);
        }
      } catch (err) {
        reportError(err, 'Gagal memuat profil pengguna dari Firestore');
      } finally {
        if (active) {
          setAuthReady(true);
          setLoadingData(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadPublicCatalog, loadScopedCollections, reportError]);

  // 4. Live Firestore listeners (bounded) for Realtime Chat & Notifications when signed in
  useEffect(() => {
    if (!authReady || !currentUser || !firebaseUser) return;
    const isStaff = ['admin', 'owner', 'developer'].includes(currentUser.role);

    const convQuery = isStaff
      ? query(collection(firestore, 'conversations'), limit(50))
      : query(collection(firestore, 'conversations'), where('participantId', '==', currentUser.id), limit(5));

    const msgQuery = isStaff
      ? query(collection(firestore, 'messages'), orderBy('createdAt', 'desc'), limit(150))
      : query(collection(firestore, 'messages'), where('participantId', '==', currentUser.id), limit(150));

    const notifTargets = ['all', currentUser.id];
    if (isStaff) notifTargets.push('role:admin');
    if (['owner', 'developer'].includes(currentUser.role)) notifTargets.push('role:owner');

    const notifQuery = query(
      collection(firestore, 'notifications'),
      where('target', 'in', notifTargets),
      limit(50)
    );

    const unsubConv = onSnapshot(
      convQuery,
      (snap) => {
        const conversations = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Conversation, 'id'>) }))
          .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
        setDb((prev) => ({ ...prev, conversations }));
      },
      (error) => console.error('Conversations listener error:', error)
    );

    const unsubMsg = onSnapshot(
      msgQuery,
      (snap) => {
        const messages = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) }))
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        setDb((prev) => ({ ...prev, messages }));
      },
      (error) => console.error('Messages listener error:', error)
    );

    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        const notifications = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setDb((prev) => ({ ...prev, notifications }));
      },
      (error) => console.error('Notifications listener error:', error)
    );

    return () => {
      unsubConv();
      unsubMsg();
      unsubNotif();
    };
  }, [authReady, currentUser?.id, currentUser?.role, firebaseUser]);

  // Helper: RBAC check
  const can = useCallback(
    (permission: PermissionKey): boolean => {
      if (!currentUser || currentUser.status !== 'active') return false;
      if (currentUser.role === 'developer') return true;
      const roleCfg = db.roles.find((r) => r.role === currentUser.role);
      return Boolean(roleCfg?.permissions[permission]);
    },
    [currentUser, db.roles]
  );

  // Helper: write audit log to Firestore
  const writeActivityLog = useCallback(
    async (action: string, module: string, details: string) => {
      if (!currentUser) return;
      const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const entry: Omit<ActivityLog, 'id'> = {
        actorId: currentUser.id,
        actorName: currentUser.name,
        actorRole: currentUser.role,
        action,
        module,
        details: details.slice(0, 490),
        timestamp: new Date().toISOString(),
      };
      try {
        await setDoc(doc(firestore, 'activity_logs', id), entry);
        setDb((prev) => ({ ...prev, activityLogs: [{ id, ...entry }, ...prev.activityLogs.slice(0, 99)] }));
      } catch {
        // non-blocking log failure
      }
    },
    [currentUser]
  );

  // Helper: send notification to Firestore
  const createNotification = useCallback(
    async (payload: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
      const id = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const notif: Omit<AppNotification, 'id'> = {
        ...payload,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(firestore, 'notifications', id), cleanUndefined(notif));
      } catch {
        // ignore non-critical notification write errors
      }
    },
    []
  );

  // Auth Actions
  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Berhasil masuk dengan Google');
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      pushToast('error', 'Login dibatalkan atau gagal', message.slice(0, 120));
      return { ok: false, error: message };
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setCurrentUser(null);
    pushToast('info', 'Anda telah keluar dari akun');
  }, [pushToast]);

  const updateProfile = useCallback(
    async (updates: { name: string; whatsapp: string; address: UserAddress }) => {
      if (!currentUser) return;
      try {
        await updateDoc(doc(firestore, 'users', currentUser.id), {
          name: updates.name.trim(),
          whatsapp: updates.whatsapp.trim(),
          address: updates.address,
        });
        setCurrentUser((prev) =>
          prev ? { ...prev, name: updates.name.trim(), whatsapp: updates.whatsapp.trim(), address: updates.address } : null
        );
        await writeActivityLog('Perbarui Profil', 'Profil', `${updates.name} memperbarui profil & alamat`);
        pushToast('success', 'Profil tersimpan ke Cloud Firestore');
      } catch (err) {
        reportError(err, 'Gagal menyimpan profil');
      }
    },
    [currentUser, writeActivityLog, pushToast, reportError]
  );

  // One-click guarded seed to Cloud Firestore for Developer/Owner/Admin
  const seedStarterCatalog = useCallback(async () => {
    if (!currentUser || !can('manage_products')) {
      pushToast('error', 'Hanya Admin, Owner, atau Developer yang dapat memuat data awal.');
      return;
    }
    try {
      const sentinelRef = doc(firestore, 'settings', 'seed_meta');
      const sentinelSnap = await getDoc(sentinelRef);
      if (sentinelSnap.exists() && sentinelSnap.data()?.seeded === true && db.products.length > 0) {
        pushToast('info', 'Katalog awal sudah pernah diinisialisasi.');
        return;
      }

      const batch = writeBatch(firestore);
      for (const r of DEFAULT_ROLES) {
        batch.set(doc(firestore, 'roles', r.role), r);
      }
      for (const c of STARTER_CATEGORIES) {
        const { id, ...data } = c;
        batch.set(doc(firestore, 'categories', id), data);
      }
      for (const p of getStarterProducts()) {
        const { id, ...data } = p;
        batch.set(doc(firestore, 'products', id), cleanUndefined(data));
      }
      for (const b of STARTER_BANNERS) {
        const { id, ...data } = b;
        batch.set(doc(firestore, 'banners', id), cleanUndefined(data));
      }
      batch.set(doc(firestore, 'settings', 'store'), DEFAULT_SETTINGS);
      batch.set(sentinelRef, {
        seeded: true,
        seededAt: new Date().toISOString(),
        seededBy: currentUser.email,
      });

      await batch.commit();
      await loadPublicCatalog();
      await writeActivityLog('Inisialisasi Katalog Awal', 'CMS', 'Memuat kategori, produk, banner, dan role ke Firestore');
      pushToast('success', 'Katalog awal berhasil disimpan ke Cloud Firestore');
    } catch (err) {
      reportError(err, 'Gagal memuat katalog awal ke Firestore');
    }
  }, [currentUser, can, db.products.length, loadPublicCatalog, writeActivityLog, pushToast, reportError]);

  // Cart & Wishlist persisted in Firestore
  const cartItems = useMemo(() => {
    if (!currentUser) return [];
    const raw = db.carts[currentUser.id] ?? [];
    return raw
      .map((item) => {
        const product = db.products.find((p) => p.id === item.productId && p.status === 'active');
        if (!product) return null;
        const pricing = getEffectivePrice(product, currentUser.role);
        return {
          product,
          quantity: Math.min(item.quantity, Math.max(1, product.stock)),
          unitPrice: pricing.price,
          tier: pricing.tier,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [currentUser, db.carts, db.products]);

  const cartCount = useMemo(() => cartItems.reduce((sum, i) => sum + i.quantity, 0), [cartItems]);
  const cartSubtotal = useMemo(() => cartItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0), [cartItems]);

  const persistCart = useCallback(
    async (userId: string, items: CartItem[]) => {
      setDb((prev) => ({ ...prev, carts: { ...prev.carts, [userId]: items } }));
      try {
        await setDoc(doc(firestore, 'carts', userId), {
          items,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        reportError(err, 'Gagal menyinkronkan keranjang');
      }
    },
    [reportError]
  );

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      if (!currentUser) {
        pushToast('info', 'Silakan masuk dengan Google terlebih dahulu');
        return;
      }
      const prod = db.products.find((p) => p.id === productId);
      if (!prod || prod.stock <= 0) {
        pushToast('error', 'Stok habis');
        return;
      }
      const current = db.carts[currentUser.id] ?? [];
      const existing = current.find((i) => i.productId === productId);
      const nextQty = Math.min(prod.stock, (existing?.quantity ?? 0) + quantity);
      const next = existing
        ? current.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i))
        : [...current, { productId, quantity: nextQty }];
      await persistCart(currentUser.id, next);
      pushToast('success', 'Ditambahkan ke keranjang', prod.name);
    },
    [currentUser, db.products, db.carts, persistCart, pushToast]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      if (!currentUser) return;
      const prod = db.products.find((p) => p.id === productId);
      if (!prod) return;
      const current = db.carts[currentUser.id] ?? [];
      const next =
        quantity <= 0
          ? current.filter((i) => i.productId !== productId)
          : current.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(prod.stock, quantity) } : i));
      await persistCart(currentUser.id, next);
    },
    [currentUser, db.products, db.carts, persistCart]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      if (!currentUser) return;
      const next = (db.carts[currentUser.id] ?? []).filter((i) => i.productId !== productId);
      await persistCart(currentUser.id, next);
      pushToast('info', 'Produk dihapus dari keranjang');
    },
    [currentUser, db.carts, persistCart, pushToast]
  );

  const clearCart = useCallback(async () => {
    if (!currentUser) return;
    await persistCart(currentUser.id, []);
  }, [currentUser, persistCart]);

  const wishlistIds = useMemo(() => (currentUser ? db.wishlists[currentUser.id] ?? [] : []), [currentUser, db.wishlists]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!currentUser) {
        pushToast('info', 'Masuk untuk menyimpan favorit');
        return;
      }
      const list = db.wishlists[currentUser.id] ?? [];
      const isFav = list.includes(productId);
      const next = isFav ? list.filter((id) => id !== productId) : [...list, productId];
      setDb((prev) => ({ ...prev, wishlists: { ...prev.wishlists, [currentUser.id]: next } }));
      try {
        await setDoc(doc(firestore, 'wishlists', currentUser.id), {
          productIds: next,
          updatedAt: new Date().toISOString(),
        });
        pushToast('info', isFav ? 'Dihapus dari favorit' : 'Disimpan ke favorit');
      } catch (err) {
        reportError(err, 'Gagal menyimpan favorit');
      }
    },
    [currentUser, db.wishlists, pushToast, reportError]
  );

  // Place Order to Cloud Firestore with immutable price snapshots
  const placeOrder = useCallback(
    async (payload: CheckoutPayload) => {
      if (!currentUser) return { ok: false, error: 'Anda harus masuk untuk membuat pesanan.' };
      if (cartItems.length === 0) return { ok: false, error: 'Keranjang belanja kosong.' };
      const courier = db.settings.couriers.find((c) => c.id === payload.courierId && c.active);
      const payment = db.settings.paymentMethods.find((p) => p.id === payload.paymentMethodId && p.active);
      if (!courier || !payment) return { ok: false, error: 'Pilih ekspedisi dan metode pembayaran yang valid.' };

      const nowIso = new Date().toISOString();
      const orderId = `ord-${Date.now()}`;
      const orderNumber = generateOrderNumber(db.orders.map((o) => o.orderNumber));

      const snapshots: OrderItemSnapshot[] = cartItems.map((ci, idx) => ({
        id: `oi-${Date.now()}-${idx}`,
        productId: ci.product.id,
        sku: ci.product.sku,
        productName: ci.product.name,
        productImage: ci.product.images[0] ?? '',
        quantity: ci.quantity,
        unitPrice: ci.unitPrice,
        normalPriceSnapshot: ci.product.normalPrice,
        resellerPriceSnapshot: ci.product.resellerPrice,
        costPriceSnapshot: ci.product.costPrice,
        priceTier: ci.tier,
        subtotal: ci.unitPrice * ci.quantity,
      }));

      const subtotal = snapshots.reduce((s, it) => s + it.subtotal, 0);
      const normalSubtotal = snapshots.reduce((s, it) => s + it.normalPriceSnapshot * it.quantity, 0);
      const discountAmount = Math.max(0, normalSubtotal - subtotal);
      const totalAmount = subtotal + courier.rate;
      const initialStatus: OrderStatus = 'Menunggu Pembayaran';

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        userId: currentUser.id,
        customerName: currentUser.name,
        customerRole: currentUser.role,
        whatsapp: payload.address.whatsapp,
        address: payload.address,
        notes: payload.notes.trim(),
        items: snapshots,
        subtotal,
        discountAmount,
        shippingCost: courier.rate,
        totalAmount,
        paymentMethod: payment.name,
        paymentStatus: 'Belum Dibayar',
        status: initialStatus,
        courierName: courier.name,
        courierService: courier.service,
        shippingStatus: 'Belum Dikirim',
        shipmentHistory: [],
        statusHistory: [
          {
            status: initialStatus,
            timestamp: nowIso,
            actorName: currentUser.name,
            actorRole: currentUser.role,
            note:
              currentUser.role === 'reseller'
                ? 'Pesanan dibuat menggunakan snapshot harga khusus Reseller'
                : 'Pesanan berhasil dibuat oleh pelanggan',
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      try {
        const { id: _id, ...orderDoc } = newOrder;
        await setDoc(doc(firestore, 'orders', orderId), cleanUndefined(orderDoc));
        await persistCart(currentUser.id, []);
        await updateDoc(doc(firestore, 'users', currentUser.id), { address: payload.address }).catch(() => {});

        setDb((prev) => ({ ...prev, orders: [newOrder, ...prev.orders] }));
        await createNotification({
          target: 'role:admin',
          title: 'Pesanan Baru Masuk',
          message: `${orderNumber} oleh ${currentUser.name} (${currentUser.role === 'reseller' ? 'Reseller' : 'Pelanggan'}).`,
          type: 'order',
          route: '/orders',
        });
        await writeActivityLog('Buat Pesanan', 'Order', `${currentUser.name} membuat pesanan ${orderNumber}`);
        pushToast('success', `Pesanan ${orderNumber} tersimpan`, 'Silakan pantau status di halaman Pesanan.');
        return { ok: true, order: newOrder };
      } catch (err) {
        reportError(err, 'Gagal menyimpan pesanan ke Firestore');
        return { ok: false, error: 'Gagal menyimpan pesanan.' };
      }
    },
    [currentUser, cartItems, db.settings, db.orders, persistCart, createNotification, writeActivityLog, pushToast, reportError]
  );

  const submitPaymentProof = useCallback(
    async (orderId: string, proofImage: string) => {
      if (!currentUser) return;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      const nowIso = new Date().toISOString();
      const nextHistory = [
        ...order.statusHistory,
        {
          status: order.status,
          timestamp: nowIso,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          note: 'Bukti pembayaran diunggah oleh pembeli',
        },
      ];
      try {
        await updateDoc(doc(firestore, 'orders', orderId), {
          paymentProofImage: proofImage,
          paymentStatus: 'Menunggu Verifikasi',
          statusHistory: nextHistory,
          updatedAt: nowIso,
        });
        setDb((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? { ...o, paymentProofImage: proofImage, paymentStatus: 'Menunggu Verifikasi', statusHistory: nextHistory, updatedAt: nowIso }
              : o
          ),
        }));
        await createNotification({
          target: 'role:admin',
          title: 'Bukti Pembayaran Diterima',
          message: `${currentUser.name} mengunggah bukti bayar untuk ${order.orderNumber}.`,
          type: 'payment',
          route: '/orders',
        });
        pushToast('success', 'Bukti pembayaran terkirim');
      } catch (err) {
        reportError(err, 'Gagal mengunggah bukti pembayaran');
      }
    },
    [currentUser, db.orders, createNotification, pushToast, reportError]
  );

  const confirmOrderPayment = useCallback(
    async (orderId: string) => {
      if (!currentUser || !can('manage_orders')) return;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      const nowIso = new Date().toISOString();
      const nextHistory = [
        ...order.statusHistory,
        {
          status: 'Pembayaran Diverifikasi' as OrderStatus,
          timestamp: nowIso,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          note: 'Pembayaran dikonfirmasi lunas oleh Admin',
        },
      ];
      try {
        await updateDoc(doc(firestore, 'orders', orderId), {
          paymentStatus: 'Lunas',
          paymentVerifiedAt: nowIso,
          status: 'Pembayaran Diverifikasi',
          handledByAdminId: currentUser.id,
          handledByAdminName: currentUser.name,
          statusHistory: nextHistory,
          updatedAt: nowIso,
        });
        setDb((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  paymentStatus: 'Lunas',
                  paymentVerifiedAt: nowIso,
                  status: 'Pembayaran Diverifikasi',
                  handledByAdminId: currentUser.id,
                  handledByAdminName: currentUser.name,
                  statusHistory: nextHistory,
                  updatedAt: nowIso,
                }
              : o
          ),
        }));
        await createNotification({
          target: order.userId,
          title: 'Pembayaran Diterima',
          message: `Pembayaran pesanan ${order.orderNumber} telah diverifikasi.`,
          type: 'payment',
          route: '/orders',
        });
        await writeActivityLog('Verifikasi Pembayaran', 'Order', `${order.orderNumber} lunas`);
        pushToast('success', 'Pembayaran dikonfirmasi');
      } catch (err) {
        reportError(err, 'Gagal memverifikasi pembayaran');
      }
    },
    [currentUser, can, db.orders, createNotification, writeActivityLog, pushToast, reportError]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus, note?: string, cancelReason?: string) => {
      if (!currentUser) return;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      const nowIso = new Date().toISOString();
      const nextHistory = [
        ...order.statusHistory,
        {
          status: nextStatus,
          timestamp: nowIso,
          actorName: currentUser.name,
          actorRole: currentUser.role,
          note: note || cancelReason || `Status diperbarui menjadi ${nextStatus}`,
        },
      ];
      const isStaff = ['admin', 'owner', 'developer'].includes(currentUser.role);
      const patch: Record<string, unknown> = {
        status: nextStatus,
        statusHistory: nextHistory,
        updatedAt: nowIso,
      };
      if (nextStatus === 'Dibatalkan') patch.cancelReason = cancelReason || note || 'Dibatalkan';
      if (nextStatus === 'Selesai') patch.shippingStatus = 'Tiba di Tujuan';
      if (isStaff) {
        patch.handledByAdminId = currentUser.id;
        patch.handledByAdminName = currentUser.name;
      }

      try {
        await updateDoc(doc(firestore, 'orders', orderId), patch);
        setDb((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, ...(patch as Partial<Order>) } : o
          ),
        }));
        await createNotification({
          target: currentUser.id === order.userId ? 'role:admin' : order.userId,
          title: `Status Pesanan: ${nextStatus}`,
          message: `Pesanan ${order.orderNumber} diperbarui menjadi ${nextStatus}.`,
          type: 'order',
          route: '/orders',
        });
        await writeActivityLog(`Ubah Status (${nextStatus})`, 'Order', order.orderNumber);
        pushToast('success', `Status diperbarui ke ${nextStatus}`);
      } catch (err) {
        reportError(err, 'Gagal memperbarui status pesanan');
      }
    },
    [currentUser, db.orders, createNotification, writeActivityLog, pushToast, reportError]
  );

  const updateShipment = useCallback(
    async (orderId: string, courierName: string, trackingNumber: string, shippingStatus: ShippingStatus, note: string) => {
      if (!currentUser || !can('manage_shipments')) return;
      const order = db.orders.find((o) => o.id === orderId);
      if (!order) return;
      const nowIso = new Date().toISOString();
      const nextOrderStatus: OrderStatus =
        shippingStatus === 'Tiba di Tujuan' ? 'Selesai' : trackingNumber.trim() ? 'Dikirim' : order.status;
      const nextShipHistory = [
        ...order.shipmentHistory,
        { status: shippingStatus, timestamp: nowIso, note: note || `Ekspedisi ${courierName} · Resi ${trackingNumber.trim()}` },
      ];
      const nextStatusHistory =
        nextOrderStatus !== order.status
          ? [
              ...order.statusHistory,
              {
                status: nextOrderStatus,
                timestamp: nowIso,
                actorName: currentUser.name,
                actorRole: currentUser.role,
                note: `Pengiriman ${courierName} · Resi ${trackingNumber.trim()}`,
              },
            ]
          : order.statusHistory;

      try {
        await updateDoc(doc(firestore, 'orders', orderId), {
          courierName,
          trackingNumber: trackingNumber.trim(),
          shippingStatus,
          status: nextOrderStatus,
          shipmentHistory: nextShipHistory,
          statusHistory: nextStatusHistory,
          handledByAdminId: currentUser.id,
          handledByAdminName: currentUser.name,
          updatedAt: nowIso,
        });
        setDb((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  courierName,
                  trackingNumber: trackingNumber.trim(),
                  shippingStatus,
                  status: nextOrderStatus,
                  shipmentHistory: nextShipHistory,
                  statusHistory: nextStatusHistory,
                  updatedAt: nowIso,
                }
              : o
          ),
        }));
        await createNotification({
          target: order.userId,
          title: 'Informasi Pengiriman & Resi',
          message: `Pesanan ${order.orderNumber} (${courierName}) · Resi: ${trackingNumber.trim()} · ${shippingStatus}.`,
          type: 'shipment',
          route: '/orders',
        });
        await writeActivityLog('Update Pengiriman', 'Pengiriman', `${order.orderNumber} · ${trackingNumber.trim()}`);
        pushToast('success', 'Data pengiriman & resi tersimpan');
      } catch (err) {
        reportError(err, 'Gagal menyimpan data pengiriman');
      }
    },
    [currentUser, can, db.orders, createNotification, writeActivityLog, pushToast, reportError]
  );

  // Products & Categories
  const saveProduct = useCallback(
    async (payload: Omit<Product, 'id' | 'createdAt' | 'soldCount' | 'rating'> & { id?: string }) => {
      if (!can('manage_products')) return;
      const isEdit = Boolean(payload.id);
      const id = payload.id ?? `prd-${Date.now()}`;
      const existing = db.products.find((p) => p.id === id);
      const docData = cleanUndefined({
        sku: payload.sku,
        name: payload.name,
        categoryId: payload.categoryId,
        description: payload.description,
        keyIngredients: payload.keyIngredients,
        volume: payload.volume,
        images: payload.images.slice(0, 6),
        normalPrice: payload.normalPrice,
        resellerPrice: payload.resellerPrice,
        discountPrice: payload.discountPrice,
        costPrice: payload.costPrice,
        stock: payload.stock,
        status: payload.status,
        isFeatured: payload.isFeatured,
        isNewest: payload.isNewest,
        rating: existing?.rating ?? 5.0,
        soldCount: existing?.soldCount ?? 0,
        whatsappUrl: payload.whatsappUrl ?? '',
        tiktokShopUrl: payload.tiktokShopUrl ?? '',
        shopeeUrl: payload.shopeeUrl ?? '',
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      });
      try {
        await setDoc(doc(firestore, 'products', id), docData);
        const full: Product = { id, ...(docData as unknown as Omit<Product, 'id'>) };
        setDb((prev) => ({
          ...prev,
          products: isEdit ? prev.products.map((p) => (p.id === id ? full : p)) : [full, ...prev.products],
        }));
        await writeActivityLog(isEdit ? 'Edit Produk' : 'Tambah Produk', 'Produk', payload.name);
        pushToast('success', isEdit ? 'Produk diperbarui' : 'Produk baru ditambahkan');
      } catch (err) {
        reportError(err, 'Gagal menyimpan produk');
      }
    },
    [can, db.products, writeActivityLog, pushToast, reportError]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!can('manage_products')) return;
      try {
        await deleteDoc(doc(firestore, 'products', productId));
        setDb((prev) => ({ ...prev, products: prev.products.filter((p) => p.id !== productId) }));
        await writeActivityLog('Hapus Produk', 'Produk', productId);
        pushToast('info', 'Produk dihapus dari Firestore');
      } catch (err) {
        reportError(err, 'Gagal menghapus produk');
      }
    },
    [can, writeActivityLog, pushToast, reportError]
  );

  const saveCategory = useCallback(
    async (cat: Omit<Category, 'id'> & { id?: string }) => {
      if (!can('manage_categories')) return;
      const isEdit = Boolean(cat.id);
      const id = cat.id ?? `cat-${Date.now()}`;
      const docData = { name: cat.name, slug: cat.slug, icon: cat.icon, description: cat.description, active: cat.active };
      try {
        await setDoc(doc(firestore, 'categories', id), docData);
        const full: Category = { id, ...docData };
        setDb((prev) => ({
          ...prev,
          categories: isEdit ? prev.categories.map((c) => (c.id === id ? full : c)) : [...prev.categories, full],
        }));
        pushToast('success', isEdit ? 'Kategori diperbarui' : 'Kategori ditambahkan');
      } catch (err) {
        reportError(err, 'Gagal menyimpan kategori');
      }
    },
    [can, pushToast, reportError]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!can('manage_categories')) return;
      try {
        await deleteDoc(doc(firestore, 'categories', categoryId));
        setDb((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== categoryId) }));
        pushToast('info', 'Kategori dihapus');
      } catch (err) {
        reportError(err, 'Gagal menghapus kategori');
      }
    },
    [can, pushToast, reportError]
  );

  // Reseller workflow
  const submitResellerApplication = useCallback(
    async (payload: { storeName: string; city: string; salesChannel: string; experienceNote: string }) => {
      if (!currentUser) return { ok: false, error: 'Anda harus masuk terlebih dahulu.' };
      if (currentUser.role === 'reseller') return { ok: false, error: 'Akun Anda sudah berstatus Reseller.' };
      if (db.resellerApplications.some((a) => a.userId === currentUser.id && a.status === 'pending')) {
        return { ok: false, error: 'Permohonan Anda masih dalam peninjauan.' };
      }
      const id = `rapp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const docData: Omit<ResellerApplication, 'id'> = {
        userId: currentUser.id,
        userName: currentUser.name,
        email: currentUser.email,
        whatsapp: currentUser.whatsapp,
        storeName: payload.storeName.trim(),
        city: payload.city.trim(),
        salesChannel: payload.salesChannel.trim(),
        experienceNote: payload.experienceNote.trim(),
        status: 'pending',
        createdAt: nowIso,
      };
      try {
        await setDoc(doc(firestore, 'reseller_applications', id), docData);
        setDb((prev) => ({ ...prev, resellerApplications: [{ id, ...docData }, ...prev.resellerApplications] }));
        await createNotification({
          target: 'role:admin',
          title: 'Permohonan Reseller Baru',
          message: `${currentUser.name} (${docData.storeName}) mengajukan akun Reseller.`,
          type: 'reseller',
          route: '/resellers',
        });
        pushToast('success', 'Permohonan Reseller terkirim');
        return { ok: true };
      } catch (err) {
        reportError(err, 'Gagal mengirim permohonan reseller');
        return { ok: false, error: 'Gagal mengirim permohonan.' };
      }
    },
    [currentUser, db.resellerApplications, createNotification, pushToast, reportError]
  );

  const reviewResellerApplication = useCallback(
    async (appId: string, decision: 'approved' | 'rejected', rejectReason?: string) => {
      if (!currentUser || !can('approve_resellers')) return;
      const app = db.resellerApplications.find((a) => a.id === appId);
      if (!app) return;
      const nowIso = new Date().toISOString();
      try {
        await updateDoc(doc(firestore, 'reseller_applications', appId), cleanUndefined({
          status: decision,
          reviewedBy: currentUser.name,
          reviewedAt: nowIso,
          rejectReason: decision === 'rejected' ? rejectReason : undefined,
        }));
        if (decision === 'approved') {
          await updateDoc(doc(firestore, 'users', app.userId), {
            role: 'reseller',
            resellerStoreName: app.storeName,
            resellerSince: nowIso,
          });
        }
        setDb((prev) => ({
          ...prev,
          resellerApplications: prev.resellerApplications.map((a) =>
            a.id === appId
              ? { ...a, status: decision, reviewedBy: currentUser.name, reviewedAt: nowIso, rejectReason }
              : a
          ),
          users:
            decision === 'approved'
              ? prev.users.map((u) =>
                  u.id === app.userId ? { ...u, role: 'reseller', resellerStoreName: app.storeName, resellerSince: nowIso } : u
                )
              : prev.users,
        }));
        await createNotification({
          target: app.userId,
          title: decision === 'approved' ? 'Akun Reseller Disetujui' : 'Permohonan Reseller Ditolak',
          message:
            decision === 'approved'
              ? `Selamat! Akun Anda kini berstatus Reseller Resmi (${app.storeName}).`
              : `Permohonan belum dapat disetujui: ${rejectReason || 'Data belum lengkap.'}`,
          type: 'reseller',
          route: '/profile',
        });
        await writeActivityLog(decision === 'approved' ? 'Setujui Reseller' : 'Tolak Reseller', 'Reseller', app.userName);
        pushToast('success', decision === 'approved' ? 'Reseller disetujui' : 'Permohonan ditolak');
      } catch (err) {
        reportError(err, 'Gagal memproses permohonan reseller');
      }
    },
    [currentUser, can, db.resellerApplications, createNotification, writeActivityLog, pushToast, reportError]
  );

  // Realtime Chat
  const sendChatMessage = useCallback(
    async (payload: { conversationId?: string; text: string; imageUrl?: string; productId?: string }) => {
      if (!currentUser) return null;
      if (!payload.text.trim() && !payload.imageUrl && !payload.productId) return null;
      const isStaff = ['admin', 'owner', 'developer'].includes(currentUser.role);
      const convId = payload.conversationId ?? (!isStaff ? `conv-${currentUser.id}` : '');
      if (!convId) return null;

      const existingConv = db.conversations.find((c) => c.id === convId);
      const participantId = existingConv?.participantId ?? currentUser.id;
      const nowIso = new Date().toISOString();
      const previewText =
        payload.text.trim() ||
        (payload.productId ? 'Mengirim kartu produk' : payload.imageUrl ? 'Mengirim gambar' : '');

      try {
        if (!existingConv) {
          await setDoc(doc(firestore, 'conversations', convId), {
            participantId: currentUser.id,
            participantName: currentUser.name,
            participantRole: currentUser.role,
            participantWhatsapp: currentUser.whatsapp,
            lastMessage: previewText.slice(0, 290),
            lastMessageAt: nowIso,
            unreadForAdmin: isStaff ? 0 : 1,
            unreadForParticipant: isStaff ? 1 : 0,
          });
        } else {
          await updateDoc(doc(firestore, 'conversations', convId), {
            lastMessage: previewText.slice(0, 290),
            lastMessageAt: nowIso,
            unreadForAdmin: isStaff ? 0 : existingConv.unreadForAdmin + 1,
            unreadForParticipant: isStaff ? existingConv.unreadForParticipant + 1 : 0,
          });
        }

        const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        await setDoc(
          doc(firestore, 'messages', msgId),
          cleanUndefined({
            conversationId: convId,
            participantId,
            senderId: currentUser.id,
            senderName: currentUser.name,
            senderRole: currentUser.role,
            text: payload.text.trim(),
            imageUrl: payload.imageUrl,
            productId: payload.productId,
            createdAt: nowIso,
            isRead: false,
          })
        );
        return convId;
      } catch (err) {
        reportError(err, 'Gagal mengirim pesan');
        return null;
      }
    },
    [currentUser, db.conversations, reportError]
  );

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!currentUser) return;
      const isStaff = ['admin', 'owner', 'developer'].includes(currentUser.role);
      const conv = db.conversations.find((c) => c.id === conversationId);
      if (!conv) return;
      const needsReset = isStaff ? conv.unreadForAdmin > 0 : conv.unreadForParticipant > 0;
      if (!needsReset) return;
      try {
        await updateDoc(doc(firestore, 'conversations', conversationId), {
          unreadForAdmin: isStaff ? 0 : conv.unreadForAdmin,
          unreadForParticipant: isStaff ? conv.unreadForParticipant : 0,
        });
      } catch {
        // silent read receipt failure
      }
    },
    [currentUser, db.conversations]
  );

  // Expenses (Owner & Developer only)
  const addExpense = useCallback(
    async (payload: Omit<Expense, 'id' | 'createdBy' | 'createdAt'>) => {
      if (!currentUser || !can('manage_expenses')) return;
      const id = `exp-${Date.now()}`;
      const docData = cleanUndefined({
        ...payload,
        createdBy: currentUser.name,
        createdAt: new Date().toISOString(),
      });
      try {
        await setDoc(doc(firestore, 'expenses', id), docData);
        setDb((prev) => ({
          ...prev,
          expenses: [{ id, ...(docData as unknown as Omit<Expense, 'id'>) }, ...prev.expenses],
        }));
        await writeActivityLog('Catat Pengeluaran', 'Keuangan', `${payload.category} Rp ${payload.amount.toLocaleString('id-ID')}`);
        pushToast('success', 'Pengeluaran dicatat ke Firestore');
      } catch (err) {
        reportError(err, 'Gagal mencatat pengeluaran');
      }
    },
    [currentUser, can, writeActivityLog, pushToast, reportError]
  );

  const deleteExpense = useCallback(
    async (expenseId: string) => {
      if (!can('manage_expenses')) return;
      try {
        await deleteDoc(doc(firestore, 'expenses', expenseId));
        setDb((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== expenseId) }));
        pushToast('info', 'Catatan pengeluaran dihapus');
      } catch (err) {
        reportError(err, 'Gagal menghapus pengeluaran');
      }
    },
    [can, pushToast, reportError]
  );

  // Notifications
  const myNotifications = db.notifications;
  const unreadNotificationCount = useMemo(
    () => myNotifications.filter((n) => !n.isRead).length,
    [myNotifications]
  );

  const markNotificationRead = useCallback(
    async (notifId: string) => {
      try {
        await updateDoc(doc(firestore, 'notifications', notifId), { isRead: true });
      } catch {
        // ignore
      }
    },
    []
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = myNotifications.filter((n) => !n.isRead).slice(0, 50);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(firestore);
      for (const n of unread) {
        batch.update(doc(firestore, 'notifications', n.id), { isRead: true });
      }
      await batch.commit();
      pushToast('info', 'Semua notifikasi ditandai sudah dibaca');
    } catch (err) {
      reportError(err, 'Gagal memperbarui notifikasi');
    }
  }, [myNotifications, pushToast, reportError]);

  const broadcastNotification = useCallback(
    async (title: string, message: string, target: string) => {
      if (!can('manage_system')) return;
      await createNotification({ title: title.trim(), message: message.trim(), target, type: 'system' });
      await writeActivityLog('Notifikasi Sistem', 'Notifikasi', title);
      pushToast('success', 'Notifikasi sistem terkirim');
    },
    [can, createNotification, writeActivityLog, pushToast]
  );

  // Developer User / Role / CMS
  const toggleUserStatus = useCallback(
    async (userId: string) => {
      if (!can('manage_users') || userId === currentUser?.id) return;
      const target = db.users.find((u) => u.id === userId);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'inactive' : 'active';
      try {
        await updateDoc(doc(firestore, 'users', userId), { status: nextStatus });
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
        }));
        await writeActivityLog('Ubah Status Akun', 'Manajemen User', `${target.name} -> ${nextStatus}`);
        pushToast('info', 'Status akun diperbarui');
      } catch (err) {
        reportError(err, 'Gagal memperbarui status akun');
      }
    },
    [can, currentUser, db.users, writeActivityLog, pushToast, reportError]
  );

  const updateUserRole = useCallback(
    async (userId: string, role: UserRole) => {
      if (!can('manage_roles')) return;
      const target = db.users.find((u) => u.id === userId);
      if (!target) return;
      try {
        await updateDoc(doc(firestore, 'users', userId), { role });
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
        }));
        await writeActivityLog('Ubah Role', 'Manajemen Role', `${target.name} -> ${role}`);
        pushToast('success', 'Role pengguna diperbarui');
      } catch (err) {
        reportError(err, 'Gagal memperbarui role pengguna');
      }
    },
    [can, db.users, writeActivityLog, pushToast, reportError]
  );

  const updateRolePermission = useCallback(
    async (role: UserRole, key: PermissionKey, value: boolean) => {
      if (!can('manage_roles') || role === 'developer') return;
      const currentCfg = db.roles.find((r) => r.role === role);
      if (!currentCfg) return;
      const updatedCfg: RolePermissionConfig = {
        ...currentCfg,
        permissions: { ...currentCfg.permissions, [key]: value },
      };
      try {
        await setDoc(doc(firestore, 'roles', role), updatedCfg);
        setDb((prev) => ({
          ...prev,
          roles: prev.roles.map((r) => (r.role === role ? updatedCfg : r)),
        }));
        await writeActivityLog('Ubah Hak Akses', 'Sistem RBAC', `${role}.${key} = ${value}`);
        pushToast('success', 'Hak akses diperbarui');
      } catch (err) {
        reportError(err, 'Gagal memperbarui hak akses');
      }
    },
    [can, db.roles, writeActivityLog, pushToast, reportError]
  );

  const saveBanner = useCallback(
    async (banner: Omit<Banner, 'id'> & { id?: string }) => {
      if (!can('manage_cms') && !can('manage_products')) return;
      const isEdit = Boolean(banner.id);
      const id = banner.id ?? `bnr-${Date.now()}`;
      const docData = cleanUndefined({
        title: banner.title,
        subtitle: banner.subtitle,
        ctaLabel: banner.ctaLabel,
        discountLabel: banner.discountLabel,
        targetCategoryId: banner.targetCategoryId,
        image: banner.image,
        type: banner.type,
        active: banner.active,
        sortOrder: banner.sortOrder,
      });
      try {
        await setDoc(doc(firestore, 'banners', id), docData);
        const full: Banner = { id, ...(docData as unknown as Omit<Banner, 'id'>) };
        setDb((prev) => ({
          ...prev,
          banners: isEdit ? prev.banners.map((b) => (b.id === id ? full : b)) : [...prev.banners, full],
        }));
        pushToast('success', 'Banner tersimpan di Firestore');
      } catch (err) {
        reportError(err, 'Gagal menyimpan banner');
      }
    },
    [can, pushToast, reportError]
  );

  const deleteBanner = useCallback(
    async (bannerId: string) => {
      if (!can('manage_cms') && !can('manage_products')) return;
      try {
        await deleteDoc(doc(firestore, 'banners', bannerId));
        setDb((prev) => ({ ...prev, banners: prev.banners.filter((b) => b.id !== bannerId) }));
        pushToast('info', 'Banner dihapus');
      } catch (err) {
        reportError(err, 'Gagal menghapus banner');
      }
    },
    [can, pushToast, reportError]
  );

  const updateCmsSettings = useCallback(
    async (settings: CmsSettings) => {
      if (!can('manage_cms')) return;
      try {
        const sanitized: CmsSettings = {
          ...settings,
          paymentMethods: (settings.paymentMethods ?? []).filter(
            (p) => p.id !== 'pm-cod' && !/\bcod\b/i.test(p.name)
          ),
        };
        await setDoc(doc(firestore, 'settings', 'store'), sanitized);
        setDb((prev) => ({ ...prev, settings: sanitized }));
        await writeActivityLog('Perbarui CMS', 'CMS', sanitized.storeName);
        pushToast('success', 'Pengaturan CMS tersimpan di Firestore');
      } catch (err) {
        reportError(err, 'Gagal menyimpan pengaturan CMS');
      }
    },
    [can, writeActivityLog, pushToast, reportError]
  );

  const exportDatabaseBackup = useCallback(() => {
    return JSON.stringify({ ...db, exportedAt: new Date().toISOString() }, null, 2);
  }, [db]);

  const restoreDatabaseBackup = useCallback(
    async (jsonText: string) => {
      if (!can('manage_system')) return { ok: false, error: 'Hanya Developer yang dapat memulihkan backup.' };
      try {
        const parsed = JSON.parse(jsonText) as Partial<CommerceDatabase>;
        if (!parsed.settings || !parsed.products) {
          return { ok: false, error: 'Format JSON tidak valid.' };
        }
        const batch = writeBatch(firestore);
        const sanitizedSettings: CmsSettings = {
          ...parsed.settings,
          paymentMethods: (parsed.settings.paymentMethods ?? []).filter(
            (p) => p.id !== 'pm-cod' && !/\bcod\b/i.test(p.name)
          ),
        };
        batch.set(doc(firestore, 'settings', 'store'), sanitizedSettings);
        for (const c of (parsed.categories ?? []).slice(0, 50)) {
          const { id, ...data } = c;
          batch.set(doc(firestore, 'categories', id), data);
        }
        for (const p of (parsed.products ?? []).slice(0, 100)) {
          const { id, ...data } = p;
          batch.set(doc(firestore, 'products', id), cleanUndefined(data));
        }
        for (const b of (parsed.banners ?? []).slice(0, 20)) {
          const { id, ...data } = b;
          batch.set(doc(firestore, 'banners', id), cleanUndefined(data));
        }
        await batch.commit();
        await refreshData();
        pushToast('success', 'Backup katalog & CMS berhasil dipulihkan ke Firestore');
        return { ok: true };
      } catch (err) {
        reportError(err, 'Gagal memulihkan backup');
        return { ok: false, error: 'Gagal memulihkan backup.' };
      }
    },
    [can, refreshData, pushToast, reportError]
  );

  return (
    <StoreContext.Provider
      value={{
        db,
        currentUser,
        authReady,
        loadingData,
        toasts,
        dismissToast,
        pushToast,
        can,
        signInWithGoogle,
        logout,
        updateProfile,
        refreshData,
        seedStarterCatalog,
        cartItems,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        placeOrder,
        submitPaymentProof,
        updateOrderStatus,
        confirmOrderPayment,
        updateShipment,
        saveProduct,
        deleteProduct,
        saveCategory,
        deleteCategory,
        submitResellerApplication,
        reviewResellerApplication,
        sendChatMessage,
        markConversationRead,
        addExpense,
        deleteExpense,
        myNotifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        broadcastNotification,
        toggleUserStatus,
        updateUserRole,
        updateRolePermission,
        saveBanner,
        deleteBanner,
        updateCmsSettings,
        exportDatabaseBackup,
        restoreDatabaseBackup,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
