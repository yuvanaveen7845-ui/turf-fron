import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import {
  User as UserIcon,
  Phone,
  Mail,
  Calendar,
  Trophy,
  Wallet,
  Award,
  Save,
  Check,
  Share2,
  LogIn,
  Shield,
} from "lucide-react";
import api from "../../services/api";

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();
  const [formData, setFormData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    phone: user?.phone || "",
    birthday: user?.customer_profile?.birthday || "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);
    try {
      await api.put("/auth/me/", formData);
      await refreshProfile();
      setSuccess(true);
      toast.success("Profile updated successfully!");
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6 animate-in fade-in">
        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-[#047857] flex items-center justify-center mx-auto shadow-sm">
          <UserIcon className="w-8 h-8" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Sign In to Your Account
          </h1>
          <p className="text-sm text-slate-600">
            Access your player profile, match history, reward coins, and saved turf preferences.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/login"
            className="min-h-[44px] md:min-h-0 inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-all active:scale-95"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>Sign In / Register</span>
          </Link>
          <Link
            to="/"
            className="min-h-[44px] md:min-h-0 inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition-all"
          >
            <Shield className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            <span>Explore Grounds</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
          Account Center
        </span>
        <h1 className="text-[26px] sm:text-[32px] font-extrabold text-slate-900 tracking-tight">
          Player Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage your personal details, booking preferences, and player wallet.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-600 block">
            Matches Played
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">
            {user.customer_profile?.total_bookings || 0}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-600 block">
            Wallet Balance
          </span>
          <p className="text-2xl font-black text-[#047857] mt-1">
            ₹{Number(user.customer_profile?.wallet_balance || 0).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-600 block">
            Membership Tier
          </span>
          <p className="text-xl font-black text-amber-700 mt-1 uppercase">
            {user.customer_profile?.membership_tier || "STANDARD"}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-slate-600 block">
            Account Status
          </span>
          <p className="text-2xl font-black text-[#047857] mt-1">
            ACTIVE
          </p>
        </div>
      </div>

      {/* Profile Form */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-pitch-card space-y-6">
        <h2 className="text-base font-bold text-slate-900">
          Personal Information
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-first-name" className="text-xs font-bold text-slate-700 block mb-1">
                First Name
              </label>
              <input
                id="profile-first-name"
                type="text"
                value={formData.first_name}
                onChange={(e) =>
                  setFormData({ ...formData, first_name: e.target.value })
                }
                className="min-h-[44px] md:min-h-0 w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#047857]"
              />
            </div>

            <div>
              <label htmlFor="profile-last-name" className="text-xs font-bold text-slate-700 block mb-1">
                Last Name
              </label>
              <input
                id="profile-last-name"
                type="text"
                value={formData.last_name}
                onChange={(e) =>
                  setFormData({ ...formData, last_name: e.target.value })
                }
                className="min-h-[44px] md:min-h-0 w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#047857]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-email" className="text-xs font-bold text-slate-700 block mb-1">
                Email Address (Account ID)
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user.email}
                className="min-h-[44px] md:min-h-0 w-full p-3 bg-slate-100 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="text-xs font-bold text-slate-700 block mb-1">
                Phone Number (For Match SMS)
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="+91 98765 43210"
                className="min-h-[44px] md:min-h-0 w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#047857]"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] md:min-h-0 px-6 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold text-sm shadow-emerald-glow flex items-center space-x-2 transition-all cursor-pointer"
            >
              {loading ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>Save Profile</span>
                </>
              )}
            </button>

            {success && (
              <span className="text-xs font-bold text-[#047857] flex items-center space-x-1">
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Profile updated successfully</span>
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
