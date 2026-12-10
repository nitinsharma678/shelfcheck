import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Store, User, Phone, MapPin, Save, Building, QrCode, Copy, Check, Download, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getStoredUser, setStoredUser } from '../api/client';
import { VendorProfile, User as UserType, Shop } from '../types';

interface VendorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: (updatedUser: UserType) => void;
  shops?: Shop[];
  selectedShop?: Shop | null;
}

export const VendorProfileModal: React.FC<VendorProfileModalProps> = ({
  isOpen,
  onClose,
  onProfileUpdated,
  shops = [],
  selectedShop = null,
}) => {
  const currentUser = getStoredUser() as UserType | null;

  const [activeTab, setActiveTab] = useState<'details' | 'qrcode'>('details');
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(currentUser?.phoneNumber || '');
  const [businessName, setBusinessName] = useState(currentUser?.businessName || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Active shop to show QR code for
  const currentShop = selectedShop || (shops.length > 0 ? shops[0] : null);
  const shopStorefrontUrl = currentShop
    ? `${window.location.origin}/shop/${currentShop.id}`
    : `${window.location.origin}/customer-map`;

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    setSaving(true);
    try {
      const payload: VendorProfile = {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        businessName: businessName.trim(),
        address: address.trim(),
      };

      await api.updateVendorProfile(payload);

      const updatedUser: UserType = {
        ...(currentUser || {
          id: 'vnd_local',
          role: 'VENDOR',
        }),
        fullName: payload.fullName,
        phoneNumber: payload.phoneNumber,
        businessName: payload.businessName,
        address: payload.address,
      };

      setStoredUser(updatedUser);
      if (onProfileUpdated) {
        onProfileUpdated(updatedUser);
      }
      toast.success('Vendor profile & business details updated!');
      onClose();
    } catch {
      // Local fallback
      const updatedUser: UserType = {
        ...(currentUser || {
          id: 'vnd_local',
          role: 'VENDOR',
        }),
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        businessName: businessName.trim(),
        address: address.trim(),
      };
      setStoredUser(updatedUser);
      if (onProfileUpdated) {
        onProfileUpdated(updatedUser);
      }
      toast.success('Profile updated locally!');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleCopyShopUrl = () => {
    navigator.clipboard.writeText(shopStorefrontUrl);
    setCopied(true);
    toast.success('Store QR link copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadQrPng = () => {
    const svg = document.getElementById('vendor-profile-qrcode');
    if (!svg) {
      toast.error('QR element not found');
      return;
    }
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 600;
      canvas.height = 600;
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 50, 50, 500, 500);
        const link = document.createElement('a');
        link.download = `Shop-QR-${currentShop?.name || 'ShelfCheck'}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        toast.success('High-res QR code downloaded!');
      }
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white border border-gray-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-gray-900">Vendor Profile &amp; Store QR</h3>
              <p className="text-xs text-gray-500">Manage identity, phone number, and dynamic store QR code</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: Details vs Store QR Code */}
        <div className="flex border-b border-gray-100 px-6 bg-gray-50/50">
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition ${
              activeTab === 'details'
                ? 'border-emerald-500 text-emerald-700'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            Profile &amp; Contact Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qrcode')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-1.5 transition ${
              activeTab === 'qrcode'
                ? 'border-emerald-500 text-emerald-700'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Dynamic Shop QR Code</span>
            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono font-bold">
              NEW
            </span>
          </button>
        </div>

        {/* Tab 1: Profile Details Form */}
        {activeTab === 'details' ? (
          <form onSubmit={handleSave} className="p-6 space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Store Owner Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Jasbir Singh"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-sm transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Business / Kirana Name</label>
              <div className="relative">
                <Building className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Punjab Daily Mart & Kirana"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3 py-2.5 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-sm transition"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Verified Phone Number</label>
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
              <p className="text-[10px] text-gray-400 mt-1">Customers contact this number for WhatsApp orders.</p>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 mb-1.5 block">Store Physical Address</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Main Market, Near Gurudwara, Rail, Punjab 144514"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3 py-2 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 shadow-sm transition resize-none"
                />
              </div>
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
                <span>{saving ? 'Saving...' : 'Update Profile'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Tab 2: Dynamic QR Code */
          <div className="p-6 flex flex-col items-center text-center space-y-4">
            {currentShop ? (
              <>
                <div className="bg-emerald-50 border border-emerald-200 rounded-full px-3.5 py-1 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{currentShop.name}</span>
                  <span className="text-[10px] text-emerald-600 font-mono">({currentShop.category})</span>
                </div>

                <div className="p-4 bg-white border-2 border-emerald-200 rounded-2xl shadow-sm">
                  <QRCodeSVG
                    id="vendor-profile-qrcode"
                    value={shopStorefrontUrl}
                    size={190}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    level="H"
                    includeMargin={true}
                  />
                </div>

                <p className="text-xs text-gray-500 max-w-sm">
                  Print or display this dynamic QR Code in your store. Scanning opens your live storefront directly at{' '}
                  <span className="font-mono text-emerald-700 font-semibold">{shopStorefrontUrl}</span>.
                </p>

                <div className="w-full bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-gray-600 truncate pl-1">
                    {shopStorefrontUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShopUrl}
                    className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 text-xs font-semibold flex items-center gap-1 transition flex-shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-bold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-gray-500" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 w-full pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadQrPng}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.open(shopStorefrontUrl, '_blank')}
                    className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs flex items-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="py-8 text-center space-y-3">
                <Store className="w-12 h-12 text-gray-300 mx-auto" />
                <h4 className="text-sm font-bold text-gray-900">No Store Registered Yet</h4>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Register your first store in the Vendor Dashboard to generate your customized dynamic QR code.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
