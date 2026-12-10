import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, ShoppingBag, ArrowRight, Sparkles, MapPin, Package } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFFDF5] relative overflow-x-clip flex flex-col items-center justify-between px-4 py-8 sm:p-6 lg:p-10 selection:bg-amber-200 selection:text-stone-900 font-sans">
      {/* Warm Cream & Yellow Ambient Glows */}
      <div className="absolute -top-24 -left-24 w-72 sm:w-96 md:w-[480px] h-72 sm:h-96 md:h-[480px] bg-amber-200/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 sm:w-96 md:w-[480px] h-72 sm:h-96 md:h-[480px] bg-emerald-200/30 rounded-full blur-[100px] pointer-events-none" />

      <div className="my-auto relative z-10 max-w-4xl w-full flex flex-col gap-6 sm:gap-7 md:gap-8">
        {/* Header Section */}
        <div className="text-center flex flex-col items-center gap-2.5 sm:gap-3">
          <div className="inline-flex items-center justify-center p-3 sm:p-3.5 bg-gradient-to-br from-amber-400 to-amber-500 rounded-2xl shadow-lg shadow-amber-500/25">
            <Store className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-stone-900 tracking-tight leading-tight">
            Welcome to <span className="text-emerald-600">ShelfCheck</span>
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-stone-600 max-w-xl mx-auto font-medium px-2 sm:px-4 leading-relaxed">
            Apne aas-paas ke local stores ka live stock check karein aur seedha instant order karein.
          </p>
        </div>

        {/* Portal Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 lg:gap-6">
          {/* Customer Card */}
          <div
            onClick={() => navigate('/login/customer')}
            className="group relative bg-white/95 hover:bg-white border border-amber-200/80 hover:border-emerald-400 p-5 sm:p-6 lg:p-7 rounded-3xl shadow-lg shadow-amber-900/5 hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-stone-900 mb-3">
                I am a Customer
              </h2>
              <ul className="space-y-2.5 mb-6 text-stone-600 font-medium text-xs sm:text-sm">
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span>Find nearby local stores on live Map</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 flex-shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span>Check real-time stock &amp; prices</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 flex-shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <span>Place instant orders &amp; download receipts</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center text-emerald-600 font-bold text-sm sm:text-base gap-2 group-hover:gap-3 transition-all">
              Enter Customer Portal <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          {/* Vendor Card */}
          <div
            onClick={() => navigate('/login/vendor')}
            className="group relative bg-white/95 hover:bg-white border border-amber-200/80 hover:border-amber-400 p-5 sm:p-6 lg:p-7 rounded-3xl shadow-lg shadow-amber-900/5 hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <Store className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-stone-900 mb-3">
                I am a Store Vendor
              </h2>
              <ul className="space-y-2.5 mb-6 text-stone-600 font-medium text-xs sm:text-sm">
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 flex-shrink-0">
                    <Store className="w-4 h-4" />
                  </div>
                  <span>Setup your digital storefront in minutes</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 flex-shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span>Auto-scan stock with AI Camera &amp; Voice</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 flex-shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <span>Receive &amp; manage live customer orders</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center text-amber-600 font-bold text-sm sm:text-base gap-2 group-hover:gap-3 transition-all">
              Enter Vendor Portal <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 pt-6 text-center text-stone-400 text-xs font-medium">
        © {new Date().getFullYear()} ShelfCheck • Neighborhood Store Platform
      </footer>
    </div>
  );
};

export default LandingPage;
