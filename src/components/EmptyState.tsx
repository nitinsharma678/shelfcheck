import React from 'react';
import { Store, PackageX, Sparkles, MapPin, Plus, ShoppingBag } from 'lucide-react';

interface EmptyStateProps {
  type: 'shops' | 'inventory' | 'search' | 'orders';
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  secondaryActionText?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type,
  title,
  description,
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
}) => {
  if (type === 'shops') {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center shadow-sm relative overflow-hidden group">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4 shadow-xs group-hover:scale-105 transition-transform duration-300">
          <Store className="w-7 h-7" />
        </div>

        <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-2.5">
          Clean Initial Database State (Zero Mock Data)
        </span>

        <h3 className="text-lg font-bold text-gray-900 mb-2">
          {title || 'No Neighborhood Shops Registered Yet'}
        </h3>
        
        <p className="text-sm text-gray-500 max-w-md mb-6 leading-relaxed">
          {description ||
            'ShelfCheck starts completely empty in accordance with enterprise zero-mock rules. Register a vendor account and add the first store in Rail, Punjab!'}
        </p>

        <div className="flex flex-wrap gap-3 justify-center">
          {actionText && onAction && (
            <button
              onClick={onAction}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>{actionText}</span>
            </button>
          )}

          {secondaryActionText && onSecondaryAction && (
            <button
              onClick={onSecondaryAction}
              className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs flex items-center gap-2 transition"
            >
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>{secondaryActionText}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (type === 'inventory') {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-400 mb-4 shadow-xs">
          <PackageX className="w-7 h-7 text-gray-400" />
        </div>

        <h4 className="text-base font-bold text-gray-900 mb-1.5">
          {title || 'No Inventory Items Found'}
        </h4>

        <p className="text-xs text-gray-500 max-w-sm mb-5 leading-relaxed">
          {description ||
            'Use the AI Camera Scanner or Manual Entry form to add real stock items with low-stock alerts.'}
        </p>

        {actionText && onAction && (
          <button
            onClick={onAction}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm active:scale-95 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{actionText}</span>
          </button>
        )}
      </div>
    );
  }

  if (type === 'orders') {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-4 shadow-xs">
          <ShoppingBag className="w-7 h-7" />
        </div>

        <h4 className="text-base font-bold text-gray-900 mb-1.5">
          {title || 'No Orders Received Yet'}
        </h4>

        <p className="text-xs text-gray-500 max-w-sm mb-5 leading-relaxed">
          {description ||
            'When neighborhood customers place orders through the portal, they will appear here with instant notification.'}
        </p>

        {actionText && onAction && (
          <button
            onClick={onAction}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm active:scale-95 transition"
          >
            <span>{actionText}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-8 text-center bg-white rounded-2xl border border-gray-200 shadow-sm">
      <p className="text-sm text-gray-500">No data available matching your filter.</p>
    </div>
  );
};
