import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  ShoppingBag, 
  Plus, 
  Minus, 
  Trash2, 
  ArrowRight, 
  Store, 
  MapPin, 
  CheckCircle2,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CartItem, User as UserType } from '../types';
import { useCart } from '../context/CartContext';
import { api, getStoredUser } from '../api/client';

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

export interface CartDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  cart?: CartItem[];
  onUpdateQuantity?: (itemId: string, newQuantity: number) => void;
  onRemoveItem?: (itemId: string) => void;
  onClearCart?: () => void;
  customerUser?: UserType | null;
  deliveryAddress?: string;
  onOpenProfile?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  customerUser,
  deliveryAddress,
  onOpenProfile,
}) => {
  const cartContext = useCart();
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [closedShopIds, setClosedShopIds] = useState<string[]>(() => getClosedShopIds());

  const activeIsOpen = isOpen !== undefined ? isOpen : cartContext.isCartOpen;
  const activeOnClose = onClose || (() => cartContext.setIsCartOpen(false));
  const activeCart = cart || cartContext.cartItems;
  const activeOnUpdate = onUpdateQuantity || ((itemId: string, newQty: number) => {
    const existing = activeCart.find((i) => i.id === itemId);
    if (existing) {
      cartContext.updateQuantity(itemId, newQty - existing.quantity);
    }
  });
  const activeOnRemove = onRemoveItem || cartContext.removeFromCart;
  const activeOnClear = onClearCart || cartContext.clearCart;
  const activeUser = customerUser || (getStoredUser() as UserType | null);

  // Sync closed store status whenever drawer opens or vendor toggles offline
  useEffect(() => {
    if (!activeIsOpen) return;

    const syncClosed = () => setClosedShopIds(getClosedShopIds());
    syncClosed();

    const intervalId = setInterval(syncClosed, 3000);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === CLOSED_SHOPS_KEY) syncClosed();
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
    };
  }, [activeIsOpen]);

  const closedSet = useMemo(() => new Set(closedShopIds), [closedShopIds]);

  const closedCartItems = useMemo(
    () => activeCart.filter((item) => closedSet.has(String(item.shopId))),
    [activeCart, closedSet]
  );

  const hasClosedItems = closedCartItems.length > 0;

  if (!activeIsOpen) return null;

  const totalAmount = activeCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItemCount = activeCart.reduce((sum, item) => sum + item.quantity, 0);

  const effectiveAddress = deliveryAddress || activeUser?.deliveryAddress || 'Store Pickup / Local Delivery';

  const handleRemoveClosedItems = () => {
    closedCartItems.forEach((item) => activeOnRemove(item.id));
    toast.success('Removed items from closed store(s).');
  };

  const handleDirectOrderCheckout = async () => {
    if (activeCart.length === 0) {
      toast.error('Your cart is empty!');
      return;
    }

    // Real-time check right before placing order to prevent closed-store orders
    const latestClosedIds = getClosedShopIds();
    setClosedShopIds(latestClosedIds);
    const latestClosedSet = new Set(latestClosedIds);
    const blockedItems = activeCart.filter((item) => latestClosedSet.has(String(item.shopId)));

    if (blockedItems.length > 0) {
      const closedNames = Array.from(new Set(blockedItems.map((i) => i.shopName))).join(', ');
      toast.error(`Cannot place order: "${closedNames}" just went offline (closed).`, {
        duration: 4500,
      });
      return;
    }

    const customerName = activeUser?.fullName || 'Valued Customer';
    const customerPhone = String(activeUser?.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);

    if (customerPhone.length !== 10) {
      toast.error('Please login with a valid 10-digit phone number to place an order.');
      return;
    }

    setIsPlacingOrder(true);
    try {
      // Group items by shopId so each vendor receives their own order
      const itemsByShop = activeCart.reduce<Record<string, CartItem[]>>((acc, item) => {
        const key = String(item.shopId);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      }, {});

      const orderPromises = Object.entries(itemsByShop).map(([shopId, shopItems]) => {
        const shopTotal = shopItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const formattedItems = shopItems.map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          unit: item.unit,
        }));

        return api.createOrder({
          shopId,
          customerName,
          customerPhone,
          deliveryAddress: effectiveAddress,
          totalAmount: shopTotal,
          itemsJson: JSON.stringify(formattedItems),
          items: formattedItems as any,
        } as any);
      });

      await Promise.all(orderPromises);

      toast.success('Order placed successfully! Sent directly to Vendor Portal.', {
        duration: 4500,
        icon: '✅',
      });

      activeOnClear();
      activeOnClose();
    } catch (error: any) {
      console.error('Direct order failed:', error);
      toast.error(error?.message || 'Failed to place order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/80">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-gray-900">Your Shopping Cart</h3>
                <p className="text-xs text-gray-500">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} ready for instant delivery
                </p>
              </div>
            </div>
            <button
              onClick={activeOnClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Delivery Details Card */}
          <div className="p-4 bg-emerald-50/60 border-b border-emerald-100 flex items-start justify-between gap-3 text-xs">
            <div className="flex items-start gap-2 text-emerald-900">
              <MapPin className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold block">Delivery Address:</span>
                <span className="text-emerald-800 line-clamp-1">
                  {effectiveAddress}
                </span>
              </div>
            </div>
            {onOpenProfile && (
              <button
                onClick={onOpenProfile}
                className="text-emerald-700 hover:text-emerald-800 font-bold underline whitespace-nowrap flex-shrink-0"
              >
                Edit
              </button>
            )}
          </div>

          {/* Closed Store Alert Banner */}
          {hasClosedItems && (
            <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start justify-between gap-3 text-xs">
              <div className="flex items-start gap-2 text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-extrabold block">Store Currently Offline</span>
                  <span className="text-rose-700 text-[11px] leading-snug block mt-0.5">
                    One or more items belong to a closed store and cannot be ordered right now.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveClosedItems}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] whitespace-nowrap flex-shrink-0 transition"
              >
                Remove
              </button>
            </div>
          )}

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5">
            {activeCart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-gray-900 mb-1">Your cart is empty</h4>
                <p className="text-xs text-gray-500 max-w-xs mb-6">
                  Browse products from neighborhood stores and click "Add to Cart" to start your order.
                </p>
                <button
                  onClick={activeOnClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition"
                >
                  Explore Store Items
                </button>
              </div>
            ) : (
              activeCart.map((item) => {
                const isItemShopClosed = closedSet.has(String(item.shopId));

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-2xl border shadow-sm flex items-center justify-between gap-3 transition ${
                      isItemShopClosed
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h5 className="text-xs font-bold text-gray-900 truncate">{item.name}</h5>
                        {isItemShopClosed && (
                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                            Store Closed
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Store className="w-3 h-3 text-gray-400" />
                        <span className="truncate">{item.shopName}</span>
                      </div>
                      <div className="text-xs font-extrabold text-emerald-600 mt-1">
                        ₹{item.price}{' '}
                        <span className="text-[10px] text-gray-400 font-normal">/{item.unit}</span>
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-xl border border-gray-200">
                      <button
                        onClick={() => activeOnUpdate(item.id, item.quantity - 1)}
                        className="p-1 rounded-lg text-gray-600 hover:text-red-600 hover:bg-white transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold text-gray-900 px-1 font-mono">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => activeOnUpdate(item.id, item.quantity + 1)}
                        disabled={isItemShopClosed || item.quantity >= item.maxStock}
                        className="p-1 rounded-lg text-gray-600 hover:text-emerald-600 hover:bg-white transition disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Delete Button */}
                    <button
                      onClick={() => activeOnRemove(item.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Checkout Footer */}
          {activeCart.length > 0 && (
            <div className="p-6 bg-gray-50 border-t border-gray-200 space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span>₹{totalAmount}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Neighborhood Delivery</span>
                  <span className="text-emerald-600 font-semibold">FREE (Local Shop)</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-gray-900 pt-2 border-t border-gray-200">
                  <span>Total Amount</span>
                  <span className="text-emerald-600 text-base">₹{totalAmount}</span>
                </div>
              </div>

              {/* Direct In-App Order Button */}
              <button
                onClick={handleDirectOrderCheckout}
                disabled={isPlacingOrder || hasClosedItems}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 disabled:text-stone-600 disabled:shadow-none text-white font-extrabold text-xs flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 active:scale-[0.99] transition"
              >
                {isPlacingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Placing Order...</span>
                  </>
                ) : hasClosedItems ? (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    <span>Remove Closed Store Items to Order</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Place Order Directly</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-between">
                <button
                  onClick={activeOnClear}
                  disabled={isPlacingOrder}
                  className="text-[11px] text-gray-400 hover:text-red-500 underline"
                >
                  Clear Cart
                </button>
                <div className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Direct to Vendor Portal</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
