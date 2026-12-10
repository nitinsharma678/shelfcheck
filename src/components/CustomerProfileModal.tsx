import React, { useState, useEffect } from 'react';
import { X, User, Phone, MapPin, Check, Save, Package, ShoppingBag, Clock, CheckCircle2, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getStoredUser, setStoredUser } from '../api/client';
import { CustomerProfile, User as UserType, OrderRecord } from '../types';

interface CustomerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: (updatedUser: UserType) => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  onClose,
  onProfileUpdated,
}) => {
  const currentUser = getStoredUser() as UserType | null;

  const [activeTab, setActiveTab] = useState<'profile' | 'orders'>('profile');
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(currentUser?.phoneNumber || '');
  const [deliveryAddress, setDeliveryAddress] = useState(currentUser?.deliveryAddress || '');
  const [saving, setSaving] = useState(false);

  // Past Orders state
  const [pastOrders, setPastOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && activeTab === 'orders') {
      fetchOrders();
    }
  }, [isOpen, activeTab]);

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await api.getCustomerOrders();
      setPastOrders(res.data);
    } catch (err) {
      console.warn('Failed to fetch customer orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    setSaving(true);
    try {
      const payload: CustomerProfile = {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        deliveryAddress: deliveryAddress.trim(),
      };

      await api.updateCustomerProfile(payload);

      const updatedUser: UserType = {
        ...(currentUser || {
          id: 'cust_local',
          role: 'CUSTOMER',
        }),
        fullName: payload.fullName,
        phoneNumber: payload.phoneNumber,
        deliveryAddress: payload.deliveryAddress,
      };

      setStoredUser(updatedUser);
      if (onProfileUpdated) {
        onProfileUpdated(updatedUser);
      }
      toast.success('Customer profile & delivery address saved!');
      onClose();
    } catch {
      // Offline fallback
      const updatedUser: UserType = {
        ...(currentUser || {
          id: 'cust_local',
          role: 'CUSTOMER',
        }),
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        deliveryAddress: deliveryAddress.trim(),
      };
      setStoredUser(updatedUser);
      if (onProfileUpdated) {
        onProfileUpdated(updatedUser);
      }
      toast.success('Profile saved locally!');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-gray-900">Customer Account</h3>
              <p className="text-xs text-gray-500">Manage profile details & view order history</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-200 bg-gray-50/50 px-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
              activeTab === 'profile'
                ? 'border-emerald-500 text-emerald-700 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile & Address</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('orders');
              fetchOrders();
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-emerald-500 text-emerald-700 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Past Orders</span>
            {pastOrders.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono">
                {pastOrders.length}
              </span>
            )}
          </button>
        </div>

        {/* Tab 1: Profile & Address Form */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Harpreet Kaur"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-sm transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Phone Number (Authenticated)</label>
              <div className="relative flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-100 text-gray-600 text-xs font-mono">
                  <Phone className="w-3.5 h-3.5 mr-1 text-gray-400" />
                  +91
                </span>
                <input
                  type="tel"
                  disabled
                  value={phoneNumber}
                  className="flex-1 bg-gray-50 border border-gray-300 rounded-r-xl px-3 py-2.5 text-xs text-gray-600 font-mono cursor-not-allowed"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Phone number is verified via OTP.</p>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">
                Default Delivery Address *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <textarea
                  required
                  rows={3}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="e.g. House No. 42, Green Avenue, Rail, Punjab 144514"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3 py-2 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-sm transition resize-none"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Used to pre-fill your WhatsApp order message for rapid grocery delivery.
              </p>
            </div>

            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Past Orders List */}
        {activeTab === 'orders' && (
          <div className="p-6 overflow-y-auto space-y-3 flex-1">
            {loadingOrders ? (
              <div className="space-y-3 py-6">
                {[1, 2].map((i) => (
                  <div key={i} className="p-4 rounded-2xl border border-gray-200 animate-pulse space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : pastOrders.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-gray-900">No Past Orders Yet</h4>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Orders placed through ShelfCheck will appear here with live fulfillment statuses.
                </p>
              </div>
            ) : (
              pastOrders.map((order) => {
                const parsedItems = order.items || (order.itemsJson ? JSON.parse(order.itemsJson) : []);

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl border border-gray-200 bg-white shadow-2xs hover:border-gray-300 transition space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-gray-900">{order.orderNumber}</span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          order.status === 'DELIVERED'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : order.status === 'CONFIRMED'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div className="text-xs text-gray-600 flex items-center gap-1.5 font-medium">
                      <span className="text-emerald-600 font-bold">{order.shopName || 'Store'}</span>
                      <span className="text-gray-300">•</span>
                      <span>Total: ₹{order.totalAmount}</span>
                    </div>

                    {parsedItems.length > 0 && (
                      <div className="bg-gray-50 rounded-xl p-2.5 text-[11px] text-gray-600 space-y-1">
                        {parsedItems.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between">
                            <span>
                              {item.name} × {item.quantity} {item.unit}
                            </span>
                            <span className="font-mono text-gray-900 font-semibold">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-[11px] text-gray-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-gray-400" />
                      <span className="truncate">{order.deliveryAddress}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
