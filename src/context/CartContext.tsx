import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { CartItem, InventoryItem, Shop, User } from '../types';
import { getStoredUser } from '../api/client';

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (item: InventoryItem, shop?: Shop | null) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  clearCart: () => void;
  totalItemsCount: number;
  totalAmount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  checkoutViaWhatsApp: (deliveryAddress?: string) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'shelfcheck_customer_cart';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // Persist cart to local storage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (err) {
      console.warn('Error saving cart:', err);
    }
  }, [cartItems]);

  const addToCart = (item: InventoryItem, shop?: Shop | null) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        if (existing.quantity >= item.quantity) {
          toast.error(`Only ${item.quantity} ${item.unit} available in stock!`, { id: 'max-stock' });
          return prev;
        }
        toast.success(`Updated "${item.name}" quantity to ${existing.quantity + 1}`, { id: 'cart-add' });
        return prev.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
      }

      toast.success(`Added "${item.name}" to cart!`, {
        icon: '🛒',
        id: 'cart-add',
      });

      const newItem: CartItem = {
        id: item.id,
        shopId: item.shopId,
        shopName: shop ? shop.name : item.shopName || 'Neighborhood Store',
        shopPhone: shop ? shop.phone : undefined,
        name: item.name,
        category: item.category,
        price: Number(item.price),
        unit: item.unit,
        quantity: 1,
        maxStock: item.quantity,
      };

      return [...prev, newItem];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
    toast('Item removed from cart', { icon: '🗑️', id: 'cart-remove' });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCartItems((prev) => {
      return prev
        .map((item) => {
          if (item.id === itemId) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            if (nextQty > item.maxStock) {
              toast.error(`Only ${item.maxStock} in stock!`, { id: 'max-stock' });
              return item;
            }
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem(CART_STORAGE_KEY);
  };

  const totalItemsCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // ADVANCED PRO-FEATURE: WHATSAPP ORDER SYNC
  const checkoutViaWhatsApp = (deliveryAddress?: string) => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    const user = getStoredUser() as User | null;
    const customerPhone = user?.phoneNumber || 'Customer';
    const customerName = user?.fullName || 'Neighborhood Customer';

    // Group items by shop or target primary shop
    const primaryShop = cartItems[0]?.shopName || 'Neighborhood Kirana';
    // Clean target vendor phone (default fallback to Indian demo store phone: 919876543210)
    let rawVendorPhone = cartItems[0]?.shopPhone || '919876543210';
    rawVendorPhone = rawVendorPhone.replace(/[^0-9]/g, '');
    if (rawVendorPhone.length === 10) {
      rawVendorPhone = '91' + rawVendorPhone;
    }

    // Format Structured WhatsApp Message
    const orderLines = cartItems
      .map(
        (item) => `• *${item.quantity}x* ${item.name} (${item.unit}) - ₹${item.price * item.quantity}`
      )
      .join('\n');

    const addressText = deliveryAddress || 'Rail, Punjab (Hyperlocal Direct Store Pickup / Delivery)';

    const message = 
`*🛒 SHELFCHECK - NEW HYPERLOCAL ORDER*
---------------------------------------
*Store:* ${primaryShop}
*Customer:* ${customerName} (+91 ${customerPhone})
*Date:* ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
---------------------------------------
*ITEMS ORDERED:*
${orderLines}
---------------------------------------
*Subtotal:* ₹${totalAmount.toFixed(2)}
*Delivery / Platform Fee:* ₹0.00 (FREE)
*TOTAL PAYABLE:* ₹${totalAmount.toFixed(2)}
---------------------------------------
*Delivery / Pickup Address:*
${addressText}
---------------------------------------
_Please confirm item availability and dispatch time. Thank you!_`;

    const encodedMsg = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${rawVendorPhone}?text=${encodedMsg}`;

    // Show celebratory toast notification
    toast.success(
      `🎉 Order generated for ${primaryShop}! Opening WhatsApp to notify vendor...`,
      { duration: 5000 }
    );

    // Open WhatsApp in new tab or trigger link safely
    try {
      const link = document.createElement('a');
      link.href = whatsappUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // In case iframe blocks link.click(), copy order text to clipboard
      navigator.clipboard?.writeText(message);
      toast('Order details copied to clipboard!', { icon: '📋' });
    }

    // Clear cart and close drawer
    clearCart();
    setIsCartOpen(false);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItemsCount,
        totalAmount,
        isCartOpen,
        setIsCartOpen,
        checkoutViaWhatsApp,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
