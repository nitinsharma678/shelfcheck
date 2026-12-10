import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Auth } from './components/Auth';
import { CustomerMapPage } from './pages/CustomerMapPage';
import { VendorDashboardPage } from './pages/VendorDashboardPage';
import { PrivateRoute } from './components/PrivateRoute';
import { CartProvider } from './context/CartContext';

export default function App() {
  return (
    <BrowserRouter>
      {/* Global Toast System - Premium Light Theme */}
      <Toaster
        position="top-right"
        toastOptions={{
          className: '!bg-white !text-gray-900 !border !border-gray-200 !shadow-lg text-xs font-semibold rounded-xl',
          duration: 3500,
        }}
      />

      <CartProvider>
        <Routes>
          {/* FIRST PAGE STRICT AUTHENTICATION WALL:
              Root route (/) renders the Login / Register page only.
              Do NOT show the Map, Navbar, or Dashboard to unauthenticated users. */}
          <Route path="/" element={<Auth />} />

          {/* Protected Customer Route: Live Geolocation, Store Map & Shopping Cart */}
          <Route
            path="/customer-map"
            element={
              <PrivateRoute allowedRoles={['CUSTOMER', 'ROLE_CUSTOMER']}>
                <CustomerMapPage />
              </PrivateRoute>
            }
          />

          {/* Dynamic Shop QR Code Direct Access */}
          <Route
            path="/shop/:shopId"
            element={
              <PrivateRoute allowedRoles={['CUSTOMER', 'ROLE_CUSTOMER']}>
                <CustomerMapPage />
              </PrivateRoute>
            }
          />

          {/* Protected Vendor Route: Store Inventory & AI Camera Scanner */}
          <Route
            path="/vendor-dashboard"
            element={
              <PrivateRoute allowedRoles={['VENDOR', 'ROLE_VENDOR']}>
                <VendorDashboardPage />
              </PrivateRoute>
            }
          />

          {/* Fallback to Strict Auth Wall */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}

