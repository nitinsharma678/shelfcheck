import React, { useState } from 'react';
import { 
  Store, 
  Search, 
  MapPin, 
  Phone, 
  ShoppingBag, 
  CheckCircle, 
  AlertCircle, 
  Check,
  Navigation as NavigationIcon
} from 'lucide-react';
import { Shop, InventoryItem } from '../types';
import { ShopSkeleton } from './SkeletonLoader';
import { EmptyState } from './EmptyState';
import { useCart } from '../context/CartContext';

interface CustomerStorefrontProps {
  shops: Shop[];
  inventory: InventoryItem[];
  selectedShop: Shop | null;
  onSelectShop: (shop: Shop) => void;
  isLoading: boolean;
  onOpenVendorMode: () => void;
}

export const CustomerStorefront: React.FC<CustomerStorefrontProps> = ({
  shops,
  inventory,
  selectedShop,
  onSelectShop,
  isLoading,
  onOpenVendorMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { addToCart, cartItems } = useCart();

  const filteredItems = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.shopName && item.shopName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === 'all' || item.category.toLowerCase() === selectedCategory.toLowerCase();

    const matchesSelectedShop = selectedShop ? item.shopId === selectedShop.id : true;

    return matchesSearch && matchesCategory && matchesSelectedShop;
  });

  const categories = ['all', 'Grocery', 'Dairy', 'Beverages', 'Snacks', 'Personal Care'];

  return (
    <div className="space-y-6">
      {/* Search & Category Filter Bar */}
      <div className="bg-white/95 border border-amber-200/80 rounded-2xl p-4 shadow-sm shadow-amber-900/5 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-amber-600 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search atta, milk, oil, spices in Rail, Punjab..."
            className="w-full bg-[#FFFDF8] border border-amber-200 rounded-xl pl-10 pr-4 py-2 text-xs text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-[#FFFDF8] text-stone-600 hover:text-stone-900 hover:bg-amber-50 border border-amber-200/80'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Stores Sidebar + Inventory Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stores Sidebar */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-xs font-mono uppercase font-bold text-stone-500 tracking-wider">
              Neighborhood Stores ({shops.length})
            </h4>
            {selectedShop && (
              <button
                onClick={() => onSelectShop(null as unknown as Shop)}
                className="text-[11px] text-emerald-700 hover:underline font-bold"
              >
                View All Stores
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <ShopSkeleton />
              <ShopSkeleton />
            </div>
          ) : shops.length === 0 ? (
            <EmptyState
              type="shops"
              title="No Stores Active Yet"
              description="No neighborhood stores have been listed yet. Open the Vendor Portal to publish your first store."
              actionText="Switch to Vendor Mode to Create Store"
              onAction={onOpenVendorMode}
            />
          ) : (
            <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
              {shops.map((shop) => {
                const isSelected = selectedShop?.id === shop.id;
                const shopItems = inventory.filter((i) => i.shopId === shop.id);

                return (
                  <div
                    key={shop.id}
                    onClick={() => onSelectShop(shop)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
                        : 'bg-white/95 border-amber-200/80 hover:border-amber-300 hover:bg-amber-50/30 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
                          {shop.name}
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping" />
                          )}
                        </h5>
                        <p className="text-xs text-stone-500 mt-0.5 font-medium">{shop.category}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {shopItems.length} items
                        </span>
                        {shop.formattedDistance && (
                          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                            <NavigationIcon className="w-2.5 h-2.5 text-amber-600" />
                            {shop.formattedDistance}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 text-xs text-stone-600">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{shop.address}</span>
                    </div>

                    {shop.phone && (
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-stone-500">
                        <Phone className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                        <span>+91 {shop.phone}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Items Display */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-xs font-mono uppercase font-bold text-stone-500 tracking-wider">
              {selectedShop
                ? `Available Items at "${selectedShop.name}"`
                : 'All Live Neighborhood Products'}
            </h4>
            <span className="text-xs font-bold text-emerald-700">
              {filteredItems.length} Products Found
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white/90 p-4 rounded-2xl border border-amber-200/70 animate-pulse space-y-3 shadow-2xs">
                  <div className="h-4 bg-amber-100 rounded w-3/4" />
                  <div className="h-3 bg-amber-50 rounded w-1/2" />
                  <div className="h-8 bg-amber-100 rounded-xl w-full mt-2" />
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              type="inventory"
              title="No Items Currently in Stock"
              description={
                selectedShop
                  ? `"${selectedShop.name}" has not listed any products yet.`
                  : 'No products match your filter criteria or have been added by stores yet.'
              }
              actionText="Open Vendor Dashboard to Add Products"
              onAction={onOpenVendorMode}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredItems.map((item) => {
                const isLowStock = item.quantity <= (item.lowStockThreshold || 5);
                const isOutOfStock = item.quantity === 0;
                const cartItem = cartItems.find((ci) => ci.id === item.id);
                const currentShop = shops.find((s) => s.id === item.shopId) || selectedShop;

                return (
                  <div
                    key={item.id}
                    className="bg-white/95 border border-amber-200/80 rounded-2xl p-4.5 shadow-2xs hover:shadow-md hover:border-amber-300 transition flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono text-amber-800 font-bold uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/80">
                            {item.category}
                          </span>
                          <h5 className="text-sm font-bold text-stone-900 mt-2 group-hover:text-emerald-700 transition">
                            {item.name}
                          </h5>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <span className="text-lg font-black text-stone-900">₹{item.price}</span>
                          <span className="text-[10px] text-stone-400 block font-mono">
                            /{item.unit}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 text-xs text-stone-600 flex items-center gap-1.5 font-medium">
                        <Store className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate">{item.shopName || currentShop?.name || 'Neighborhood Store'}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-amber-100 flex items-center justify-between gap-2">
                      <div>
                        {isOutOfStock ? (
                          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Out of Stock
                          </span>
                        ) : isLowStock ? (
                          <span className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Only {item.quantity} left
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            In Stock ({item.quantity} {item.unit})
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => addToCart(item, currentShop)}
                        disabled={isOutOfStock}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs active:scale-95 disabled:opacity-40 disabled:pointer-events-none ${
                          cartItem
                            ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 border border-emerald-200'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title="Add item to shopping basket"
                      >
                        {cartItem ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>In Cart ({cartItem.quantity})</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add to Cart</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};