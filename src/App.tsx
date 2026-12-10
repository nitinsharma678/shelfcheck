import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Auth } from './components/Auth';
import { LandingPage } from './pages/LandingPage';
import { CustomerMapPage } from './pages/CustomerMapPage';
import { VendorDashboardPage } from './pages/VendorDashboardPage';
import { PrivateRoute } from './components/PrivateRoute';
import { CartProvider } from './context/CartContext';

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <CartProvider>
        <Routes>
          {/* Naya Landing Page */}
          <Route path="/" element={<LandingPage />} />
          
          {/* Alag Alag Login Routes */}
          <Route path="/login/customer" element={<Auth targetRole="CUSTOMER" />} />
          <Route path="/login/vendor" element={<Auth targetRole="VENDOR" />} />

          {/* Protected Routes */}
          <Route path="/customer-map" element={<PrivateRoute allowedRoles={['CUSTOMER', 'ROLE_CUSTOMER']}><CustomerMapPage /></PrivateRoute>} />
          <Route path="/shop/:shopId" element={<PrivateRoute allowedRoles={['CUSTOMER', 'ROLE_CUSTOMER']}><CustomerMapPage /></PrivateRoute>} />
          <Route path="/vendor-dashboard" element={<PrivateRoute allowedRoles={['VENDOR', 'ROLE_VENDOR']}><VendorDashboardPage /></PrivateRoute>} />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}