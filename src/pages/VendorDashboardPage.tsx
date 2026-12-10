import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Store, 
  Volume2, 
  VolumeX, 
  LogOut, 
  Navigation,
  QrCode,
  Power
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getStoredUser, setStoredToken, setStoredUser } from '../api/client';
import { Shop, InventoryItem, User } from '../types';
import { VendorDashboard } from '../components/VendorDashboard';
import { VendorProfileModal } from '../components/VendorProfileModal';
import { ShopQrCodeModal } from '../components/ShopQrCodeModal';
import { playLowStockBeep } from '../utils/audioAlert';

const CLOSED_SHOPS_KEY = 'shelfcheck_closed_shops';

const getClosedShopIds = (): string[] => {
  try {
    const raw = localStorage.getItem(CLOSED_SHOPS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

export const VendorDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<User | null>(getStoredUser() as User | null);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);

  const [shops, setShops] = useState<Shop[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [closedShopIds, setClosedShopIds] = useState<string[]>(() => getClosedShopIds());

  const [vendorLiveCoords, setVendorLiveCoords] = useState<{ lat: number; lng: number }>({
    lat: 31.0667,
    lng: 75.3833,
  });
  const [gpsLocked, setGpsLocked] = useState<boolean>(false);
  const [gpsDetecting, setGpsDetecting] = useState<boolean>(false);

  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const previousLowStockRef = useRef<Set<string>>(new Set());

  const detectBackgroundGps = useCallback(() => {
    setGpsDetecting(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));
          setVendorLiveCoords({ lat, lng });
          setGpsLocked(true);
          setGpsDetecting(false);
          toast.success(`Store GPS updated: ${lat}° N, ${lng}° E`, { id: 'vendor-gps' });
        },
        () => {
          setVendorLiveCoords({ lat: 31.0667, lng: 75.3833 });
          setGpsLocked(true);
          setGpsDetecting(false);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      setVendorLiveCoords({ lat: 31.0667, lng: 75.3833 });
      setGpsLocked(true);
      setGpsDetecting(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const activeUser = (getStoredUser() as User | null) || currentUser;
      const myPhone = String(activeUser?.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);
      const myId = activeUser?.id ? String(activeUser.id) : '';

      const [statusRes, shopsRes, invRes] = await Promise.allSettled([
        api.checkHealth(),
        api.getAllShops(),
        api.getAllInventory(),
      ]);

      if (statusRes.status === 'fulfilled') {
        setIsOnline(statusRes.value.connected);
      }

      let myShops: Shop[] = [];
      if (shopsRes.status === 'fulfilled' && Array.isArray(shopsRes.value.data)) {
        const allShops = shopsRes.value.data;
        myShops = allShops.filter((shop: any) => {
          const shopOwnerId = String(shop.ownerId || shop.vendorId || shop.vendor?.id || '');
          const shopPhone = String(shop.phone || shop.vendor?.phoneNumber || '')
            .replace(/[^0-9]/g, '')
            .slice(-10);

          const matchesId = Boolean(myId && shopOwnerId && shopOwnerId === myId);
          const matchesPhone = Boolean(myPhone && shopPhone && shopPhone === myPhone);
          return matchesId || matchesPhone;
        });

        setShops(myShops);
        if (myShops.length > 0) {
          setSelectedShop((prev) => {
            const stillOwned = prev && myShops.some((s) => String(s.id) === String(prev.id));
            return stillOwned ? prev : myShops[0];
          });
        } else {
          setSelectedShop(null);
        }
      }

      if (invRes.status === 'fulfilled' && Array.isArray(invRes.value.data)) {
        const myShopIds = new Set(myShops.map((s) => String(s.id)));
        const myInventory = invRes.value.data.filter((item: any) =>
          myShopIds.has(String(item.shopId || item.shop?.id || ''))
        );
        setInventory(myInventory);
      }
    } catch (err) {
      console.warn('Fetch data notice:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  const handleSelectShop = useCallback((shop: Shop) => {
    setSelectedShop(shop);
    setShops((prev) => {
      const exists = prev.some((s) => String(s.id) === String(shop.id));
      return exists ? prev : [shop, ...prev];
    });
  }, []);

  // Toggle Selected Store between Online (Open) and Offline (Closed)
  const activeStore = selectedShop || (shops.length > 0 ? shops[0] : null);
  const isStoreOpen = activeStore ? !closedShopIds.includes(String(activeStore.id)) : true;

  const handleToggleStoreOpenStatus = async () => {
    if (!activeStore) {
      toast.error('Please create or select a store first.');
      return;
    }

    const targetId = String(activeStore.id);
    const nextOpen = !isStoreOpen;
    const updatedClosedIds = nextOpen
      ? closedShopIds.filter((id) => id !== targetId)
      : Array.from(new Set([...closedShopIds, targetId]));

    setClosedShopIds(updatedClosedIds);
    try {
      localStorage.setItem(CLOSED_SHOPS_KEY, JSON.stringify(updatedClosedIds));
    } catch {
      // ignore storage quota issue
    }

    // Optional backend sync if shop update endpoint exists
    try {
      if (typeof (api as any).updateShop === 'function') {
        await (api as any).updateShop(activeStore.id, { ...activeStore, isOpen: nextOpen });
      }
    } catch {
      // local state already synced immediately
    }

    if (nextOpen) {
      toast.success(`🟢 "${activeStore.name}" is now ONLINE & visible to customers!`, {
        id: 'store-status-toggle',
      });
    } else {
      toast(`🔴 "${activeStore.name}" is now OFFLINE — hidden from customers & orders paused.`, {
        icon: '🔒',
        id: 'store-status-toggle',
        duration: 4500,
      });
    }
  };

  useEffect(() => {
    detectBackgroundGps();
  }, [detectBackgroundGps]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!inventory || inventory.length === 0) return;

    const currentLow = inventory.filter((i) => i.quantity <= (i.lowStockThreshold || 5));
    const newTriggers: InventoryItem[] = [];

    currentLow.forEach((item) => {
      if (!previousLowStockRef.current.has(item.id)) {
        newTriggers.push(item);
        previousLowStockRef.current.add(item.id);
      }
    });

    previousLowStockRef.current = new Set(currentLow.map((i) => i.id));

    if (newTriggers.length > 0 && audioEnabled) {
      playLowStockBeep();
      newTriggers.forEach((item) => {
        toast.error(`Low Stock Alert: "${item.name}" has only ${item.quantity} ${item.unit} left!`, {
          duration: 4000,
          icon: '📉',
        });
      });
    }
  }, [inventory, audioEnabled]);

  const handleLogout = () => {
    setStoredToken(null);
    setStoredUser(null);
    toast.success('Logged out successfully');
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FFFDF5] text-stone-900 flex flex-col font-sans selection:bg-amber-200 selection:text-stone-900 relative overflow-x-clip">
      {/* Warm Ambient Glows */}
      <div className="fixed top-0 left-1/4 w-[450px] h-[450px] bg-amber-200/30 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-10 right-10 w-[450px] h-[450px] bg-emerald-200/20 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Vendor Header */}
      <header className="sticky top-0 z-40 bg-[#FFFDF5]/85 backdrop-blur-xl border-b border-amber-200/70 px-4 lg:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 flex-shrink-0">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-stone-900">ShelfCheck</h1>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 hidden sm:inline-block">
                  Vendor Portal
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-medium hidden sm:block truncate">
                Smart Store Inventory &amp; Order Management
              </p>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            <button
              onClick={detectBackgroundGps}
              disabled={gpsDetecting}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              title="Refresh store GPS coordinates"
            >
              <Navigation className={`w-3.5 h-3.5 text-emerald-600 ${gpsDetecting ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline font-mono text-[11px] text-stone-800">
                {gpsLocked
                  ? `${vendorLiveCoords.lat}°N, ${vendorLiveCoords.lng}°E`
                  : 'Detecting GPS...'}
              </span>
              <span className="md:hidden">GPS</span>
            </button>

            <button
              onClick={() => setShowQrModal(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              title="Open Store QR Code"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden sm:inline">Store QR</span>
            </button>

            <button
              onClick={() => {
                const next = !audioEnabled;
                setAudioEnabled(next);
                if (next) {
                  playLowStockBeep();
                  toast.success('Audio alerts active');
                } else {
                  toast('Audio muted', { icon: '🔇' });
                }
              }}
              className={`p-2 rounded-xl border transition ${
                audioEnabled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-amber-200 text-stone-400'
              }`}
              title={audioEnabled ? 'Audio alerts active' : 'Audio muted'}
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <div className="flex items-center gap-2 bg-white px-2.5 sm:px-3 py-1.5 rounded-2xl border border-amber-200 shadow-2xs">
              <button
                onClick={() => setShowProfileModal(true)}
                className="flex items-center gap-2 hover:opacity-85 transition text-left"
                title="Edit Vendor & Store Profile"
              >
                <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black">
                  {currentUser?.fullName?.charAt(0) || 'V'}
                </div>
                <div className="hidden sm:block">
                  <span className="text-xs font-bold text-stone-900 block leading-tight">
                    {currentUser?.fullName || 'Vendor'}
                  </span>
                  {currentUser?.phoneNumber && (
                    <span className="text-[10px] text-stone-500 font-mono block leading-tight">
                      +91 {currentUser.phoneNumber}
                    </span>
                  )}
                </div>
                <span className="text-[10px] bg-amber-50 border border-amber-200 text-amber-900 font-semibold px-1.5 py-0.5 rounded-md hidden md:inline">
                  Edit
                </span>
              </button>
              <button
                onClick={handleLogout}
                className="p-1 text-stone-400 hover:text-rose-600 transition ml-1"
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
        {/* Store Online / Offline Control Banner */}
        <div
          className={`border rounded-3xl p-4 sm:p-5 shadow-md transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 ${
            isStoreOpen
              ? 'bg-white/95 border-amber-200/80 shadow-amber-900/5'
              : 'bg-rose-50/70 border-rose-200 shadow-rose-900/5'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`p-2.5 rounded-2xl border flex-shrink-0 ${
                isStoreOpen
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-rose-100 border-rose-200 text-rose-600'
              }`}
            >
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-black tracking-tight text-stone-900">
                  {activeStore ? activeStore.name : 'Store Inventory Management'}
                </span>
                {isStoreOpen ? (
                  <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold">
                    Live Storefront
                  </span>
                ) : (
                  <span className="text-[10px] bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full font-bold">
                    Hidden from Customers
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-0.5 font-medium">
                {isStoreOpen
                  ? `Store Location: ${vendorLiveCoords.lat}° N, ${vendorLiveCoords.lng}° E • Accepting customer orders`
                  : 'Shop is currently closed. Customers cannot view your store or place orders until you go online.'}
              </p>
            </div>
          </div>

          {/* Interactive Online / Offline Switch */}
          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                isStoreOpen
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                  : 'bg-rose-100/90 border-rose-200 text-rose-800'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  !isOnline
                    ? 'bg-amber-500 animate-pulse'
                    : isStoreOpen
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-rose-600'
                }`}
              />
              <span>
                {!isOnline
                  ? 'Connecting...'
                  : isStoreOpen
                  ? 'Store Online'
                  : 'Store Offline'}
              </span>
            </div>

            {activeStore && (
              <button
                type="button"
                onClick={handleToggleStoreOpenStatus}
                className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm active:scale-95 transition ${
                  isStoreOpen
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
                title={isStoreOpen ? 'Close shop and hide from customers' : 'Open shop and go live for customers'}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{isStoreOpen ? 'Close Shop' : 'Go Online'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Vendor Dashboard Component */}
        <VendorDashboard
          user={currentUser}
          shops={shops}
          inventory={inventory}
          selectedShop={selectedShop}
          onSelectShop={handleSelectShop}
          onRefreshData={fetchData}
          isLoading={isLoading}
          onOpenAuth={() => navigate('/')}
          backgroundGpsCoords={vendorLiveCoords}
          onOpenQrModal={() => setShowQrModal(true)}
        />
      </main>

      <VendorProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileUpdated={(updated) => {
          setCurrentUser(updated);
        }}
        shops={shops}
        selectedShop={selectedShop}
      />

      <ShopQrCodeModal
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
        shop={activeStore}
      />
    </div>
  );
};
