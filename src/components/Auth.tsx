import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Store, 
  ShieldCheck, 
  User as UserIcon, 
  ArrowRight, 
  ArrowLeft,
  Phone, 
  KeyRound, 
  RefreshCw,
  Lock
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getStoredToken, getStoredUser, setStoredToken, setStoredUser } from '../api/client';
import { Role } from '../types';

interface AuthProps {
  targetRole: Role;
}

export const Auth: React.FC<AuthProps> = ({ targetRole }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const token = getStoredToken();
    const user = getStoredUser();
    if (token && user) {
      const isVendor = user.role === 'VENDOR' || user.role === 'ROLE_VENDOR';
      navigate(isVendor ? '/vendor-dashboard' : '/customer-map', { replace: true });
    }
  }, [navigate]);

  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [otpStep, setOtpStep] = useState<'phone' | 'otp'>('phone');

  const [phoneNumber, setPhoneNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '']);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleOtpChange = (index: number, value: string) => {
    const cleanVal = value.replace(/[^0-9]/g, '');
    if (cleanVal.length > 1) {
      const digits = cleanVal.slice(0, 4).split('');
      const newOtp = [...otpDigits];
      digits.forEach((d, i) => {
        if (i < 4) newOtp[i] = d;
      });
      setOtpDigits(newOtp);
      otpInputRefs.current[Math.min(digits.length, 3)]?.focus();
      return;
    }

    const newOtp = [...otpDigits];
    newOtp[index] = cleanVal;
    setOtpDigits(newOtp);

    if (cleanVal && index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = phoneNumber.trim().replace(/[^0-9]/g, '');
    if (clean.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    try {
      const res = await api.sendOtp(clean);
      const demoOtp = res.data?.otp || '4829';
      setOtpStep('otp');
      setCountdown(30);
      toast.success(`4-digit code sent to +91 ${clean}! (Demo OTP: ${demoOtp})`, {
        duration: 6000,
      });
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length < 4) {
      toast.error('Please enter the complete 4-digit verification code');
      return;
    }

    setLoading(true);
    try {
      const res = await api.verifyOtp({
        phoneNumber: phoneNumber.trim(),
        otp,
        role: targetRole,
        fullName: fullName.trim() || undefined,
      });

      setStoredToken(res.data.token);
      setStoredUser(res.data.user);
      toast.success(`Logged in as ${targetRole === 'VENDOR' ? 'Store Vendor' : 'Customer'}!`);

      navigate(targetRole === 'VENDOR' ? '/vendor-dashboard' : '/customer-map');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber || !password) {
      toast.error('Please enter mobile number and password');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login({
        phoneNumber: phoneNumber.trim(),
        password: password.trim(),
      });

      setStoredToken(res.data.token);
      setStoredUser(res.data.user);
      toast.success(`Welcome back, ${res.data.user.fullName}!`);

      const isVendor = res.data.user.role === 'VENDOR' || res.data.user.role === 'ROLE_VENDOR';
      navigate(isVendor ? '/vendor-dashboard' : '/customer-map');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Invalid phone or password credentials');
    } finally {
      setLoading(false);
    }
  };

  const setQuickPhone = (phone: string, name: string) => {
    setPhoneNumber(phone);
    setFullName(name);
    setPassword('shelfpass123');
  };

  const isVendorPortal = targetRole === 'VENDOR';

  return (
    <div className="min-h-screen bg-[#FFFDF5] text-stone-900 relative overflow-hidden flex flex-col justify-between selection:bg-amber-200 selection:text-stone-900 font-sans">
      {/* Warm Ambient Glows */}
      <div className="absolute top-[-15%] left-[-10%] w-[350px] md:w-[450px] h-[350px] md:h-[450px] bg-amber-200/40 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[350px] md:w-[450px] h-[350px] md:h-[450px] bg-emerald-200/30 rounded-full blur-[100px] pointer-events-none" />

      {/* Top Header */}
      <header className="px-4 sm:px-6 md:px-8 py-3.5 flex items-center justify-between border-b border-amber-200/70 bg-[#FFFDF5]/85 backdrop-blur-xl sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="p-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-stone-600 hover:text-stone-900 transition shadow-2xs"
            title="Back to Portal Selection"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-stone-900 tracking-tight">ShelfCheck</h1>
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                {isVendorPortal ? 'Vendor Portal' : 'Customer Portal'}
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-stone-500 hidden sm:block">Neighborhood Store &amp; Inventory Platform</p>
          </div>
        </div>
      </header>

      {/* Main Auth Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[95%] sm:max-w-md bg-white border border-amber-200/80 rounded-3xl shadow-xl shadow-amber-900/5 overflow-hidden">
          <div className="bg-amber-50/60 border-b border-amber-100 p-6 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>SECURE MOBILE LOGIN</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              {authMethod === 'otp' ? 'Sign In with OTP' : 'Sign In with Password'}
            </h2>
            <p className="text-xs text-stone-500 mt-1.5">
              Continue to <span className="text-emerald-700 font-bold">{isVendorPortal ? 'Store Vendor Dashboard' : 'Customer Storefront'}</span>
            </p>
          </div>

          <div className="p-6 space-y-5">
            {authMethod === 'otp' ? (
              otpStep === 'phone' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-700 mb-1.5 block">
                      Full Name (Optional)
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isVendorPortal ? 'e.g. Nitin Kirana Store' : 'e.g. Simran Kaur'}
                        className="w-full bg-[#FFFDF8] border border-amber-200/90 rounded-xl pl-10 pr-3 py-2.5 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-stone-700 block">
                        Mobile Phone Number *
                      </label>
                      <span className="text-[10px] text-emerald-700 font-mono font-semibold">10-Digit Mobile</span>
                    </div>
                    <div className="relative flex">
                      <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-amber-200/90 bg-amber-50/70 text-stone-700 text-xs sm:text-sm font-semibold font-mono">
                        <Phone className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="98765 43210"
                        className="flex-1 bg-[#FFFDF8] border border-amber-200/90 rounded-r-xl px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition font-mono tracking-wide"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || phoneNumber.length < 10}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-[0.99] transition disabled:opacity-40 flex items-center justify-center gap-2 mt-2"
                  >
                    {loading ? (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Send 4-Digit Verification Code</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="pt-3 flex items-center justify-between text-xs border-t border-amber-100">
                    <span className="text-stone-500 text-[11px]">Quick Demo Fill:</span>
                    <button
                      type="button"
                      onClick={() =>
                        isVendorPortal
                          ? setQuickPhone('9876543210', 'Gurpreet Vendor')
                          : setQuickPhone('9812345678', 'Aman Customer')
                      }
                      className="text-[11px] font-mono font-semibold text-amber-800 bg-amber-100/80 hover:bg-amber-200/80 px-2.5 py-1 rounded-lg border border-amber-200 transition"
                    >
                      {isVendorPortal ? 'Fill Vendor Demo' : 'Fill Customer Demo'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div className="text-center">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto mb-2">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900">Enter 4-Digit OTP</h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Sent to <span className="font-semibold text-stone-900">+91 {phoneNumber}</span>{' '}
                      <button
                        type="button"
                        onClick={() => setOtpStep('phone')}
                        className="text-emerald-600 hover:underline font-semibold ml-1"
                      >
                        Change
                      </button>
                    </p>
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-full text-[11px] font-mono">
                      <span>Demo Code:</span>
                      <span className="font-bold">4829</span>
                    </div>
                  </div>

                  <div className="flex justify-center gap-3 my-4">
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpInputRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className="w-13 h-14 text-center text-xl font-bold font-mono bg-[#FFFDF8] border-2 border-amber-200 rounded-2xl text-stone-900 focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition"
                      />
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpDigits.join('').length < 4}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-[0.99] transition disabled:opacity-40 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>Verify &amp; Enter {isVendorPortal ? 'Vendor Portal' : 'Storefront'}</span>
                      </>
                    )}
                  </button>

                  <div className="text-center text-xs text-stone-500">
                    {countdown > 0 ? (
                      <span>Resend OTP in <strong className="text-emerald-700">{countdown}s</strong></span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendOtp()}
                        className="text-emerald-600 font-semibold hover:underline flex items-center gap-1 mx-auto"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Resend OTP Code
                      </button>
                    )}
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-stone-700 mb-1.5 block">Mobile Phone Number *</label>
                  <div className="relative flex">
                    <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-amber-200/90 bg-amber-50/70 text-stone-700 text-xs font-semibold font-mono">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="98765 43210"
                      className="flex-1 bg-[#FFFDF8] border border-amber-200/90 rounded-r-xl px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700 mb-1.5 block">Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#FFFDF8] border border-amber-200/90 rounded-xl pl-10 pr-3 py-2.5 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 active:scale-[0.99] transition disabled:opacity-40 flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? (
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Sign In with Password</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="pt-3 text-center border-t border-amber-100">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod(authMethod === 'otp' ? 'password' : 'otp');
                  setOtpStep('phone');
                }}
                className="text-xs text-stone-500 hover:text-emerald-700 font-medium transition"
              >
                {authMethod === 'otp'
                  ? 'Prefer standard password? Sign in with password'
                  : 'Prefer instant OTP? Sign in with 4-Digit Mobile OTP'}
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-3.5 px-4 text-center text-[11px] text-stone-500 border-t border-amber-200/60 bg-[#FFFDF5]/80">
        © {new Date().getFullYear()} ShelfCheck • Hyperlocal Store Platform
      </footer>
    </div>
  );
};

export default Auth;