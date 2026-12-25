import React, { useState, useEffect } from "react";
import { useLocation, useParams, useNavigate, Link } from "react-router-dom";
import { CheckCircle, ArrowRight, ArrowLeft, Receipt, Ticket, Calendar, Star, ExternalLink } from "lucide-react";
import api from "../../services/api";
import { Booking } from "../../types";
import { FriendsTurfMatchPass } from "../../components/booking/FriendsTurfMatchPass";
import { ReceiptModal } from "../../components/payment/ReceiptModal";
import { Button } from "../../components/ui";
import { useBusinessSettings } from "../../hooks/useBusinessSettings";

export const BookingConfirmationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { bookingId } = useParams<{ bookingId: string }>();
  const { company } = useBusinessSettings();

  const state = location.state as { booking: Booking; payment?: any } | null;
  const [passData, setPassData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  useEffect(() => {
    const targetId = bookingId || state?.booking?.booking_id;
    if (targetId) {
      api
        .get(`/qr/pass/${targetId}/`)
        .then((res) => {
          setPassData(res.data);
        })
        .catch((err) => {
          console.error("Failed to load pass:", err);
          if (state?.booking) {
            setPassData({
              booking_id: state.booking.booking_id,
              turf_name: state.booking.turf_details?.name || "Friends Turf Arena",
              turf_location: state.booking.turf_details?.location || "Tiruppur",
              surface_spec: state.booking.turf_details?.surface_spec || "50mm Pro Turf",
              lighting_spec: state.booking.turf_details?.lighting_spec || "500 Lux Anti-Glare LED",
              date: state.booking.date,
              start_time: state.booking.start_time,
              end_time: state.booking.end_time,
              customer_name: "Player",
              amount_paid: Number(state.booking.amount_paid || 0),
              balance_due: Number(state.booking.balance_due || 0),
              status: state.booking.status,
              booking_status: state.booking.status,
              qr_base64: state.booking.qr_ticket_data?.qr_base64 || "",
            });
          }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [bookingId, state]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="h-96 rounded-3xl bg-white border border-slate-200 animate-pulse shadow-sm" />
      </div>
    );
  }

  if (!passData) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900">Match Pass Not Found</h1>
        <p className="text-slate-600 font-semibold">No active match pass session found.</p>
        <Link
          to="/"
          className="min-h-[44px] md:min-h-0 px-5 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold text-xs inline-flex items-center space-x-1.5 shadow-sm"
        >
          <span>Browse Turf Grounds</span>
        </Link>
      </div>
    );
  }

  const bookingRef = passData.booking_id || bookingId || state?.booking?.booking_id;
  const paidAmount = Number(passData.amount_paid || state?.booking?.amount_paid || state?.payment?.amount || 0);
  const balanceDue = Number(passData.balance_due || state?.booking?.balance_due || 0);

  const heroTitle =
    balanceDue <= 0
      ? "Payment Successful"
      : paidAmount > 0
      ? "Advance Deposit Confirmed"
      : "Match Reservation Locked";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-in fade-in duration-200">
      {/* Success Hero Header (Requirement #16) */}
      <div className="text-center space-y-3 print:hidden">
        <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full border shadow-sm animate-bounce ${
          balanceDue <= 0
            ? "bg-[#ECFDF5] text-[#047857] border-emerald-200"
            : "bg-amber-50 text-amber-800 border-amber-200"
        }`}>
          <CheckCircle className="w-8 h-8" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {heroTitle}
          </h1>
          <div className="mt-1 flex items-center justify-center gap-2 flex-wrap">
            <span className="text-2xl font-black text-[#047857] font-mono">
              ₹{paidAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Paid
            </span>
            {balanceDue > 0 && (
              <span className="text-sm font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                ₹{balanceDue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Due at Desk
              </span>
            )}
          </div>
          <div className="inline-flex items-center space-x-2 mt-2 px-3 py-1 bg-slate-100 rounded-full text-xs font-mono font-bold text-slate-700">
            <span>Booking Reference:</span>
            <span className="text-[#047857] font-black">{bookingRef}</span>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          {balanceDue <= 0
            ? "Your pitch reservation is locked and 100% settled. Present your digital optical pass at the gate turnstile scanner for instant admission."
            : "Your pitch reservation is locked. Please settle the remaining balance online or at the reception desk to unlock turnstile scanner access."}
        </p>

        {/* Action Buttons: [ Invite Squad ] [ Print Match Pass ] [ Print Receipt ] [ My Bookings ] */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              const formattedDate = new Date(passData.date).toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              });
              const message = `⚽ *Match Booked at Friends Turf!* \n\n📍 *Arena:* ${passData.turf_name}\n📅 *Date:* ${formattedDate}\n⏰ *Time:* ${passData.start_time?.slice(0, 5)} - ${passData.end_time?.slice(0, 5)}\n📌 *Location:* ${passData.turf_location}\n🎟️ *Pass Code:* ${bookingRef}\n\n_Be on the turf 15 mins prior to kickoff!_`;
              const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
              window.open(whatsappUrl, "_blank");
            }}
            className="min-h-[44px] md:min-h-0 inline-flex items-center justify-center font-black text-xs px-4 py-2 rounded-xl gap-1.5 bg-[#15803D] hover:bg-[#166534] text-white shadow-sm shadow-emerald-600/30 active:scale-95 transition-all cursor-pointer"
          >
            <span>Invite Squad on WhatsApp</span>
          </button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/print/pass/${bookingRef}?autoprint=true`)}
            leftIcon={<Ticket className="w-4 h-4" />}
          >
            Print / Save Match Pass
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/print/receipt/${bookingRef}?autoprint=true`)}
            leftIcon={<Receipt className="w-4 h-4 text-[#047857]" />}
          >
            Official Tax Invoice
          </Button>

          <Link
            to="/my-bookings"
            className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center space-x-1.5 shadow-sm transition"
          >
            <Calendar className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>My Bookings</span>
          </Link>
        </div>
      </div>

      {/* Render Official Match Pass Component */}
      <div id="match-pass-section">
        <FriendsTurfMatchPass passData={passData} showActions={true} />
      </div>

      {/* Google Rate Tab / Card */}
      <div className="max-w-2xl mx-auto bg-gradient-to-r from-amber-50/90 via-white to-amber-50/90 border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center space-x-3.5 text-center sm:text-left">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-700 to-amber-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
            <Star className="w-6 h-6 fill-white" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center justify-center sm:justify-start space-x-1 mb-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
              ))}
              <span className="text-xs font-black text-slate-800 ml-1">4.9 / 5.0 Google Rating</span>
            </div>
            <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">Rate Friends Turf on Google</h2>
            <p className="text-[11px] text-slate-600">Your rating helps fellow athletes and sports lovers in Tiruppur discover our grounds.</p>
          </div>
        </div>

        <a
          href={company.google_review_url || "https://maps.google.com/?q=Friends+Turf+Tiruppur"}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] md:min-h-0 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-xs shadow-md shadow-amber-500/25 transition flex items-center space-x-1.5 shrink-0 cursor-pointer active:scale-95"
        >
          <Star className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
          <span>Rate on Google</span>
          <ExternalLink className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
        </a>
      </div>

      {/* Post-Booking Navigation Links */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200 max-w-2xl mx-auto print:hidden">
        <Link
          to="/"
          className="min-h-[44px] md:min-h-0 inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-[#047857] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Book Another Session</span>
        </Link>

        <Link
          to="/my-bookings"
          className="min-h-[44px] md:min-h-0 inline-flex items-center space-x-1.5 text-xs font-bold text-[#047857] hover:text-[#065F46] transition-colors"
        >
          <span>View All My Bookings</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Receipt Modal */}
      {isReceiptOpen && (
        <ReceiptModal
          isOpen={isReceiptOpen}
          onClose={() => setIsReceiptOpen(false)}
          identifier={bookingRef}
        />
      )}
    </div>
  );
};
