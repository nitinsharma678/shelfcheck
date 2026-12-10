import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Store, 
  MapPin, 
  Navigation, 
  LogOut, 
  ShoppingBag, 
  RefreshCw, 
  FileText,
  Download,
  X,
  CheckCircle2,
  Truck,
  Clock,
  Package
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getStoredUser, setStoredToken, setStoredUser } from '../api/client';
import { Shop, InventoryItem, User, OrderRecord } from '../types';
import { ShopMap } from '../components/ShopMap';
import { CustomerStorefront } from '../components/CustomerStorefront';
import { CartDrawer } from '../components/CartDrawer';
import { CustomerProfileModal } from '../components/CustomerProfileModal';
import { useCart } from '../context/CartContext';
import { calculateHaversineDistance } from '../utils/haversine';
import { downloadOrderReceipt } from '../utils/receiptGenerator';

export const CustomerMapPage: React.FC = () => {
  const navigate = useNavigate();
  const { shopId } = useParams<{ shopId?: string }>();
  const [currentUser, setCurrentUser] = useState<User | null>(getStoredUser() as User | null);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);

  // Customer Live Orders Drawer State
  const [showOrdersDrawer, setShowOrdersDrawer] = useState<boolean>(false);
  const [customerOrders, setCustomerOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const previousOrderStatusRef = useRef<Record<string, string>>({});
  const ordersInitializedRef = useRef<boolean>(false);

  // Track known product IDs to notify customer when new stock arrives
  const seenInventoryIdsRef = useRef<Set<string>>(new Set());
  const catalogInitializedRef = useRef<boolean>(false);

  const { totalItemsCount, totalAmount, setIsCartOpen } = useCart();

  const [shops, setShops] = useState<Shop[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const DEFAULT_PUNJAB_COORDS: [number, number] = [31.0667, 75.3833];
  const [customerLocation, setCustomerLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_PUNJAB_COORDS);
  const [geoStatus, setGeoStatus] = useState<'requesting' | 'acquired' | 'denied' | 'fallback'>('requesting');
  const [geoAddress, setGeoAddress] = useState<string>('Rail, Punjab');

  const fetchData = useCallback(async (silent: boolean = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [shopsRes, invRes] = await Promise.all([
        api.getAllShops(),
        api.getAllInventory(),
      ]);

      const latestShops: Shop[] = Array.isArray(shopsRes.data) ? shopsRes.data : [];
      const latestInventory: InventoryItem[] = Array.isArray(invRes.data) ? invRes.data : [];

      // Detect newly added items from any shop in real time
      if (catalogInitializedRef.current) {
        const newlyAdded = latestInventory.filter(
          (item) => !seenInventoryIdsRef.current.has(String(item.id))
        );

        if (newlyAdded.length === 1) {
          toast.success(
            `🆕 New item "${newlyAdded[0].name}" added${
              newlyAdded[0].shopName ? ` at ${newlyAdded[0].shopName}` : ''
            }!`,
            { id: 'live-catalog-sync', duration: 4000 }
          );
        } else if (newlyAdded.length > 1) {
          toast.success(
            `🆕 ${newlyAdded.length} new products added to nearby stores!`,
            { id: 'live-catalog-sync', duration: 4000 }
          );
        }
      }

      seenInventoryIdsRef.current = new Set(latestInventory.map((i) => String(i.id)));
      catalogInitializedRef.current = true;

      setShops(latestShops);
      setInventory(latestInventory);

      // Keep currently selected shop details synced
      setSelectedShop((prev) => {
        if (!prev) return null;
        const freshMatch = latestShops.find((s) => String(s.id) === String(prev.id));
        return freshMatch || prev;
      });
    } catch (err: unknown) {
      if (!silent) console.warn('Data fetch notice:', err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  const fetchCustomerOrders = useCallback(async (silent: boolean = false) => {
    if (!silent) setLoadingOrders(true);
    try {
      const res = await (api as any).getCustomerOrders();
      const latestOrders: OrderRecord[] = Array.isArray(res?.data) ? res.data : [];

      if (ordersInitializedRef.current) {
        latestOrders.forEach((order) => {
          const idKey = String(order.id);
          const prevStatus = previousOrderStatusRef.current[idKey];
          if (prevStatus && prevStatus !== order.status) {
            toast.success(
              `Order ${order.orderNumber || `#${order.id}`} is now ${order.status}!`,
              { duration: 5000, icon: '📦' }
            );
          }
        });
      }

      const nextStatusMap: Record<string, string> = {};
      latestOrders.forEach((order) => {
        nextStatusMap[String(order.id)] = order.status;
      });
      previousOrderStatusRef.current = nextStatusMap;
      ordersInitializedRef.current = true;
      setCustomerOrders(latestOrders);
    } catch (err) {
      if (!silent) console.warn('Customer orders fetch notice:', err);
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  }, []);

  // Live 10-second background polling for customer orders
  useEffect(() => {
    fetchCustomerOrders(false);
    const intervalId = setInterval(() => {
      fetchCustomerOrders(true);
    }, 10000);

    return () => clearInterval(intervalId);
  }, [fetchCustomerOrders]);

  const detectLiveGeolocation = useCallback(() => {
    setGeoStatus('requesting');

    if (!navigator.geolocation) {
      setGeoStatus('fallback');
      setMapCenter(DEFAULT_PUNJAB_COORDS);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const coords: [number, number] = [lat, lng];

        setCustomerLocation(coords);
        setMapCenter(coords);
        setGeoStatus('acquired');
        setGeoAddress(`Live Location (${lat.toFixed(4)}°, ${lng.toFixed(4)}°)`);
        toast.success('Live location updated!', { id: 'geo-success' });
      },
      () => {
        setGeoStatus('denied');
        setMapCenter(DEFAULT_PUNJAB_COORDS);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, []);

  // Initial load + Real-time 5s background sync for all shops & inventory
  useEffect(() => {
    fetchData(false);
    detectLiveGeolocation();

    const catalogIntervalId = setInterval(() => {
      fetchData(true);
    }, 5000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchData(true);
      }
    };

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'shelfcheck_catalog_sync') {
        fetchData(true);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('storage', handleStorageSync);

    return () => {
      clearInterval(catalogIntervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [fetchData, detectLiveGeolocation]);

  useEffect(() => {
    if (shopId && shops.length > 0) {
      const match = shops.find((s) => String(s.id) === String(shopId));
      if (match) {
        setSelectedShop(match);
        setMapCenter([match.latitude, match.longitude]);
        toast.success(`Opened Store: "${match.name}"`, { id: 'qr-direct-access' });
      }
    }
  }, [shopId, shops]);

  const handleLogout = () => {
    setStoredToken(null);
    setStoredUser(null);
    toast.success('Logged out successfully');
    navigate('/', { replace: true });
  };

  const shopsWithDistance = useMemo(() => {
    const [cLat, cLng] = customerLocation || DEFAULT_PUNJAB_COORDS;
    return shops
      .map((s) => {
        const dist = calculateHaversineDistance(cLat, cLng, s.latitude, s.longitude);
        return {
          ...s,
          distanceMeters: dist.distanceMeters,
          distanceKm: dist.distanceKm,
          formattedDistance: dist.formatted,
        };
      })
      .sort((a, b) => (a.distanceMeters || 0) - (b.distanceMeters || 0));
  }, [shops, customerLocation]);

  const activeOrdersCount = useMemo(
    () => customerOrders.filter((o) => o.status === 'PENDING' || o.status === 'CONFIRMED').length,
    [customerOrders]
  );

  return (
    <div className="min-h-screen bg-[#FFFDF5] text-stone-900 flex flex-col font-sans selection:bg-amber-200 selection:text-stone-900 relative overflow-x-clip">
      {/* Warm Ambient Glows */}
      <div className="fixed top-0 left-1/4 w-[450px] h-[450px] bg-amber-200/30 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-10 right-10 w-[450px] h-[450px] bg-emerald-200/20 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FFFDF5]/85 backdrop-blur-xl border-b border-amber-200/70 px-4 lg:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 flex-shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-stone-900">ShelfCheck</h1>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 hidden sm:inline-block">
                  Customer Portal
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-medium hidden sm:block truncate">
                Nearby Stores &amp; Instant Direct Orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            <button
              onClick={detectLiveGeolocation}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-stone-700 text-xs font-bold flex items-center gap-1.5 border border-amber-200 shadow-2xs transition"
              title="Refresh Live Location"
            >
              <Navigation className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden md:inline">
                {geoStatus === 'acquired' ? 'GPS Active' : 'Locate Me'}
              </span>
            </button>

            {/* My Orders Live Tracking Button */}
            <button
              onClick={() => {
                setShowOrdersDrawer(true);
                fetchCustomerOrders(false);
              }}
              className="relative px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              title="Track Orders & Download Bills"
            >
              <FileText className="w-4 h-4 text-amber-700" />
              <span className="hidden sm:inline">My Orders</span>
              {activeOrdersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black font-mono">
                  {activeOrdersCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition"
              title="View Shopping Basket"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Basket</span>
              {totalItemsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white text-emerald-800 text-[10px] font-black font-mono">
                  {totalItemsCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2 bg-white px-2.5 sm:px-3 py-1.5 rounded-xl border border-amber-200 shadow-2xs">
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-2 hover:opacity-85 transition text-left"
                title="Edit Profile & Delivery Address"
              >
                <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black">
                  {currentUser?.fullName?.charAt(0) || 'C'}
                </div>
                <div className="hidden sm:block">
                  <span className="text-xs font-bold text-stone-900 block leading-tight">
                    {currentUser?.fullName || 'Customer'}
                  </span>
                  {currentUser?.phoneNumber && (
                    <span className="text-[10px] text-stone-500 font-mono block leading-tight">
                      +91 {currentUser.phoneNumber}
                    </span>
                  )}
                </div>
              </button>
              <button
                onClick={handleLogout}
                className="p-1 text-stone-400 hover:text-red-500 transition ml-1"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 space-y-6">
        {/* Location & Live Sync Bar */}
        <div className="bg-white/90 border border-amber-200/80 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex-shrink-0">
              <Navigation className={`w-4 h-4 ${geoStatus === 'requesting' ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-stone-900">Your Location:</span>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {geoAddress}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700 bg-emerald-50/80 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Live Stock Auto-Sync
                </span>
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Showing live neighborhood stores sorted by distance • Catalog updates automatically
              </p>
            </div>
          </div>

          <button
            onClick={() => fetchData(false)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 transition flex items-center gap-1.5 text-xs font-bold self-end sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync Now</span>
          </button>
        </div>

        {/* Live Neighborhood Store Map */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-black text-stone-900 uppercase tracking-wider">
                Neighborhood Store Map
              </h2>
            </div>
            <span className="text-xs text-stone-500 font-bold">
              {shopsWithDistance.length} {shopsWithDistance.length === 1 ? 'Store' : 'Stores'} Nearby
            </span>
          </div>

          <div className="relative h-[340px] sm:h-[400px] lg:h-[450px] w-full bg-white rounded-3xl border border-amber-200/80 shadow-lg shadow-amber-900/5 overflow-hidden">
            <ShopMap
              shops={shopsWithDistance}
              selectedShop={selectedShop}
              onSelectShop={(shop) => {
                setSelectedShop(shop);
                toast(`Selected "${shop.name}"`, { icon: '🏪' });
              }}
              center={mapCenter}
              zoom={13}
              userLocation={customerLocation}
              locationLabel="Your Current Location"
            />
          </div>
        </section>

        {/* Storefront & Inventory */}
        <section>
          <CustomerStorefront
            shops={shopsWithDistance}
            inventory={inventory}
            selectedShop={selectedShop}
            onSelectShop={setSelectedShop}
            isLoading={isLoading}
            onOpenVendorMode={() => navigate('/vendor-dashboard')}
          />
        </section>
      </main>

      {/* Floating Cart Button */}
      {totalItemsCount > 0 && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={() => setIsCartOpen(true)}
            className="flex items-center gap-3 px-5 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-xl active:scale-95 transition font-bold text-xs"
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-amber-400 text-stone-950 text-[10px] font-black rounded-full flex items-center justify-center">
                {totalItemsCount}
              </span>
            </div>
            <span>View Basket • ₹{totalAmount.toFixed(2)}</span>
          </button>
        </div>
      )}

      {/* My Orders & Live Status Tracking Drawer */}
      {showOrdersDrawer && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
            <div className="w-screen max-w-lg bg-[#FFFDF5] shadow-2xl flex flex-col border-l border-amber-200">
              {/* Drawer Header */}
              <div className="px-6 py-5 border-b border-amber-200/80 flex items-center justify-between bg-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-stone-900">My Orders &amp; Live Status</h3>
                    <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Auto-updating every 10s
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => fetchCustomerOrders(false)}
                    className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition"
                    title="Refresh Orders"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={() => setShowOrdersDrawer(false)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Orders List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {loadingOrders && customerOrders.length === 0 ? (
                  <div className="space-y-3">
                    {[1, 2].map((n) => (
                      <div key={n} className="bg-white border border-amber-200/70 rounded-2xl p-5 animate-pulse space-y-3">
                        <div className="h-4 bg-amber-100 rounded w-1/3" />
                        <div className="h-3 bg-amber-50 rounded w-2/3" />
                      </div>
                    ))}
                  </div>
                ) : customerOrders.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8">
                    <div className="w-16 h-16 rounded-2xl bg-amber-100/70 flex items-center justify-center text-amber-600 mb-4">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h4 className="text-base font-black text-stone-900 mb-1">No Orders Yet</h4>
                    <p className="text-xs text-stone-500 max-w-xs mb-5">
                      Place your first order from any nearby store to track live status and download receipts here.
                    </p>
                    <button
                      onClick={() => setShowOrdersDrawer(false)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition"
                    >
                      Browse Nearby Stores
                    </button>
                  </div>
                ) : (
                  customerOrders.map((order) => {
                    let itemsList: any[] = [];
                    try {
                      itemsList = Array.isArray(order.items)
                        ? order.items
                        : order.itemsJson
                        ? JSON.parse(order.itemsJson)
                        : [];
                    } catch {
                      itemsList = [];
                    }

                    const isCancelled = order.status === 'CANCELLED';
                    const isConfirmedOrDone =
                      order.status === 'CONFIRMED' || order.status === 'DELIVERED';
                    const isDelivered = order.status === 'DELIVERED';

                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-amber-200/80 rounded-2xl p-4.5 shadow-sm space-y-3.5"
                      >
                        {/* Top Row */}
                        <div className="flex items-start justify-between gap-2 border-b border-amber-100 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-black text-stone-900">
                                {order.orderNumber || `ORD-${order.id}`}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                  isDelivered
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : order.status === 'CONFIRMED'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : isCancelled
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-stone-700 mt-1">
                              {order.shopName || 'Neighborhood Store'}
                            </p>
                            <span className="text-[10px] text-stone-400 font-mono block">
                              {order.createdAt ? new Date(order.createdAt).toLocaleString() : ''}
                            </span>
                          </div>

                          <button
                            onClick={() => downloadOrderReceipt(order)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1.5 transition flex-shrink-0"
                            title="Download / Print PDF Receipt"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Receipt / Bill</span>
                          </button>
                        </div>

                        {/* 3-Step Live Progress Bar */}
                        {!isCancelled && (
                          <div className="grid grid-cols-3 gap-2 pt-0.5">
                            <div className="flex flex-col items-center text-center">
                              <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center mb-1">
                                <Clock className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-[10px] font-bold text-emerald-800">Placed</span>
                            </div>

                            <div className="flex flex-col items-center text-center">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center mb-1 transition ${
                                  isConfirmedOrDone
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-stone-100 text-stone-400'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </div>
                              <span
                                className={`text-[10px] font-bold ${
                                  isConfirmedOrDone ? 'text-emerald-800' : 'text-stone-400'
                                }`}
                              >
                                Confirmed
                              </span>
                            </div>

                            <div className="flex flex-col items-center text-center">
                              <div
                                className={`w-7 h-7 rounded-full flex items-center justify-center mb-1 transition ${
                                  isDelivered
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-stone-100 text-stone-400'
                                }`}
                              >
                                <Truck className="w-3.5 h-3.5" />
                              </div>
                              <span
                                className={`text-[10px] font-bold ${
                                  isDelivered ? 'text-emerald-800' : 'text-stone-400'
                                }`}
                              >
                                Delivered
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Ordered Items Summary */}
                        <div className="bg-[#FFFDF8] rounded-xl p-3 border border-amber-200/60 space-y-1.5 text-xs">
                          {itemsList.map((item: any, idx: number) => (
                            <div key={idx} className="flex justify-between text-stone-700">
                              <span>
                                {item.name}{' '}
                                <span className="text-stone-400 font-mono text-[11px]">
                                  × {item.quantity} {item.unit || 'pcs'}
                                </span>
                              </span>
                              <span className="font-mono font-bold text-stone-900">
                                ₹{Number(item.price) * Number(item.quantity)}
                              </span>
                            </div>
                          ))}
                          <div className="pt-1.5 border-t border-amber-200/80 flex justify-between font-black text-stone-900">
                            <span>Total Paid (COD / UPI)</span>
                            <span className="text-emerald-600 font-mono">₹{order.totalAmount}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <CartDrawer deliveryAddress={currentUser?.deliveryAddress || geoAddress} />

      <CustomerProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileUpdated={(updated) => setCurrentUser(updated)}
      />

      <footer className="py-5 text-center text-xs text-stone-500 border-t border-amber-200/60 bg-[#FFFDF5] mt-12">
        © {new Date().getFullYear()} ShelfCheck • Neighborhood Store Platform
      </footer>
    </div>
  );
};
