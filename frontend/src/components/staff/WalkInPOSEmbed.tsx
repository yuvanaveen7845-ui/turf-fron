import React, { useState, useEffect, useId } from "react";
import {
  UserPlus,
  Calendar,
  Clock,
  DollarSign,
  CheckCircle2,
  Sparkles,
  Layers,
  Phone,
  User,
  CreditCard,
  Printer,
  QrCode,
} from "lucide-react";
import api from "../../services/api";
import { Turf, TimeSlot } from "../../types";
import { Button, Input, Select } from "../ui";
import { formatTime12h } from "../../utils/timeFormat";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { AdminPaymentQRModal } from "../admin/AdminPaymentQRModal";

interface WalkInPOSEmbedProps {
  onSuccess?: (booking: any) => void;
}

export const WalkInPOSEmbed: React.FC<WalkInPOSEmbedProps> = ({ onSuccess }) => {
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [showUPIQR, setShowUPIQR] = useState(false);
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [selectedTurfId, setSelectedTurfId] = useState<string>("");
  const [todaySlots, setTodaySlots] = useState<TimeSlot[]>([]);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI">("CASH");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [successBooking, setSuccessBooking] = useState<any>(null);

  const playerNameId = useId();
  const playerPhoneId = useId();

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    api
      .get("/turfs/")
      .then((res) => {
        const raw = res.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : [];
        setTurfs(list);
        if (list.length > 0) setSelectedTurfId(String(list[0].id));
      })
      .catch((err) => {
        console.error(err);
        setTurfs([]);
      });
  }, []);

  const loadSlots = () => {
    if (!selectedTurfId) return;
    setSlotsLoading(true);
    api
      .get(`/turfs/${selectedTurfId}/availability/?date=${todayStr}`)
      .then((res) => setTodaySlots(res.data?.slots || []))
      .catch((err) => {
        console.error(err);
        setTodaySlots([]);
      })
      .finally(() => setSlotsLoading(false));
  };

  useEffect(() => {
    loadSlots();
    setSelectedSlotIds([]);
  }, [selectedTurfId]);

  const toggleSlot = (slotId: string) => {
    setSelectedSlotIds((prev) =>
      prev.includes(slotId) ? prev.filter((id) => id !== slotId) : [...prev, slotId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlotIds.length === 0) {
      toast.warning("Please select at least one open time slot.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/bookings/staff/walk-in/", {
        turf_id: selectedTurfId,
        slot_ids: selectedSlotIds,
        customer_name: customerName,
        customer_phone: customerPhone,
        payment_type: "FULL",
        payment_method: paymentMode === "UPI" ? "UPI" : "CASH",
        notes: `${notes ? notes + " • " : ""}Paid via ${paymentMode} at reception counter`,
      });

      const data = res.data;
      setSuccessBooking(data);
      toast.success("Walk-in booking created and paid successfully!");
      setSelectedSlotIds([]);
      setCustomerName("");
      setCustomerPhone("");
      setNotes("");
      loadSlots();

      if (onSuccess) onSuccess(data);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to create walk-in booking.");
    } finally {
      setLoading(false);
    }
  };

  const selectedSlotsObjects = todaySlots.filter((s) => selectedSlotIds.includes(s.id));
  const totalAmount = selectedSlotsObjects.reduce((acc, s) => acc + Number(s.price), 0);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-2">
          <span className="p-1.5 rounded-lg bg-[#ECFDF5] text-[#047857]">
            <UserPlus className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Instant Walk-In & Counter POS
          </h2>
        </div>
        <p className="text-xs text-slate-600 mt-0.5">
          Fast-track spot reservation with immediate cash or UPI payment recording
        </p>
      </div>

      {successBooking ? (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4 animate-in zoom-in-95 duration-200">
          <div className="w-12 h-12 rounded-full bg-[#047857] text-white flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">Walk-In Booking Confirmed!</h3>
            <p className="text-xs text-emerald-900 font-mono mt-1">
              Booking Ref: <strong>#{successBooking.booking_id}</strong>
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(
                  `/print/receipt/${successBooking.booking_id}?autoprint=true`,
                  "_blank"
                )
              }
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Print Receipt
            </Button>
            <Button
              size="sm"
              onClick={() => setSuccessBooking(null)}
            >
              New Walk-In
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Turf Arena Picker */}
          <div>
            <p className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              1. Select Pitch Arena
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {turfs.map((turf) => (
                <button
                  key={turf.id}
                  type="button"
                  aria-pressed={selectedTurfId === String(turf.id)}
                  onClick={() => setSelectedTurfId(String(turf.id))}
                  className={`p-3 min-h-[44px] md:min-h-0 rounded-xl border text-left transition cursor-pointer ${
                    selectedTurfId === String(turf.id)
                      ? "border-[#047857] bg-emerald-50/70 text-slate-900 font-black shadow-xs ring-1 ring-[#047857]"
                      : "border-slate-200 hover:border-slate-300 text-slate-700 bg-white"
                  }`}
                >
                  <p className="text-xs font-bold">{turf.name}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">{turf.sport_type}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Today's Slots Picker */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                2. Select Available Slot(s)
              </p>
              <span className="text-[11px] text-[#047857] font-bold">
                {todaySlots.filter((s) => s.is_available).length} open slots today
              </span>
            </div>

            {slotsLoading ? (
              <div className="h-20 bg-slate-100 rounded-xl animate-pulse" />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto p-1">
                {todaySlots.map((slot) => {
                  const isSelected = selectedSlotIds.includes(slot.id);
                  const isAvail = slot.is_available;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isAvail}
                      aria-pressed={isSelected}
                      onClick={() => toggleSlot(slot.id)}
                      className={`p-2 min-h-[44px] md:min-h-0 rounded-xl text-center text-xs transition font-mono ${
                        isSelected
                          ? "bg-[#047857] text-white font-bold shadow-sm cursor-pointer"
                          : isAvail
                          ? "bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-slate-800 font-semibold cursor-pointer"
                          : "bg-slate-100 text-slate-500 opacity-60 cursor-not-allowed line-through"
                      }`}
                    >
                      <div>{formatTime12h(slot.start_time)}</div>
                      <div className="text-[10px] font-bold mt-0.5">
                        ₹{Number(slot.price)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer & Payment Form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor={playerNameId} className="block text-xs font-bold text-slate-700 mb-1">
                Player / Squad Name
              </label>
              <input
                id={playerNameId}
                type="text"
                required
                placeholder="e.g. John Doe / Thunder FC"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl border border-slate-200 text-xs placeholder:text-slate-500 focus:ring-2 focus:ring-[#047857] focus:border-[#047857]"
              />
            </div>
            <div>
              <label htmlFor={playerPhoneId} className="block text-xs font-bold text-slate-700 mb-1">
                Phone Number (for SMS Match Pass)
              </label>
              <input
                id={playerPhoneId}
                type="tel"
                required
                placeholder="e.g. +91 98765 43210"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2 rounded-xl border border-slate-200 text-xs placeholder:text-slate-500 focus:ring-2 focus:ring-[#047857] focus:border-[#047857]"
              />
            </div>
          </div>

          {/* Payment Method & Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 bg-[#F8FAFC] -mx-6 -mb-6 p-4 sm:p-6 rounded-b-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Payment:</span>
              <button
                type="button"
                aria-pressed={paymentMode === "CASH"}
                onClick={() => setPaymentMode("CASH")}
                className={`px-3 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-bold transition cursor-pointer ${
                  paymentMode === "CASH"
                    ? "bg-[#047857] text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                💵 Cash Collected
              </button>
              <button
                type="button"
                aria-pressed={paymentMode === "UPI"}
                onClick={() => setPaymentMode("UPI")}
                className={`px-3 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-bold transition cursor-pointer ${
                  paymentMode === "UPI"
                    ? "bg-[#047857] text-white"
                    : "bg-white border border-slate-200 text-slate-700"
                }`}
              >
                📱 Counter UPI QR
              </button>
              {paymentMode === "UPI" && isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowUPIQR(true)}
                  className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 bg-emerald-100 hover:bg-emerald-200 text-[#047857] rounded-lg text-xs font-bold transition flex items-center space-x-1 cursor-pointer"
                  title="Display UPI QR code to customer"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show QR</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
              <div className="text-left sm:text-right">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Total Due</span>
                <p className="text-lg font-black text-slate-900 font-mono">₹{totalAmount.toLocaleString("en-IN")}</p>
              </div>

              <Button
                type="submit"
                isLoading={loading}
                disabled={selectedSlotIds.length === 0}
                className="shadow-emerald-glow"
              >
                Confirm Walk-In & Admit →
              </Button>
            </div>
          </div>
        </form>
      )}

      <AdminPaymentQRModal
        isOpen={showUPIQR}
        onClose={() => setShowUPIQR(false)}
      />
    </div>
  );
};
