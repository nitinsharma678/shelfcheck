import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getStoredToken, getStoredUser } from '../api/client';
import { Role } from '../types';

interface PrivateRouteProps {
  children: React.ReactNode;
  allowedRoles?: Role[];
}

export const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, allowedRoles }) => {
  const token = getStoredToken();
  const user = getStoredUser();
  const location = useLocation();

  // If no JWT exists in localStorage, redirect immediately to root Auth Wall (/)
  if (!token || !user) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  // If role is restricted
  if (allowedRoles && allowedRoles.length > 0) {
    const isVendor = user.role === 'VENDOR' || user.role === 'ROLE_VENDOR';
    const isCustomer = user.role === 'CUSTOMER' || user.role === 'ROLE_CUSTOMER';

    const requiresVendor = allowedRoles.some((r) => r === 'VENDOR' || r === 'ROLE_VENDOR');
    const requiresCustomer = allowedRoles.some((r) => r === 'CUSTOMER' || r === 'ROLE_CUSTOMER');

    if (requiresVendor && !isVendor) {
      return <Navigate to="/customer-map" replace />;
    }

    if (requiresCustomer && !isCustomer) {
      return <Navigate to="/vendor-dashboard" replace />;
    }
  }

  return <>{children}</>;
};
