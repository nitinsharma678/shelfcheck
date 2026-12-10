import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  Store, 
  Package, 
  Plus, 
  Camera, 
  Sparkles, 
  AlertTriangle, 
  Volume2, 
  MapPin, 
  DollarSign, 
  Layers, 
  Check, 
  Minus,
  RefreshCw,
  Navigation,
  BarChart3,
  PieChart as PieChartIcon,
  ShoppingBag,
  CheckCircle2,
  Truck,
  Mic,
  QrCode
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import { Shop, InventoryItem, User, OrderRecord, OrderStatus } from '../types';
import { CameraScanner } from './CameraScanner';
import { EmptyState } from './EmptyState';
import { InventoryTableSkeleton } from './SkeletonLoader';
import { VoiceInputModal } from './VoiceInputModal';
import { ParsedVoiceItem } from '../utils/voiceParser';
import { playLowStockBeep } from '../utils/audioAlert';

interface VendorDashboardProps {
  user: User | null;
  shops: Shop[];
  inventory: InventoryItem[];
  selectedShop: Shop | null;
  onSelectShop: (shop: Shop) => void;
  onRefreshData: () => Promise<void>;
  isLoading: boolean;
  onOpenAuth: () => void;
  backgroundGpsCoords?: { lat: number; lng: number };
  onOpenQrModal?: () => void;
  clickedCoords?: { lat: number; lng: number } | null;
  manualMarkerActive?: boolean;
  onToggleManualMarker?: (active: boolean, initialCoords?: [number, number]) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Grocery': '#10b981',
  'Dairy': '#0ea5e9',
  'Beverages': '#f59e0b',
  'Snacks': '#8b5cf6',
  'Personal Care': '#ec4899',
  'Household': '#78716c',
  'Other': '#14b8a6',
};

export const VendorDashboard: React.FC<VendorDashboardProps> = ({
  user,
  shops,
  inventory,
  selectedShop,
  onSelectShop,
  onRefreshData,
  isLoading,
  onOpenAuth,
  backgroundGpsCoords,
  onOpenQrModal,
  clickedCoords,
  manualMarkerActive = false,
  onToggleManualMarker,
}) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'add_item' | 'analytics' | 'orders' | 'new_shop'>('inventory');
  const [showScanner, setShowScanner] = useState<boolean>(false);
  const [showVoiceModal, setShowVoiceModal] = useState<boolean>(false);
  const [audioEnabled] = useState<boolean>(true);

  const [tableSearch, setTableSearch] = useState('');
  const [tableCategory, setTableCategory] = useState('all');

  const [vendorOrders, setVendorOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const hasInitializedOrdersRef = useRef<boolean>(false);

  // Add Item Form State
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('Grocery');
  const [itemSku, setItemSku] = useState('');
  const [itemPrice, setItemPrice] = useState<number | ''>(99);
  const [itemQuantity, setItemQuantity] = useState<number | ''>(12);
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemThreshold, setItemThreshold] = useState<number>(5);
  const [submittingItem, setSubmittingItem] = useState(false);

  // New Shop Form State
  const [shopName, setShopName] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopCategory, setShopCategory] = useState('Supermarket & Grocery');
  const [shopPhone, setShopPhone] = useState(
    user?.phoneNumber ? `+91 ${user.phoneNumber}` : ''
  );
  const [shopDescription, setShopDescription] = useState('Neighborhood store supplying fresh daily staples.');
  const [shopLat, setShopLat] = useState<number>(backgroundGpsCoords?.lat ?? clickedCoords?.lat ?? 31.0667);
  const [shopLng, setShopLng] = useState<number>(backgroundGpsCoords?.lng ?? clickedCoords?.lng ?? 75.3833);
  const [fetchingGeo, setFetchingGeo] = useState<boolean>(false);
  const [submittingShop, setSubmittingShop] = useState(false);

  useEffect(() => {
    if (backgroundGpsCoords) {
      setShopLat(Number(backgroundGpsCoords.lat.toFixed(4)));
      setShopLng(Number(backgroundGpsCoords.lng.toFixed(4)));
    } else if (clickedCoords) {
      setShopLat(Number(clickedCoords.lat.toFixed(4)));
      setShopLng(Number(clickedCoords.lng.toFixed(4)));
    }
  }, [backgroundGpsCoords, clickedCoords]);

  const fetchLiveShopCoordinates = (silent: boolean = false) => {
    if (!navigator.geolocation) {
      if (!silent) toast.error('Location detection not supported by your browser');
      return;
    }

    setFetchingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(4));
        const lng = Number(position.coords.longitude.toFixed(4));
        setShopLat(lat);
        setShopLng(lng);
        setFetchingGeo(false);
        toast.success(`Live Shop Location Detected: ${lat}° N, ${lng}° E`, { id: 'vendor-geo' });
      },
      (error) => {
        setFetchingGeo(false);
        const fallbackMsg = error.code === error.PERMISSION_DENIED
          ? 'Location permission denied. Using default coordinates.'
          : 'Unable to acquire GPS signal. Using default coordinates.';
        if (!silent) {
          toast(fallbackMsg, { icon: '📍', id: 'vendor-geo-fallback' });
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    seenOrderIdsRef.current = new Set();
    hasInitializedOrdersRef.current = false;
  }, [selectedShop?.id]);

  const fetchOrders = useCallback(async (silent: boolean = false) => {
    const targetShop = selectedShop || (shops.length > 0 ? shops[0] : null);
    if (!targetShop) return;

    if (!silent) setLoadingOrders(true);
    try {
      const res = await api.getShopOrders(targetShop.id);
      const latestOrders: OrderRecord[] = Array.isArray(res.data) ? res.data : [];

      if (hasInitializedOrdersRef.current) {
        const newOrders = latestOrders.filter(
          (o) => !seenOrderIdsRef.current.has(String(o.id))
        );

        if (newOrders.length > 0) {
          if (audioEnabled) {
            playLowStockBeep();
          }
          newOrders.forEach((order) => {
            toast.success(
              `🔔 New Order from ${order.customerName} — ₹${order.totalAmount}!`,
              { duration: 6000 }
            );
          });
          onRefreshData();
        }
      }

      seenOrderIdsRef.current = new Set(latestOrders.map((o) => String(o.id)));
      hasInitializedOrdersRef.current = true;
      setVendorOrders(latestOrders);
    } catch (err) {
      if (!silent) console.warn('Orders fetch error:', err);
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  }, [selectedShop, shops, audioEnabled, onRefreshData]);

  useEffect(() => {
    fetchOrders(false);
    const intervalId = setInterval(() => {
      fetchOrders(true);
    }, 10000);

    return () => clearInterval(intervalId);
  }, [fetchOrders]);

  const handleUpdateOrderStatus = async (orderId: string | number, nextStatus: OrderStatus) => {
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      setVendorOrders((prev) =>
        prev.map((o) => (String(o.id) === String(orderId) ? { ...o, status: nextStatus } : o))
      );
      toast.success(`Order updated to ${nextStatus}!`);
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to update order status');
    }
  };

  useEffect(() => {
    if (activeTab === 'new_shop' && !clickedCoords) {
      fetchLiveShopCoordinates(true);
    }
  }, [activeTab, clickedCoords]);

  const handleScanComplete = (data: {
    name: string;
    quantity: number;
    category: string;
    sku: string;
    estimatedPrice: number;
    unit: string;
  }) => {
    setItemName(data.name);
    setItemQuantity(data.quantity);
    setItemCategory(data.category);
    setItemSku(data.sku);
    setItemPrice(data.estimatedPrice);
    setItemUnit(data.unit);
    setActiveTab('add_item');
    toast.success(`Scanned: "${data.name}" (Qty: ${data.quantity}) auto-filled!`);
  };

  const handleBulkScanComplete = async (items: Array<{
    name: string;
    quantity: number;
    category: string;
    sku: string;
    estimatedPrice: number;
    unit: string;
  }>) => {
    if (!selectedShop && shops.length === 0) {
      toast.error('Please create or select a store first before uploading bill items.');
      setActiveTab('new_shop');
      return;
    }

    const targetShopId = selectedShop ? selectedShop.id : shops[0].id;
    let addedCount = 0;

    for (const item of items) {
      try {
        await api.addInventory({
          shopId: targetShopId,
          name: item.name.trim(),
          category: item.category || 'Grocery',
          sku: item.sku || `SKU-${Date.now().toString().slice(-6)}`,
          price: Number(item.estimatedPrice) || 10,
          quantity: Number(item.quantity) || 1,
          unit: item.unit || 'pcs',
          lowStockThreshold: 5,
        });
        addedCount++;
      } catch (err) {
        console.warn(`Failed to add ${item.name}:`, err);
      }
    }

    if (addedCount > 0) {
      await onRefreshData();
      setActiveTab('inventory');
      toast.success(`🎉 ${addedCount} bill items verified & added to store stock!`);
    } else {
      toast.error('Could not upload bill items. Please try again.');
    }
  };

  const handleVoiceData = (data: ParsedVoiceItem) => {
    setItemName(data.name);
    setItemQuantity(data.quantity);
    setItemCategory(data.category);
    setItemPrice(data.price || 99);
    setItemUnit(data.unit);
    setItemSku(`SKU-${Date.now().toString().slice(-6)}`);
    setActiveTab('add_item');
    toast.success(`Voice Added: "${data.name}" (${data.quantity} ${data.unit}) auto-filled!`);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShop && shops.length === 0) {
      toast.error('Please create or select a shop first before adding inventory.');
      setActiveTab('new_shop');
      return;
    }

    const targetShopId = selectedShop ? selectedShop.id : shops[0].id;

    if (!itemName || itemQuantity === '' || itemPrice === '') {
      toast.error('Please complete all required fields.');
      return;
    }

    setSubmittingItem(true);
    try {
      await api.addInventory({
        shopId: targetShopId,
        name: itemName,
        category: itemCategory,
        sku: itemSku || `SKU-${Date.now().toString().slice(-6)}`,
        price: Number(itemPrice),
        quantity: Number(itemQuantity),
        unit: itemUnit,
        lowStockThreshold: Number(itemThreshold) || 5,
      });

      toast.success(`Item "${itemName}" added to inventory!`);
      await onRefreshData();
      setItemName('');
      setItemSku('');
      setActiveTab('inventory');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to add item');
    } finally {
      setSubmittingItem(false);
    }
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName || !shopAddress) {
      toast.error('Store name and address are required.');
      return;
    }

    setSubmittingShop(true);
    try {
      const res = await api.createShop({
        name: shopName,
        description: shopDescription,
        address: shopAddress,
        phone: shopPhone,
        category: shopCategory,
        latitude: shopLat,
        longitude: shopLng,
      });

      toast.success(`Store "${shopName}" registered and pinned on map!`);
      await onRefreshData();
      if (res.data) {
        onSelectShop(res.data);
      }
      setActiveTab('inventory');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to register shop');
    } finally {
      setSubmittingShop(false);
    }
  };

  const handleStockUpdate = async (item: InventoryItem, delta: number) => {
    const nextQty = Math.max(0, item.quantity + delta);
    try {
      await api.updateStock(item.id, nextQty);
      if (nextQty <= (item.lowStockThreshold || 5) && audioEnabled) {
        playLowStockBeep();
      }
      await onRefreshData();
      toast.success(`Stock for "${item.name}" updated to ${nextQty}`, { id: 'stock-update' });
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to update stock');
    }
  };

  const filteredInventory = inventory.filter((item) => {
    if (!selectedShop) return true;
    return item.shopId === selectedShop.id;
  });

  const barChartData = useMemo(() => {
    return filteredInventory.slice(0, 10).map((item) => ({
      name: item.name.length > 14 ? item.name.slice(0, 12) + '...' : item.name,
      fullName: item.name,
      stock: item.quantity,
      threshold: item.lowStockThreshold || 5,
      price: item.price,
    }));
  }, [filteredInventory]);

  const pieChartData = useMemo(() => {
    const categoryCounts: Record<string, number> = {};
    filteredInventory.forEach((item) => {
      const cat = item.category || 'Other';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + item.quantity;
    });

    return Object.entries(categoryCounts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [filteredInventory]);

  const totalInventoryUnits = filteredInventory.reduce((acc, i) => acc + i.quantity, 0);
  const totalInventoryValue = filteredInventory.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const lowStockCount = filteredInventory.filter((i) => i.quantity <= (i.lowStockThreshold || 5)).length;

  const displayedTableInventory = useMemo(() => {
    return filteredInventory.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
        item.sku.toLowerCase().includes(tableSearch.toLowerCase()) ||
        item.category.toLowerCase().includes(tableSearch.toLowerCase());
      const matchesCategory =
        tableCategory === 'all' || item.category.toLowerCase() === tableCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [filteredInventory, tableSearch, tableCategory]);

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-full overflow-x-clip">
      {/* Action Bar & Tab Ribbon (2-Row Zero-Overlap Layout) */}
      <div className="bg-white/90 backdrop-blur-xl border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5 space-y-3.5 w-full max-w-full">
        {/* Top Row: Store Selector + Quick Action Buttons */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 w-full">
          {/* Active Store Selector */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white shadow-md shadow-amber-500/20 flex-shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="text-xs font-bold text-stone-900 flex-shrink-0">Current Store:</span>
                {shops.length > 0 ? (
                  <select
                    value={selectedShop?.id || ''}
                    onChange={(e) => {
                      const shop = shops.find((s) => s.id === e.target.value);
                      if (shop) onSelectShop(shop);
                    }}
                    className="w-full sm:w-auto sm:max-w-[280px] md:max-w-[320px] truncate text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
                  >
                    {shops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.address})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-amber-800 font-bold bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200 w-fit">
                    No stores created yet
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-500 mt-1 font-medium truncate">
                Live Store &amp; Inventory Management
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
            <button
              onClick={() => setShowScanner(true)}
              className="px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition whitespace-nowrap"
              title="Scan item barcode/packaging or full bill with Camera"
            >
              <Camera className="w-4 h-4 text-white" />
              <span>AI Scanner</span>
            </button>

            <button
              onClick={() => setShowVoiceModal(true)}
              className="px-3.5 py-2 rounded-2xl bg-[#FFFDF8] hover:bg-amber-50 border border-amber-200 text-stone-800 font-bold text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition whitespace-nowrap"
              title="Add Inventory by Voice"
            >
              <Mic className="w-4 h-4 text-amber-600" />
              <span>Voice Add</span>
            </button>

            {onOpenQrModal && (
              <button
                onClick={onOpenQrModal}
                className="px-3 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition whitespace-nowrap"
                title="Show Store QR Code"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-700" />
                <span>Store QR</span>
              </button>
            )}

            <button
              onClick={() => {
                playLowStockBeep();
                toast('Playing low-stock alert sound', { icon: '🔔' });
              }}
              className="p-2 rounded-2xl bg-[#FFFDF8] border border-amber-200 text-stone-600 hover:text-emerald-600 hover:border-emerald-300 shadow-2xs transition flex-shrink-0"
              title="Test Low-Stock Alert Sound"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Row: Segmented Tab Switcher */}
        <div className="pt-3 border-t border-amber-100/80 flex items-center justify-between">
          <div className="flex items-center gap-1.5 bg-amber-50/90 p-1 rounded-2xl border border-amber-200/70 overflow-x-auto w-full sm:w-auto max-w-full">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex-shrink-0 transition ${
                activeTab === 'inventory'
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Overview ({filteredInventory.length})
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 transition ${
                activeTab === 'analytics'
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 transition ${
                activeTab === 'orders'
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Orders</span>
              {vendorOrders.filter((o) => o.status === 'PENDING').length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
              )}
            </button>

            <button
              onClick={() => setActiveTab('add_item')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 transition ${
                activeTab === 'add_item'
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>Add Item</span>
            </button>

            <button
              onClick={() => setActiveTab('new_shop')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 transition ${
                activeTab === 'new_shop'
                  ? 'bg-white text-stone-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-emerald-600" />
              <span>New Store</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Overview Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          <div className="grid grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Fast AI & Voice Intake Hub */}
            <div className="col-span-12 lg:col-span-5 bg-white/95 border border-amber-200/80 shadow-md shadow-amber-900/5 rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex-shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <h3 className="text-sm font-black text-stone-900 tracking-tight truncate">
                      AI &amp; Voice Operations
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200 flex-shrink-0">
                    Quick Add
                  </span>
                </div>
                <p className="text-xs text-stone-500 leading-relaxed font-medium">
                  Upload a supplier bill or scan product packaging with your camera, or speak natural grocery commands to add stock instantly.
                </p>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button
                    onClick={() => setShowScanner(true)}
                    className="p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white flex flex-col items-start justify-between shadow-md shadow-emerald-600/20 active:scale-95 transition"
                  >
                    <Camera className="w-5 h-5 mb-2 text-white" />
                    <div>
                      <span className="text-xs font-black block text-left">AI Bill / Camera</span>
                      <span className="text-[10px] text-emerald-100 block text-left">Bulk Bill &amp; Scan</span>
                    </div>
                  </button>

                  <button
                    onClick={() => setShowVoiceModal(true)}
                    className="p-3.5 rounded-2xl bg-[#FFFDF8] hover:bg-amber-50 border border-amber-200 text-stone-900 flex flex-col items-start justify-between shadow-2xs active:scale-95 transition"
                  >
                    <Mic className="w-5 h-5 mb-2 text-amber-600" />
                    <div>
                      <span className="text-xs font-black block text-left">Voice Ingest</span>
                      <span className="text-[10px] text-stone-500 block text-left">Voice Command</span>
                    </div>
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-amber-100 flex items-center justify-between gap-2 text-[11px] text-stone-500">
                <span className="flex items-center gap-1.5 font-medium truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span className="truncate">
                    Try: <em className="text-stone-800 font-semibold not-italic">"Add 10 packets of Milk"</em>
                  </span>
                </span>
                {onOpenQrModal && (
                  <button
                    onClick={onOpenQrModal}
                    className="text-emerald-700 hover:text-emerald-800 font-bold underline flex-shrink-0"
                  >
                    Store QR
                  </button>
                )}
              </div>
            </div>

            {/* Metrics Quad */}
            <div className="col-span-12 lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-stone-500 gap-1">
                  <span className="text-xs font-bold">Cataloged SKUs</span>
                  <Package className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight font-mono block">
                    {filteredInventory.length}
                  </span>
                  <span className="text-[10px] text-stone-400 block mt-1 font-medium">Active products</span>
                </div>
              </div>

              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-stone-500 gap-1">
                  <span className="text-xs font-bold">In-Stock Units</span>
                  <Layers className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight font-mono block">
                    {totalInventoryUnits}
                  </span>
                  <span className="text-[10px] text-stone-400 block mt-1 font-medium">Available inventory</span>
                </div>
              </div>

              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-stone-500 gap-1">
                  <span className="text-xs font-bold">Low Stock Radar</span>
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                </div>
                <div>
                  <span className={`text-2xl sm:text-3xl font-black tracking-tight font-mono block ${lowStockCount > 0 ? 'text-amber-600' : 'text-stone-900'}`}>
                    {lowStockCount}
                  </span>
                  <span className="text-[10px] text-stone-400 block mt-1 font-medium">≤5 units remaining</span>
                </div>
              </div>

              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between text-stone-500 gap-1">
                  <span className="text-xs font-bold">Shelf Valuation</span>
                  <DollarSign className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                </div>
                <div>
                  <span className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight font-mono block">
                    ₹{totalInventoryValue.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-stone-400 block mt-1 font-medium">Retail total</span>
                </div>
              </div>
            </div>
          </div>

          {/* Analytics Pulse */}
          {filteredInventory.length > 0 && (
            <div className="grid grid-cols-12 gap-5">
              <div className="col-span-12 lg:col-span-7 bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-6 shadow-md shadow-amber-900/5 space-y-3">
                <div>
                  <h4 className="text-sm font-black text-stone-900 tracking-tight flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    Live Shelf Stock Levels
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium">
                    Red dashed marker highlights low-stock alert threshold (5 units)
                  </p>
                </div>

                <div className="h-64 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fef3c7" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10, fill: '#78716c' }} 
                        interval={0} 
                        angle={-25} 
                        textAnchor="end" 
                      />
                      <YAxis tick={{ fontSize: 10, fill: '#78716c' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#ffffff', 
                          borderColor: '#fde68a', 
                          borderRadius: '16px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)' 
                        }} 
                      />
                      <ReferenceLine y={5} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Low (5)', fill: '#ef4444', fontSize: 10, position: 'right' }} />
                      <Bar dataKey="stock" fill="#10b981" radius={[8, 8, 0, 0]} name="Stock Units" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="col-span-12 lg:col-span-5 bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-6 shadow-md shadow-amber-900/5 space-y-3">
                <div>
                  <h4 className="text-sm font-black text-stone-900 tracking-tight flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-emerald-600" />
                    Department Share
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium">
                    Category split across grocery &amp; staples
                  </p>
                </div>

                <div className="h-64 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                        nameKey="name"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={CATEGORY_COLORS[entry.name] || '#10b981'} 
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#ffffff', 
                          borderColor: '#fde68a', 
                          borderRadius: '16px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)' 
                        }} 
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36} 
                        iconType="circle" 
                        wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Inventory Catalog Table */}
          <div className="bg-white/95 border border-amber-200/80 rounded-3xl overflow-hidden shadow-md shadow-amber-900/5">
            <div className="p-4 sm:p-5 border-b border-amber-100 bg-amber-50/40 flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative w-full md:w-72">
                <input
                  type="text"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Search catalog by name, category, or SKU..."
                  className="w-full bg-white border border-amber-200 rounded-2xl px-4 py-2 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                {['all', 'Grocery', 'Dairy', 'Beverages', 'Snacks', 'Personal Care'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setTableCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize whitespace-nowrap flex-shrink-0 transition ${
                      tableCategory === cat
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white text-stone-600 hover:text-stone-900 border border-amber-200/70 hover:bg-amber-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <InventoryTableSkeleton />
            ) : filteredInventory.length === 0 ? (
              <EmptyState
                type="inventory"
                title={
                  shops.length === 0
                    ? 'No Store Created Yet'
                    : `No Inventory in "${selectedShop?.name || 'Selected Shop'}"`
                }
                description={
                  shops.length === 0
                    ? 'Register your store first to begin listing grocery products.'
                    : 'Start stocking your shelves by clicking "Add Item" or scanning a bill using the AI Scanner.'
                }
                actionText={shops.length === 0 ? 'Create Store on Map' : 'Add First Product'}
                onAction={() => setActiveTab(shops.length === 0 ? 'new_shop' : 'add_item')}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[600px]">
                  <thead className="bg-amber-50/60 border-b border-amber-100 text-stone-500 font-mono uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3.5 px-5 font-bold">Product / SKU</th>
                      <th className="py-3.5 px-5 font-bold">Category</th>
                      <th className="py-3.5 px-5 font-bold">Unit Price</th>
                      <th className="py-3.5 px-5 font-bold text-center">Stock Level</th>
                      <th className="py-3.5 px-5 font-bold text-center">Quick Adjust</th>
                      <th className="py-3.5 px-5 font-bold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100/70">
                    {displayedTableInventory.map((item) => {
                      const isLowStock = item.quantity <= (item.lowStockThreshold || 5);
                      const isOutOfStock = item.quantity === 0;

                      return (
                        <tr 
                          key={item.id} 
                          className="hover:bg-amber-50/40 transition group"
                        >
                          <td className="py-3.5 px-5">
                            <span className="font-black text-stone-900 block tracking-tight group-hover:text-emerald-700 transition">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-stone-400 font-mono">{item.sku}</span>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200/60">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 font-black text-stone-900 font-mono text-sm">
                            ₹{item.price}{' '}
                            <span className="text-[10px] text-stone-400 font-normal font-sans">
                              /{item.unit}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            <span
                              className={`font-mono font-black text-sm ${
                                isOutOfStock
                                  ? 'text-rose-600'
                                  : isLowStock
                                  ? 'text-amber-600'
                                  : 'text-emerald-600'
                              }`}
                            >
                              {item.quantity}
                            </span>
                            <span className="text-[10px] text-stone-400 block font-sans font-medium">
                              {item.unit}
                            </span>
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleStockUpdate(item, -1)}
                                className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/70 text-stone-800 font-bold flex items-center justify-center active:scale-90 transition"
                                title="Decrease stock by 1"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleStockUpdate(item, 1)}
                                className="w-8 h-8 rounded-xl bg-amber-50 hover:bg-emerald-100 border border-amber-200/70 text-stone-800 hover:text-emerald-800 font-bold flex items-center justify-center active:scale-90 transition"
                                title="Increase stock by 1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <AlertTriangle className="w-3 h-3" />
                                Out of Stock
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <AlertTriangle className="w-3 h-3" />
                                Low Stock (≤{item.lowStockThreshold || 5})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <Check className="w-3 h-3" />
                                Healthy Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-bold">Total Unique Products</span>
                <Package className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight font-mono">
                {filteredInventory.length}
              </span>
              <span className="text-[11px] text-stone-400 block mt-1 font-medium">Active SKUs cataloged</span>
            </div>

            <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-bold">Total Stock Units</span>
                <Layers className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight font-mono">
                {totalInventoryUnits}
              </span>
              <span className="text-[11px] text-stone-400 block mt-1 font-medium">Units available for sale</span>
            </div>

            <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-bold">Low Stock Alerts</span>
                <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              </div>
              <span className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${lowStockCount > 0 ? 'text-amber-600' : 'text-stone-900'}`}>
                {lowStockCount}
              </span>
              <span className="text-[11px] text-stone-400 block mt-1 font-medium">Items ≤ 5 units left</span>
            </div>

            <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-4 sm:p-5 shadow-md shadow-amber-900/5">
              <div className="flex items-center justify-between text-stone-500 mb-2">
                <span className="text-xs font-bold">Total Valuation</span>
                <DollarSign className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              </div>
              <span className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight font-mono">
                ₹{totalInventoryValue.toLocaleString()}
              </span>
              <span className="text-[11px] text-stone-400 block mt-1 font-medium">Retail shelf value</span>
            </div>
          </div>

          {filteredInventory.length === 0 ? (
            <EmptyState
              type="inventory"
              title="No Inventory Data for Analytics"
              description="Add products to your store to view interactive stock levels and category distribution."
              actionText="Add Product"
              onAction={() => setActiveTab('add_item')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-6 shadow-md shadow-amber-900/5 space-y-3">
                <div>
                  <h4 className="text-sm font-black text-stone-900 tracking-tight flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    Inventory Levels by Product
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium">
                    Red dashed line indicates Low Stock threshold (5 units)
                  </p>
                </div>

                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#fef3c7" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10, fill: '#78716c' }} 
                        interval={0} 
                        angle={-25} 
                        textAnchor="end" 
                      />
                      <YAxis tick={{ fontSize: 10, fill: '#78716c' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#ffffff', 
                          borderColor: '#fde68a', 
                          borderRadius: '16px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)' 
                        }} 
                      />
                      <ReferenceLine y={5} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Low Stock (5)', fill: '#ef4444', fontSize: 10, position: 'right' }} />
                      <Bar dataKey="stock" fill="#10b981" radius={[8, 8, 0, 0]} name="Stock Units" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-6 shadow-md shadow-amber-900/5 space-y-3">
                <div>
                  <h4 className="text-sm font-black text-stone-900 tracking-tight flex items-center gap-2">
                    <PieChartIcon className="w-4 h-4 text-emerald-600" />
                    Category Distribution
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium">
                    Share of stock by grocery department
                  </p>
                </div>

                <div className="h-72 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={3}
                        dataKey="value"
                        nameKey="name"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={CATEGORY_COLORS[entry.name] || '#10b981'} 
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#ffffff', 
                          borderColor: '#fde68a', 
                          borderRadius: '16px',
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.08)'
                        }} 
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36} 
                        iconType="circle" 
                        wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Incoming Orders Tab */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-1">
            <div>
              <h4 className="text-sm font-black text-stone-900 tracking-tight flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-emerald-600" />
                Customer Order Records
              </h4>
              <p className="text-xs text-stone-500 font-medium">
                Live incoming orders placed directly from the customer portal (auto-syncs every 10s)
              </p>
            </div>
            <button
              onClick={() => fetchOrders(false)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200 flex items-center gap-1.5 transition self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Refresh Orders</span>
            </button>
          </div>

          {loadingOrders ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white/90 border border-amber-200/70 rounded-3xl p-5 animate-pulse space-y-2">
                  <div className="h-4 bg-amber-100 rounded w-1/4" />
                  <div className="h-3 bg-amber-50 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : vendorOrders.length === 0 ? (
            <EmptyState
              type="orders"
              title="No Orders Received Yet"
              description="When neighborhood customers place orders through the portal, they will appear here."
              actionText="Switch to Customer Mode"
              onAction={() => (window.location.href = '/customer-map')}
            />
          ) : (
            <div className="space-y-3.5">
              {vendorOrders.map((order) => {
                const itemsList = order.items || (order.itemsJson ? JSON.parse(order.itemsJson) : []);

                return (
                  <div
                    key={order.id}
                    className="bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-6 shadow-md shadow-amber-900/5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-amber-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-black text-stone-900">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                              order.status === 'DELIVERED'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : order.status === 'CONFIRMED'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : order.status === 'CANCELLED'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200 animate-pulse'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <span className="text-[11px] text-stone-400 font-mono mt-0.5 block">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {order.status === 'PENDING' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, 'CONFIRMED')}
                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm Order</span>
                          </button>
                        )}

                        {order.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, 'DELIVERED')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Mark Delivered</span>
                          </button>
                        )}

                        {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-rose-50 text-stone-600 hover:text-rose-600 text-xs font-medium border border-amber-200 transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-stone-700">
                      <div>
                        <span className="text-stone-400 block text-[10px] font-bold uppercase font-mono">Customer</span>
                        <span className="font-black text-stone-900 block mt-0.5">{order.customerName}</span>
                        <span className="text-stone-500 block font-mono text-[11px]">+91 {order.customerPhone}</span>
                      </div>
                      <div>
                        <span className="text-stone-400 block text-[10px] font-bold uppercase font-mono">Delivery Address</span>
                        <span className="text-stone-800 line-clamp-2 block mt-0.5 font-medium">{order.deliveryAddress}</span>
                      </div>
                    </div>

                    {itemsList.length > 0 && (
                      <div className="bg-[#FFFDF8] rounded-2xl p-4 text-xs space-y-2 border border-amber-200/70">
                        <span className="text-[10px] text-stone-400 font-black uppercase font-mono tracking-wider block">
                          Ordered Items ({itemsList.length})
                        </span>
                        {itemsList.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between items-center text-stone-700">
                            <span className="font-medium">
                              {item.name}{' '}
                              <span className="text-stone-400 font-mono text-[11px]">
                                × {item.quantity} {item.unit}
                              </span>
                            </span>
                            <span className="font-mono font-black text-stone-900">
                              ₹{item.price * item.quantity}
                            </span>
                          </div>
                        ))}
                        <div className="pt-2 border-t border-amber-200 flex justify-between items-center font-black text-sm text-stone-900">
                          <span>Total Collected:</span>
                          <span className="text-emerald-600 font-mono text-base font-black">₹{order.totalAmount}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Add Inventory Item Tab */}
      {activeTab === 'add_item' && (
        <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-7 shadow-md shadow-amber-900/5 max-w-2xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-amber-100 pb-4">
            <div>
              <h4 className="text-base font-black text-stone-900 tracking-tight flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" />
                Add Product to Store Shelf
              </h4>
              <p className="text-xs text-stone-500 font-medium">
                Fill details manually or use AI Scanner to extract items from a bill or package
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="px-3.5 py-1.5 rounded-2xl bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-bold border border-amber-200 flex items-center gap-1.5 transition self-start sm:self-auto"
            >
              <Camera className="w-3.5 h-3.5 text-amber-700" />
              <span>Scan Bill / Item</span>
            </button>
          </div>

          <form onSubmit={handleAddItem} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">Assigned Store *</label>
              <select
                value={selectedShop?.id || ''}
                onChange={(e) => {
                  const s = shops.find((item) => item.id === e.target.value);
                  if (s) onSelectShop(s);
                }}
                className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-medium"
              >
                {shops.map((shop) => (
                  <option key={shop.id} value={shop.id}>
                    {shop.name} ({shop.address})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">Product Name *</label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Aashirvaad Shudh Chakki Atta 5kg"
                className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Category</label>
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-medium"
                >
                  <option value="Grocery">Grocery &amp; Staples</option>
                  <option value="Dairy">Dairy &amp; Milk</option>
                  <option value="Beverages">Beverages &amp; Tea</option>
                  <option value="Snacks">Snacks &amp; Confectionery</option>
                  <option value="Personal Care">Personal Care</option>
                  <option value="Household">Household &amp; Cleaning</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">SKU Code</label>
                <input
                  type="text"
                  value={itemSku}
                  onChange={(e) => setItemSku(e.target.value)}
                  placeholder="e.g. SKU-ATT-5KG"
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Unit Price (₹) *</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  required
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="245"
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={itemQuantity}
                  onChange={(e) => setItemQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="12"
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Packaging Unit</label>
                <input
                  type="text"
                  value={itemUnit}
                  onChange={(e) => setItemUnit(e.target.value)}
                  placeholder="pcs / kg / pack"
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-medium"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">
                Low Stock Alert Threshold
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={itemThreshold}
                  onChange={(e) => setItemThreshold(Number(e.target.value))}
                  className="w-32 bg-[#FFFDF8] border border-amber-200 rounded-2xl px-4 py-2 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white font-mono font-bold"
                />
                <span className="text-xs text-stone-500 font-medium">
                  Default: 5 units. Plays an alert chime when stock drops to this level.
                </span>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-100">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className="px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-xs font-bold text-stone-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingItem}
                className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition disabled:opacity-50"
              >
                {submittingItem ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save to Inventory</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. New Store Form Tab */}
      {activeTab === 'new_shop' && (
        <div className="bg-white/95 border border-amber-200/80 rounded-3xl p-5 sm:p-7 shadow-md shadow-amber-900/5 max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-5 border-b border-amber-100 pb-4">
            <div>
              <h4 className="text-base font-black text-stone-900 tracking-tight flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-600" />
                Register New Neighborhood Store
              </h4>
              <p className="text-xs text-stone-500 font-medium">
                Pin your storefront on the customer map so nearby buyers can find you
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateShop} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">Store / Kirana Name *</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Punjab Kirana & Daily Mart"
                className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Store Category</label>
                <select
                  value={shopCategory}
                  onChange={(e) => setShopCategory(e.target.value)}
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white"
                >
                  <option value="Supermarket & Grocery">Supermarket &amp; Grocery</option>
                  <option value="General Kirana Store">General Kirana Store</option>
                  <option value="Dairy & Milk Booth">Dairy &amp; Milk Booth</option>
                  <option value="Pharmacy & Health">Pharmacy &amp; Health</option>
                  <option value="Fruits & Vegetables">Fresh Fruits &amp; Vegetables</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 mb-1 block">Contact Phone</label>
                <input
                  type="text"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">Physical Address *</label>
              <input
                type="text"
                required
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="e.g. Main Market, Near Gurudwara, Rail, Punjab 144514"
                className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>

            {/* Store Location Coordinates */}
            <div className="bg-[#FFFDF8] p-4 rounded-2xl border border-amber-200 space-y-3.5">
              <div className="border-b border-amber-100 pb-2.5">
                <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  Store Map Location
                </span>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Choose how you want to pinpoint your store on the neighborhood map:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (onToggleManualMarker) onToggleManualMarker(false);
                    fetchLiveShopCoordinates(false);
                  }}
                  disabled={fetchingGeo}
                  className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                    !manualMarkerActive
                      ? 'bg-emerald-50/80 border-emerald-400 ring-1 ring-emerald-400/30'
                      : 'bg-white border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-emerald-600 text-white mt-0.5 flex-shrink-0">
                    <Navigation className={`w-3.5 h-3.5 ${fetchingGeo ? 'animate-spin' : ''}`} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-900 block">
                      Detect Automatically
                    </span>
                    <span className="text-[10px] text-stone-500 leading-tight block mt-0.5">
                      Use GPS to pinpoint your current store location.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onToggleManualMarker) {
                      onToggleManualMarker(true, [shopLat, shopLng]);
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    toast.success('Draggable marker activated on the map above! Drag and drop to set your location.', {
                      duration: 5000,
                    });
                  }}
                  className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                    manualMarkerActive
                      ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400/30'
                      : 'bg-white border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-amber-500 text-white mt-0.5 flex-shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-stone-900 block flex items-center gap-1.5">
                      Set Manually
                      {manualMarkerActive && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                          Active Pin
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-stone-500 leading-tight block mt-0.5">
                      Drag and drop a pin on the map to set your location.
                    </span>
                  </div>
                </button>
              </div>

              {manualMarkerActive && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-xs text-amber-900">
                  <span className="text-sm">💡</span>
                  <p className="flex-1 text-[11px] leading-tight">
                    <strong>Manual Pinning Active:</strong> Scroll up to the map, drag the amber marker to your shop location, and release it.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[10px] text-stone-500 block mb-1 font-semibold uppercase font-mono">
                    Latitude (°N)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={shopLat}
                    onChange={(e) => setShopLat(Number(e.target.value))}
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-stone-500 block mb-1 font-semibold uppercase font-mono">
                    Longitude (°E)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={shopLng}
                    onChange={(e) => setShopLng(Number(e.target.value))}
                    className="w-full bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-stone-700 mb-1 block">Description</label>
              <textarea
                rows={2}
                value={shopDescription}
                onChange={(e) => setShopDescription(e.target.value)}
                placeholder="Neighborhood grocery providing fast pickup and fresh supplies daily."
                className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white resize-none"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-100">
              <button
                type="button"
                onClick={() => setActiveTab('inventory')}
                className="px-4 py-2.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-xs font-bold text-stone-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingShop}
                className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition disabled:opacity-50"
              >
                {submittingShop ? (
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Store className="w-4 h-4" />
                    <span>Publish Store on Map</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {showScanner && (
        <CameraScanner
          onScanComplete={handleScanComplete}
          onBulkScanComplete={handleBulkScanComplete}
          onClose={() => setShowScanner(false)}
        />
      )}

      <VoiceInputModal
        isOpen={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        onApplyVoiceData={handleVoiceData}
      />
    </div>
  );
};
