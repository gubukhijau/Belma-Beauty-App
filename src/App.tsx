import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PermissionKey, UserRole } from './types/commerce';

import { AuthPage } from './pages/AuthPage';
import { StorefrontHomePage } from './pages/StorefrontHomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WishlistPage } from './pages/WishlistPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProfilePage } from './pages/ProfilePage';
import { ChatPage } from './pages/ChatPage';
import { RoleDashboardPage } from './pages/RoleDashboardPage';
import { ResellerHubPage } from './pages/ResellerHubPage';
import { ProductsManagementPage } from './pages/ProductsManagementPage';
import { ShipmentsPage } from './pages/ShipmentsPage';
import { ResellerApprovalsPage } from './pages/ResellerApprovalsPage';
import { FinancePage } from './pages/FinancePage';
import { ReportsPage } from './pages/ReportsPage';
import { CmsSettingsPage } from './pages/CmsSettingsPage';
import { DeveloperSystemPage } from './pages/DeveloperSystemPage';

const GuardedRoute: React.FC<{
  children: React.ReactNode;
  permission?: PermissionKey;
  roles?: UserRole[];
}> = ({ children, permission, roles }) => {
  const { currentUser, can } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(currentUser.role)) {
    return (
      <Navigate
        to={['admin', 'owner', 'developer'].includes(currentUser.role) ? '/dashboard' : '/'}
        replace
      />
    );
  }
  if (permission && !can(permission)) {
    return (
      <Navigate
        to={['admin', 'owner', 'developer'].includes(currentUser.role) ? '/dashboard' : '/'}
        replace
      />
    );
  }
  return <AppShell>{children}</AppShell>;
};

const RootLanding: React.FC = () => {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (['admin', 'owner', 'developer'].includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return (
    <AppShell>
      <StorefrontHomePage />
    </AppShell>
  );
};

const AppRoutes: React.FC = () => {
  const { currentUser, authReady } = useStore();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6EDE4] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E87932] text-[#FFFCF9] font-editorial font-bold text-xl flex items-center justify-center mx-auto animate-pulse">
            L
          </div>
          <p className="text-sm font-medium text-[#5A4941]">Menyiapkan sesi Lumina Beauty...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={currentUser ? <Navigate to="/" replace /> : <AuthPage />}
      />

      {/* Smart landing route: Shoppers see Discover Beauty, Staff see Role Dashboard */}
      <Route path="/" element={<RootLanding />} />

      {/* Storefront Preview accessible to all authenticated roles */}
      <Route
        path="/store"
        element={
          <GuardedRoute>
            <StorefrontHomePage />
          </GuardedRoute>
        }
      />

      {/* Shopping & Buyer Routes */}
      <Route
        path="/catalog"
        element={
          <GuardedRoute>
            <CatalogPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/product/:id"
        element={
          <GuardedRoute>
            <ProductDetailPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/wishlist"
        element={
          <GuardedRoute>
            <WishlistPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/cart"
        element={
          <GuardedRoute>
            <CartCheckoutPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <GuardedRoute>
            <OrdersPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/chat"
        element={
          <GuardedRoute>
            <ChatPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <GuardedRoute>
            <NotificationsPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <GuardedRoute>
            <ProfilePage />
          </GuardedRoute>
        }
      />

      {/* Reseller Dedicated Hub */}
      <Route
        path="/reseller-hub"
        element={
          <GuardedRoute roles={['reseller', 'developer']}>
            <ResellerHubPage />
          </GuardedRoute>
        }
      />

      {/* Multi-Role Staff Dashboard (Admin / Owner / Developer) */}
      <Route
        path="/dashboard"
        element={
          <GuardedRoute roles={['admin', 'owner', 'developer']}>
            <RoleDashboardPage />
          </GuardedRoute>
        }
      />

      {/* Admin / Owner / Developer Operations */}
      <Route
        path="/products"
        element={
          <GuardedRoute permission="manage_products">
            <ProductsManagementPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/shipments"
        element={
          <GuardedRoute permission="manage_shipments">
            <ShipmentsPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/resellers"
        element={
          <GuardedRoute permission="approve_resellers">
            <ResellerApprovalsPage />
          </GuardedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <GuardedRoute permission="view_reports">
            <ReportsPage />
          </GuardedRoute>
        }
      />

      {/* Owner & Developer Exclusive Finance & CMS */}
      <Route
        path="/finance"
        element={
          <GuardedRoute permission="view_finance">
            <FinancePage />
          </GuardedRoute>
        }
      />
      <Route
        path="/cms"
        element={
          <GuardedRoute permission="manage_cms">
            <CmsSettingsPage />
          </GuardedRoute>
        }
      />

      {/* Developer Exclusive System & RBAC Administration */}
      <Route
        path="/users"
        element={
          <GuardedRoute permission="manage_users">
            <DeveloperSystemPage />
          </GuardedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BrowserRouter>
          <AppRoutes />
          <ToastContainer />
          <OfflineIndicator />
        </BrowserRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
