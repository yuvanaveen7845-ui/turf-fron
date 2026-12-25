import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  QrCode,
  XCircle,
  RefreshCw,
  Star,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  CalendarCheck,
  ChevronRight,
  Receipt,
  CreditCard,
  Search,
  Ticket,
  ArrowRight,
} from "lucide-react";
import api from "../../services/api";
import { Booking } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { normalizeList } from "../../utils/helpers";
import { FriendsTurfMatchPass } from "../../components/booking/FriendsTurfMatchPass";
import { ReceiptModal } from "../../components/payment/ReceiptModal";
import { Modal } from "../../components/ui";
import { useBusinessSettings } from "../../hooks/useBusinessSettings";

export const MyBookingsPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { booking: bookingRules } = useBusinessSettings();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [selectedBookingForQR, setSelectedBookingForQR] =
    useState<Booking | null>(null);
  const [selectedBookingForCancel, setSelectedBookingForCancel] =
    useState<Booking | null>(null);
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] =
    useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState("");

  // Reschedule modal state
  const [selectedBookingForReschedule, setSelectedBookingForReschedule] =
    useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [availableRescheduleSlots, setAvailableRescheduleSlots] = useState<any[]>([]);
  const [selectedRescheduleSlotId, setSelectedRescheduleSlotId] = useState<string>("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  // Review modal state
  const [selectedBookingForReview, setSelectedBookingForReview] =
    useState<Booking | null>(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    facility_rating: 5,
    staff_rating: 5,
    review_text: "",
    suggestions: "",
  });
  const [reviewLoading, setReviewLoading] = useState(false);
  // Guest lookup state (for players viewing passes without signing in)
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResults, setLookupResults] = useState<any[] | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [deviceGuestBookings] = useState<any[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ft_guest_bookings") || "[]");
    } catch {
      return [];
    }
  });

  const handleLookupGuestPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupLoading(true);
    setLookupError("");
    setLookupResults(null);
    try {
      const res = await api.post("/bookings/lookup/", { query: lookupQuery.trim() });
      if (res.data.results && res.data.results.length > 0) {
        setLookupResults(res.data.results);
      } else {
        setLookupError(res.data.message || "No match passes found matching your query.");
      }
    } catch (err: any) {
      setLookupError(err.response?.data?.error || "Failed to search for match pass. Please verify details.");
    } finally {
      setLookupLoading(false);
    }
  };

  const [balancePayingId, setBalancePayingId] = useState<string | null>(null);

  const handlePayRemainingBalance = async (booking: Booking) => {
    if (balancePayingId) return;
    setBalancePayingId(booking.booking_id);
    try {
      const orderRes = await api.post("/payments/razorpay/pay-balance/", {
        booking_id: booking.booking_id,
      });
      const orderData = orderRes.data;

      const { initiateRazorpayCheckout } = await import("../../services/razorpay");
      await initiateRazorpayCheckout({
        orderData: {
          order_id: orderData.order_id,
          amount: orderData.amount,
          currency: orderData.currency || "INR",
          key_id: orderData.key_id,
          booking_id: booking.booking_id,
          description: `Clear Remaining Balance (₹${orderData.amount_to_pay})`,
        },
        user: {
          full_name: user?.full_name || user?.first_name || "Player",
          email: user?.email || "customer@friendsturf.com",
          phone: user?.phone || "9999999999",
        },
        onSuccess: async (verifyPayload) => {
          await api.post("/payments/razorpay/verify-balance/", {
            razorpay_order_id: verifyPayload.razorpay_order_id,
            razorpay_payment_id: verifyPayload.razorpay_payment_id,
            razorpay_signature: verifyPayload.razorpay_signature,
            booking_id: booking.booking_id,
          });

          toast.success(
            `Remaining balance of ₹${orderData.amount_to_pay} settled successfully! Your match pass is 100% paid.`
          );
          await refreshProfile();
          fetchBookings();
        },
        onError: (errMsg) => {
          toast.error(errMsg || "Balance payment could not be completed.");
        },
        onDismiss: () => {
          setBalancePayingId(null);
        },
      });
    } catch (err: any) {
      toast.error(
        err.response?.data?.error || "Failed to initialize balance payment."
      );
    } finally {
      setBalancePayingId(null);
    }
  };

  const fetchBookings = () => {
    if (!user) {
      setLoading(false);
      setBookings([]);
      return;
    }
    setLoading(true);
    api
      .get(`/bookings/?tab=${activeTab}`)
      .then((res) => {
        const raw = res.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : [];
        setBookings(list);
      })
      .catch((err) => {
        if (err.response?.status !== 401) {
          console.error(err);
        }
        setBookings([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) {
      fetchBookings();
    } else {
      setLoading(false);
      setBookings([]);
    }
  }, [activeTab, user]);

  // Load slots when opening reschedule modal or changing date
  const loadRescheduleSlots = async (turfId: string, date: string) => {
    setLoadingSlots(true);
    try {
      const res = await api.get(`/turfs/${turfId}/availability/?date=${date}`);
      setAvailableRescheduleSlots(res.data.slots || []);
    } catch (err) {
      console.error(err);
      setAvailableRescheduleSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleOpenReschedule = (booking: Booking) => {
    setSelectedBookingForReschedule(booking);
    setSelectedRescheduleSlotId("");
    // Default to booking's turf
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];
    setRescheduleDate(dateStr);
    loadRescheduleSlots(booking.turf, dateStr);
  };

  const handleConfirmReschedule = async () => {
    if (!selectedBookingForReschedule || !selectedRescheduleSlotId) return;
    setRescheduleLoading(true);
    try {
      const bookingIdentifier =
        selectedBookingForReschedule.booking_id ||
        selectedBookingForReschedule.id;
      await api.post(
        `/bookings/${bookingIdentifier}/reschedule/`,
        {
          new_date: rescheduleDate,
          new_slot_ids: [selectedRescheduleSlotId],
        }
      );
      toast.success(
        `Booking ${selectedBookingForReschedule.booking_id} successfully rescheduled to ${rescheduleDate}!`
      );
      setSelectedBookingForReschedule(null);
      fetchBookings();
      await refreshProfile();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error ||
          "Failed to reschedule booking. The selected slot may no longer be available."
      );
    } finally {
      setRescheduleLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!selectedBookingForCancel) return;
    setCancelLoading(true);
    try {
      const bookingIdentifier =
        selectedBookingForCancel.booking_id || selectedBookingForCancel.id;
      const res = await api.post(
        `/bookings/${bookingIdentifier}/cancel/`,
        {
          reason: cancelReason || "Customer cancelled before match",
        }
      );
      toast.success(
        `Booking ${selectedBookingForCancel.booking_id} cancelled. ${res.data.refund_message || "Eligible refund credited to your wallet."}`
      );
      setSelectedBookingForCancel(null);
      setCancelReason("");
      fetchBookings();
      await refreshProfile();
    } catch (err: any) {
      toast.error(
        err.response?.data?.error ||
          "Failed to cancel booking. Cancellations are restricted inside 6 hours."
      );
    } finally {
      setCancelLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingForReview) return;
    setReviewLoading(true);
    try {
      await api.post("/reviews/", {
        booking_id: selectedBookingForReview.id,
        turf_id: selectedBookingForReview.turf,
        rating: reviewForm.rating,
        facility_rating: reviewForm.facility_rating,
        staff_rating: reviewForm.staff_rating,
        review_text: reviewForm.review_text,
        suggestions: reviewForm.suggestions,
      });
      toast.success("Thank you! Your verified match review has been submitted.");
      setSelectedBookingForReview(null);
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to submit review.");
    } finally {
      setReviewLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-in fade-in">
        {/* Hero Header */}
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#047857] flex items-center justify-center mx-auto shadow-sm">
            <Ticket className="w-7 h-7" aria-hidden="true" />
          </div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#047857] bg-[#ECFDF5] px-3 py-1 rounded-full inline-block">
            Express Player Access
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Find Your Match Pass
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Booked without signing in? Enter your <strong className="text-slate-900">Booking Reference</strong> (e.g. <span className="font-mono text-[#047857]">FT-26-...</span>) or your <strong className="text-slate-900">10-digit Mobile Number</strong> to view your digital ticket, entry QR, and invoice.
          </p>
        </div>

        {/* Quick Search Card */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-pitch-card p-5 sm:p-7 max-w-2xl mx-auto space-y-4">
          <form onSubmit={handleLookupGuestPass} className="space-y-3">
            <label htmlFor="guest-pass-lookup" className="block text-xs font-bold text-slate-700">
              Booking Reference or 10-Digit Mobile Number
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="guest-pass-lookup"
                  type="text"
                  required
                  placeholder="e.g. FT-26-824629 or 98422 12345"
                  value={lookupQuery}
                  onChange={(e) => {
                    setLookupQuery(e.target.value);
                    if (lookupError) setLookupError("");
                  }}
                  className="min-h-[44px] md:min-h-0 w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-[#047857] transition"
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading || !lookupQuery.trim()}
                className="min-h-[44px] md:min-h-0 px-6 py-3 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2 shrink-0"
              >
                {lookupLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <span>Find My Pass</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>

          {lookupError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>{lookupError}</span>
            </div>
          )}

          {/* Search Results */}
          {lookupResults && lookupResults.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <p className="text-xs font-black uppercase tracking-wider text-slate-600">
                Found {lookupResults.length} Match {lookupResults.length === 1 ? "Pass" : "Passes"}:
              </p>
              <div className="space-y-3">
                {lookupResults.map((result) => (
                  <div
                    key={result.booking_id}
                    className="p-4 rounded-2xl border border-emerald-200 bg-[#F0FDF4]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition hover:shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-black text-xs text-[#047857]">
                          {result.booking_id}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            result.status === "CONFIRMED"
                              ? "bg-emerald-100 text-emerald-800"
                              : result.status === "CHECKED_IN"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {result.status}
                        </span>
                      </div>
                      <h2 className="text-sm font-bold text-slate-900">{result.turf_name}</h2>
                      <p className="text-xs text-slate-600 flex items-center space-x-2">
                        <span>📅 {result.date}</span>
                        <span>⏰ {result.start_time} - {result.end_time}</span>
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Paid: <strong className="text-slate-800">₹{result.amount_paid}</strong>
                        {result.balance_due > 0 && (
                          <span className="text-amber-800 ml-2 font-bold">
                            (₹{result.balance_due} Due at Desk)
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                      <Link
                        to={result.pass_url}
                        className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1"
                      >
                        <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View Pass</span>
                      </Link>
                      <Link
                        to={`/print/pass/${result.booking_id}?autoprint=true`}
                        className="min-h-[44px] md:min-h-0 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center"
                        title="Print Match Pass"
                      >
                        Print
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Passes from this Device (Guest LocalStorage) */}
        {deviceGuestBookings.length > 0 && (
          <div className="max-w-2xl mx-auto space-y-3">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              <span>Recent Passes Booked on this Device</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {deviceGuestBookings.map((b: any) => (
                <div
                  key={b.booking_id}
                  className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-black text-[#047857]">
                        {b.booking_id}
                      </span>
                      <span className="text-[10px] font-bold text-slate-600">
                        {b.date}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">{b.turf_name}</p>
                    {b.start_time && (
                      <p className="text-[11px] text-slate-600">
                        ⏰ {b.start_time.slice(0, 5)} - {b.end_time?.slice(0, 5)}
                      </p>
                    )}
                  </div>
                  <Link
                    to={`/confirmation/${b.booking_id}`}
                    className="min-h-[44px] md:min-h-0 w-full text-center py-2 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 text-[#047857] text-xs font-bold transition flex items-center justify-center space-x-1"
                  >
                    <span>Open Match Pass</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Member Account Benefits Card */}
        <div className="max-w-2xl mx-auto p-5 sm:p-6 rounded-3xl bg-slate-100/80 border border-slate-200 text-center space-y-3">
          <h2 className="text-sm font-bold text-slate-800">
            Want to keep all your match passes and Turf Cash in one place?
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Signing in unlocks the Turf Cash Wallet, promotional coupon discounts, match rescheduling, and your complete booking history.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              to="/login"
              className="min-h-[44px] md:min-h-0 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs transition inline-flex items-center"
            >
              Sign In to Existing Account
            </Link>
            <Link
              to="/register"
              className="min-h-[44px] md:min-h-0 px-5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold shadow-xs transition inline-flex items-center"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* 1. Page Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
            Player Dashboard
          </span>
          <h1 className="text-[24px] sm:text-[30px] font-extrabold text-slate-900 tracking-tight">
            My Match Passes &amp; Bookings
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Manage scheduled pitch reservations, match QR tickets, reschedule slots, and submit ground reviews.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            aria-pressed={activeTab === "upcoming"}
            onClick={() => setActiveTab("upcoming")}
            className={`min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "upcoming"
                ? "bg-[#047857] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Upcoming Matches
          </button>
          <button
            type="button"
            aria-pressed={activeTab === "past"}
            onClick={() => setActiveTab("past")}
            className={`min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "past"
                ? "bg-[#047857] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Past Matches
          </button>
        </div>
      </div>

      {feedbackSuccess && (
        <div className="p-4 bg-[#ECFDF5] border border-emerald-200 rounded-2xl flex items-center justify-between text-xs font-bold text-[#047857]">
          <span>{feedbackSuccess}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedbackSuccess("")}
            className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 text-emerald-800 font-black ml-2 cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bookings List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 bg-white rounded-2xl border border-slate-200"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-12 sm:py-16 px-4 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#047857] flex items-center justify-center mx-auto border border-emerald-100">
            <Calendar className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {activeTab === "upcoming"
                ? "No upcoming matches scheduled under your phone."
                : "No past match history found."}
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              {activeTab === "upcoming"
                ? "If you have already played this session, check your Past Matches tab or look up your pass below."
                : "Your completed, cancelled, or past match bookings will be archived here for easy receipt & review access."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/"
              className="min-h-[44px] md:min-h-0 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold text-xs shadow-emerald-glow transition-all active:scale-95"
            >
              Book a Ground Now
            </Link>
            {activeTab === "upcoming" && (
              <button
                type="button"
                onClick={() => setActiveTab("past")}
                className="min-h-[44px] md:min-h-0 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                View Past Matches
              </button>
            )}
          </div>

          {/* Quick Match Pass Lookup by Phone / Booking ID */}
          <div className="max-w-md mx-auto pt-5 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              <span>Booked as guest or used another mobile number?</span>
            </p>
            <p className="text-[11px] text-slate-600 mb-3">
              Enter the 10-digit phone number or booking reference to pull up your match pass instantly.
            </p>

            <form onSubmit={handleLookupGuestPass} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                aria-label="Enter 10-digit phone or booking reference"
                placeholder="Enter 10-digit phone or BK-... ID"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                className="min-h-[44px] md:min-h-0 flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#047857] bg-slate-50 focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={lookupLoading || !lookupQuery.trim()}
                className="min-h-[44px] md:min-h-0 px-4 py-2 bg-[#047857] hover:bg-[#065F46] disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer shrink-0"
              >
                {lookupLoading ? "Searching..." : "Find Pass"}
              </button>
            </form>

            {lookupError && (
              <p className="text-[11px] text-rose-700 font-semibold mt-2 text-left flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{lookupError}</span>
              </p>
            )}

            {lookupResults && lookupResults.length > 0 && (
              <div className="mt-3.5 space-y-2 text-left">
                <p className="text-[11px] font-bold text-emerald-800">Found {lookupResults.length} Match Pass(es):</p>
                {lookupResults.map((res: any) => (
                  <div key={res.booking_id} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2 shadow-2xs">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-black text-[#047857]">{res.booking_id}</span>
                        <span className="text-[10px] font-bold text-slate-600">• {res.status}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-900">{res.turf_name}</p>
                      <p className="text-[11px] text-slate-600">📅 {res.date} • ⏰ {res.start_time} - {res.end_time}</p>
                    </div>
                    <Link
                      to={res.pass_url || `/confirmation/${res.booking_id}`}
                      className="min-h-[44px] md:min-h-0 inline-flex items-center px-3 py-1.5 rounded-lg bg-[#047857] text-white text-[11px] font-bold hover:bg-[#065F46] shrink-0"
                    >
                      View Pass
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed =
              booking.status === "CONFIRMED" || booking.status === "UPCOMING";
            const isCheckedIn = booking.status === "CHECKED_IN";
            const isCompleted = booking.status === "COMPLETED";
            const isCancelled = booking.status === "CANCELLED";

            return (
              <div
                key={booking.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 sm:p-6 shadow-pitch-card transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-black text-sm text-slate-900 tracking-wide">
                      {booking.booking_id}
                    </span>
                    <span className="text-xs text-slate-600">
                      Booked {new Date(booking.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Status Badge */}
                  <div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        isConfirmed
                          ? "bg-[#ECFDF5] text-[#047857] border border-emerald-200"
                          : isCheckedIn
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : isCompleted
                              ? "bg-slate-100 text-slate-700"
                              : isCancelled
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  <div>
                    <span className="text-[10px] text-slate-600 uppercase font-bold">
                      Turf / Ground
                    </span>
                    <h2 className="text-base font-bold text-slate-900">
                      {booking.turf_details?.name}
                    </h2>
                    <p className="text-xs text-slate-600 flex items-center space-x-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#047857] shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {booking.turf_details?.location}
                      </span>
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-600 uppercase font-bold">
                      Date &amp; Timings
                    </span>
                    <p className="text-xs font-bold text-slate-900 flex items-center space-x-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                      <span>
                        {new Date(booking.date).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 flex items-center space-x-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>
                        {booking.start_time.slice(0, 5)} - {booking.end_time.slice(0, 5)}
                      </span>
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-600 uppercase font-bold">
                      Pricing &amp; Payment
                    </span>
                    <p className="text-sm font-extrabold text-slate-900">
                      Total: ₹{Number(booking.final_amount).toLocaleString("en-IN")}
                    </p>
                    {Number(booking.balance_due) > 0 ? (
                      <p className="text-xs text-amber-800 font-bold">
                        ₹{Number(booking.balance_due).toLocaleString("en-IN")} due at venue
                      </p>
                    ) : (
                      <p className="text-xs text-[#047857] font-semibold">
                        Paid Full (₹{Number(booking.amount_paid).toLocaleString("en-IN")})
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 justify-start md:justify-end">
                    {/* Pay Remaining Balance via Razorpay */}
                    {isConfirmed && Number(booking.balance_due) > 0 && (
                      <button
                        type="button"
                        onClick={() => handlePayRemainingBalance(booking)}
                        disabled={balancePayingId === booking.booking_id}
                        className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {balancePayingId === booking.booking_id
                            ? "Processing..."
                            : `Pay ₹${Number(booking.balance_due).toLocaleString("en-IN")} Balance`}
                        </span>
                      </button>
                    )}

                    {/* View QR Pass */}
                    {(isConfirmed || isCheckedIn) && (
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForQR(booking)}
                        className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl bg-[#ECFDF5] hover:bg-emerald-100 text-[#047857] border border-emerald-200 text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>QR Pass</span>
                      </button>
                    )}

                    {/* View Receipt */}
                    {Number(booking.amount_paid) > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForReceipt(booking)}
                        className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                        <span>Receipt</span>
                      </button>
                    )}

                    {/* Reschedule Button */}
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => handleOpenReschedule(booking)}
                        className="min-h-[44px] md:min-h-0 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                        <span>Reschedule</span>
                      </button>
                    )}

                    {/* Review Completed Match */}
                    {isCompleted && (
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForReview(booking)}
                        className="min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                        <span>Rate Ground</span>
                      </button>
                    )}

                    {/* Cancel Booking */}
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForCancel(booking)}
                        className="min-h-[44px] md:min-h-0 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center space-x-1 transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(selectedBookingForReschedule)}
        onClose={() => setSelectedBookingForReschedule(null)}
        maxWidth="lg"
        title="Select New Date & Slot"
        description="Reschedule Match"
      >
        {selectedBookingForReschedule && (
          <div className="space-y-5">
            <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-2xl text-xs space-y-1">
              <p className="font-bold text-slate-900">
                Current Booking: {selectedBookingForReschedule.turf_details?.name}
              </p>
              <p className="text-slate-600">
                Scheduled on {new Date(selectedBookingForReschedule.date).toLocaleDateString()} at{" "}
                {selectedBookingForReschedule.start_time.slice(0, 5)} - {selectedBookingForReschedule.end_time.slice(0, 5)}
              </p>
            </div>

            {/* Date Input */}
            <div>
              <label htmlFor="reschedule-date" className="text-xs font-bold text-slate-700 block mb-1">
                Choose New Match Date:
              </label>
              <input
                id="reschedule-date"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={rescheduleDate}
                onChange={(e) => {
                  setRescheduleDate(e.target.value);
                  loadRescheduleSlots(selectedBookingForReschedule.turf, e.target.value);
                }}
                className="min-h-[44px] md:min-h-0 w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:border-[#047857] cursor-pointer"
              />
            </div>

            {/* Slot Selector */}
            <div>
              <p className="text-xs font-bold text-slate-700 block mb-1">
                Available Slots on {rescheduleDate}:
              </p>
              {loadingSlots ? (
                <div className="py-8 text-center text-xs text-slate-600 animate-pulse">
                  Checking real-time slot availability...
                </div>
              ) : availableRescheduleSlots.filter((s) => s.status === "AVAILABLE").length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-600 bg-slate-50 rounded-xl border border-slate-200">
                  No slots available on this date. Please choose another date.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                  {availableRescheduleSlots
                    .filter((s) => s.status === "AVAILABLE")
                    .map((slot) => {
                      const isSelected = selectedRescheduleSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedRescheduleSlotId(slot.id)}
                          className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer text-center ${
                            isSelected
                              ? "bg-[#047857] text-white border-[#047857] shadow-sm"
                              : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300"
                          }`}
                        >
                          <div>{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</div>
                          <div className={`text-[10px] mt-0.5 ${isSelected ? "text-emerald-100" : "text-[#047857]"}`}>
                            ₹{slot.price}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedBookingForReschedule(null)}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedRescheduleSlotId || rescheduleLoading}
                onClick={handleConfirmReschedule}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] disabled:opacity-50 text-white font-bold text-xs shadow-emerald-glow cursor-pointer"
              >
                {rescheduleLoading ? "Rescheduling..." : "Confirm New Slot"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* QR Digital Match Pass Modal */}
      <Modal
        isOpen={Boolean(selectedBookingForQR)}
        onClose={() => setSelectedBookingForQR(null)}
        maxWidth="2xl"
        ariaLabel="Digital Match Pass"
        title={selectedBookingForQR ? `Match Pass #${selectedBookingForQR.booking_id}` : "Match Pass"}
      >
        {selectedBookingForQR && (
          <FriendsTurfMatchPass
            passData={{
              booking_id: selectedBookingForQR.booking_id,
              turf_name: selectedBookingForQR.turf_details?.name || "Friends Turf Arena",
              turf_location: selectedBookingForQR.turf_details?.location || "Tiruppur",
              surface_spec: selectedBookingForQR.turf_details?.surface_spec || "50mm Pro Turf",
              lighting_spec: selectedBookingForQR.turf_details?.lighting_spec || "500 Lux Anti-Glare LED",
              date: selectedBookingForQR.date,
              start_time: selectedBookingForQR.start_time,
              end_time: selectedBookingForQR.end_time,
              customer_name: user?.full_name || "Player",
              customer_phone: user?.phone || "",
              total_amount: Number(selectedBookingForQR.final_amount || selectedBookingForQR.total_amount || 0),
              amount_paid: Number(selectedBookingForQR.amount_paid || 0),
              balance_due: Number(selectedBookingForQR.balance_due || 0),
              status: selectedBookingForQR.status,
              booking_status: selectedBookingForQR.status,
              is_used: selectedBookingForQR.status === "CHECKED_IN",
              checked_in_at: selectedBookingForQR.checked_in_at,
              qr_base64: selectedBookingForQR.qr_ticket_data?.qr_base64,
            }}
            showActions={true}
            onBalancePaid={() => {
              fetchBookings();
            }}
          />
        )}
      </Modal>

      {/* Cancel Modal */}
      <Modal
        isOpen={Boolean(selectedBookingForCancel)}
        onClose={() => setSelectedBookingForCancel(null)}
        maxWidth="md"
        title="Cancel Match Booking?"
      >
        {selectedBookingForCancel && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Are you sure you want to cancel booking{" "}
              <strong className="text-slate-900">
                {selectedBookingForCancel.booking_id}
              </strong>
              ? As per our policy, eligible refunds are instantly credited to your Turf Wallet.
            </p>

            <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-1.5 text-[11px] text-amber-900">
              <span className="font-bold flex items-center space-x-1.5 text-amber-950">
                <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                <span>Automated Cancellation &amp; Refund Policy</span>
              </span>
              <ul className="list-disc pl-4 space-y-1 text-amber-900">
                <li>
                  <strong>100% Refund:</strong> Cancellations &gt; {bookingRules?.cancellationFullRefundHours ?? 24} hours before kickoff
                </li>
                <li>
                  <strong>{bookingRules?.partialRefundPercent ?? 50}% Refund:</strong> Between {bookingRules?.cancellationPartialRefundHours ?? 6} and {bookingRules?.cancellationFullRefundHours ?? 24} hours before kickoff
                </li>
                <li>
                  <strong>Non-Refundable:</strong> Cancellations within {bookingRules?.cancellationPartialRefundHours ?? 6} hours of kickoff
                </li>
              </ul>
            </div>

            <div>
              <label htmlFor="cancel-booking-reason" className="text-xs font-bold text-slate-700 block mb-1">
                Reason for cancellation:
              </label>
              <textarea
                id="cancel-booking-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Team unavailable, weather, schedule conflict..."
                className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-slate-900 focus:border-[#047857]"
                rows={3}
              />
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedBookingForCancel(null)}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleCancelBooking}
                disabled={cancelLoading}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm cursor-pointer"
              >
                {cancelLoading ? "Processing..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(selectedBookingForReview)}
        onClose={() => setSelectedBookingForReview(null)}
        maxWidth="md"
        title={
          <div className="flex items-center space-x-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Rate Your Match Experience
            </h2>
          </div>
        }
      >
        {selectedBookingForReview && (
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <div className="space-y-3 text-xs">
              <div>
                <p className="font-bold text-slate-700 block mb-1">
                  Overall Ground Rating (1 - 5 Stars):
                </p>
                <div className="flex space-x-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={star <= reviewForm.rating}
                      onClick={() =>
                        setReviewForm({ ...reviewForm, rating: star })
                      }
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 cursor-pointer rounded-xl hover:bg-amber-50"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewForm.rating
                            ? "text-amber-500 fill-amber-500"
                            : "text-slate-300"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-facility-rating" className="font-bold text-slate-700 block mb-1">
                  Turf Surface &amp; Lighting Quality:
                </label>
                <input
                  id="review-facility-rating"
                  type="range"
                  min="1"
                  max="5"
                  value={reviewForm.facility_rating}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      facility_rating: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#047857] min-h-[44px] md:min-h-0"
                />
                <span className="text-[11px] text-slate-600">
                  Rating: {reviewForm.facility_rating} / 5
                </span>
              </div>

              <div>
                <label htmlFor="review-comments" className="font-bold text-slate-700 block mb-1">
                  Your Review / Comments:
                </label>
                <textarea
                  id="review-comments"
                  required
                  value={reviewForm.review_text}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      review_text: e.target.value,
                    })
                  }
                  placeholder="How was the turf bounce, floodlights, and changing rooms?"
                  className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-slate-900 focus:border-[#047857]"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedBookingForReview(null)}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewLoading}
                className="min-h-[44px] md:min-h-0 flex-1 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold text-xs shadow-emerald-glow cursor-pointer"
              >
                {reviewLoading ? "Submitting..." : "Post Review"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Official Tax Receipt Modal */}
      {selectedBookingForReceipt && (
        <ReceiptModal
          isOpen={!!selectedBookingForReceipt}
          onClose={() => setSelectedBookingForReceipt(null)}
          identifier={selectedBookingForReceipt.booking_id}
        />
      )}
    </div>
  );
};

