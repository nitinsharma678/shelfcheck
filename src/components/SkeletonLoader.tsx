import React from 'react';

export const ShopSkeleton: React.FC = () => {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 animate-pulse space-y-3 shadow-xs">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5 flex-1">
          <div className="h-4 bg-gray-200 rounded-md w-3/4" />
          <div className="h-3 bg-gray-100 rounded-md w-1/2" />
        </div>
        <div className="w-8 h-8 rounded-xl bg-gray-100" />
      </div>
      <div className="h-3 bg-gray-100 rounded-md w-full" />
      <div className="pt-2 flex items-center justify-between border-t border-gray-100">
        <div className="h-3 bg-gray-100 rounded-md w-24" />
        <div className="h-6 bg-gray-200 rounded-lg w-16" />
      </div>
    </div>
  );
};

export const InventoryTableSkeleton: React.FC = () => {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden animate-pulse shadow-xs">
      <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/70">
        <div className="h-4 bg-gray-200 rounded-md w-32" />
        <div className="h-8 bg-gray-200 rounded-xl w-28" />
      </div>
      <div className="divide-y divide-gray-100 p-2 space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="py-3 px-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-9 h-9 rounded-xl bg-gray-100" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 bg-gray-200 rounded-md w-48" />
                <div className="h-2.5 bg-gray-100 rounded-md w-24" />
              </div>
            </div>
            <div className="h-4 bg-gray-200 rounded-md w-16" />
            <div className="h-6 bg-gray-200 rounded-full w-20" />
          </div>
        ))}
      </div>
    </div>
  );
};

