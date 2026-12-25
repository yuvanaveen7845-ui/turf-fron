import React, { useState, useEffect, useId } from "react";
import {
  CreditCard,
  Search,
  CheckCircle,
  AlertCircle,
  DollarSign,
  User,
  Calendar,
  Clock,
  ArrowRight,
  ShieldCheck,
  Receipt,
  FileText,
  Banknote,
  QrCode,
  Building2,
  MoreHorizontal,
} from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { AdminPaymentQRModal } from "./AdminPaymentQRModal";

interface RecordOfflinePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedBookingId?: string | number;
  onPaymentSuccess?: (res: any) => void;
}

export const RecordOfflinePaymentModal: React.FC<RecordOfflinePaymentModalProps> = ({
  isOpen,
  onClose,
  preselectedBookingId,
  onPaymentSuccess,
}) => {
  const { isAdmin } = useAuth();
  const [showUPIQR, setShowUPIQR] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  // Form State
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "UPI" | "CARD" | "BANK_TRANSFER" | "OTHER"
  >("CASH");
  const [amount, setAmount] = useState<string>("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receiptData, setReceiptData] = useState<any | null>(null);
  const baseId = useId();

  // Load preselected booking if provided
  useEffect(() => {
    if (isOpen && preselectedBookingId) {
      api
        .get(`/bookings/${preselectedBookingId}/`)
        .then((res) => {
          setSelectedBooking(res.data);
          setAmount(String(res.data.balance_due || res.data.final_amount || "0"));
        })
        .catch(console.error);
    } else if (isOpen) {
      setSelectedBooking(null);
      setReceiptData(null);
      setErrorMsg("");
      setSearchQuery("");
      setSearchResults([]);
    }
  }, [isOpen, preselectedBookingId]);

  // Live search for bookings
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.get(`/bookings/?search=${encodeURIComponent(searchQuery.trim())}`);
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.results)
          ? res.data.results
          : [];
        setSearchResults(list.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectBooking = (booking: any) => {
    setSelectedBooking(booking);
    const bal = Number(booking.balance_due ?? (booking.amount_paid ? 0 : booking.final_amount));
    setAmount(bal > 0 ? String(bal) : "0");
    setSearchResults([]);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) {
      setErrorMsg("Please select a booking to record payment for.");
      return;
    }

    const balDue = Number(selectedBooking.balance_due ?? (selectedBooking.amount_paid ? 0 : selectedBooking.final_amount));
    if (balDue <= 0) {
      setErrorMsg("This booking is already fully paid. No further balance collection is allowed.");
      return;
    }

    const payAmount = parseFloat(amount);
    if (!payAmount || payAmount <= 0) {
      setErrorMsg("Please enter a valid positive payment amount.");
      return;
    }

    if (payAmount > balDue) {
      setErrorMsg(`Payment amount ₹${payAmount} cannot exceed the remaining balance due of ₹${balDue}.`);
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await api.post("/payments/manual-collect/", {
        booking_id: selectedBooking.id,
        amount: payAmount,
        payment_method: paymentMethod,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setReceiptData(res.data);
      if (onPaymentSuccess) {
        onPaymentSuccess(res.data);
      }
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Failed to record offline payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Offline Payment"
      description="Quickly record cash, UPI, or card collections received directly at the turf desk"
      maxWidth="md"
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center space-x-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success / Receipt Screen */}
        {receiptData ? (
          <div className="p-5 bg-[#F0FDF4] border border-emerald-200 rounded-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-[#047857] rounded-2xl flex items-center justify-center mx-auto shadow-sm" aria-hidden="true">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Payment Recorded Successfully!
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Receipt #{receiptData.payment?.payment_id || "OFFLINE-REC"} •{" "}
                <span className="font-bold text-[#047857]">
                  ₹{Number(receiptData.payment?.amount || amount).toLocaleString("en-IN")} ({paymentMethod})
                </span>
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-emerald-100 text-left space-y-1.5 font-medium text-slate-700">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Booking Reference:</span>
                <strong className="font-mono text-slate-900">
                  #{receiptData.booking?.booking_number || selectedBooking?.booking_id || selectedBooking?.id}
                </strong>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">New Booking Status:</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-[#047857]">
                  {receiptData.booking?.status || "CONFIRMED"}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-600">Remaining Balance:</span>
                <strong className="font-mono text-slate-900">
                  ₹{Number(receiptData.booking?.balance_due || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-900 text-left flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse shrink-0" aria-hidden="true" />
              <span>
                Match Pass QR is now activated! Player can present their pass at the entrance gate scanner to check in and access the turf.
              </span>
            </div>

            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setReceiptData(null);
                  setSelectedBooking(null);
                  setSearchQuery("");
                }}
              >
                Record Another Payment
              </Button>
              <Button variant="primary" size="sm" onClick={onClose}>
                Done &amp; Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            {/* Step 1: Select Booking */}
            {!selectedBooking ? (
              <div className="space-y-2">
                <label htmlFor={`${baseId}-search`} className="block font-bold text-slate-700">
                  Step 1: Find Customer Booking
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id={`${baseId}-search`}
                    type="text"
                    placeholder="Search by Booking ID, Customer name, Phone, or Pitch..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-[44px] md:min-h-0 pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#047857]"
                    autoFocus
                  />
                  {isSearching && (
                    <span className="text-[10px] text-slate-600 absolute right-3 top-1/2 -translate-y-1/2 animate-pulse">
                      Searching...
                    </span>
                  )}
                </div>

                {/* Search Dropdown Results */}
                {searchResults.length > 0 && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto bg-white shadow-lg">
                    {searchResults.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleSelectBooking(b)}
                        className="w-full min-h-[44px] p-3 hover:bg-emerald-50/60 cursor-pointer flex items-center justify-between text-left gap-2 transition"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            #{b.booking_id || b.id} • {b.customer_details?.full_name || "Guest"}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {b.turf_details?.name || "Pitch"} • {b.date} ({b.start_time?.slice(0, 5)})
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-[#047857]">
                            ₹{Number(b.final_amount).toLocaleString("en-IN")}
                          </span>
                          {Number(b.balance_due) > 0 && (
                            <div className="text-[10px] text-amber-700 font-bold">
                              Due: ₹{Number(b.balance_due).toLocaleString("en-IN")}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Selected Booking Summary Card */
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase text-[#047857] tracking-wider">
                    Selected Match Booking
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(null)}
                    className="min-h-[44px] md:min-h-0 px-2 text-[11px] text-slate-600 hover:text-rose-700 font-bold transition cursor-pointer"
                  >
                    Change Booking
                  </button>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-black text-slate-900 text-sm">
                      #{selectedBooking.booking_id || selectedBooking.id} •{" "}
                      {selectedBooking.customer_details?.full_name || "Guest"}
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {selectedBooking.turf_details?.name || "Pitch"} • {selectedBooking.date} at{" "}
                      {selectedBooking.start_time?.slice(0, 5)} - {selectedBooking.end_time?.slice(0, 5)}
                    </p>
                    {selectedBooking.customer_details?.phone && (
                      <p className="text-[11px] text-slate-600">
                        Phone: {selectedBooking.customer_details.phone}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-slate-600 uppercase font-bold block">
                      Amount Due
                    </span>
                    {Number(selectedBooking.balance_due ?? (selectedBooking.amount_paid ? 0 : selectedBooking.final_amount)) > 0 ? (
                      <span className="text-base font-black text-amber-700 font-mono">
                        ₹{Number(selectedBooking.balance_due ?? selectedBooking.final_amount).toLocaleString("en-IN")}
                      </span>
                    ) : (
                      <span className="inline-block mt-0.5 text-[11px] font-black text-[#047857] bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ Fully Paid
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Payment Method */}
            {selectedBooking && Number(selectedBooking.balance_due ?? (selectedBooking.amount_paid ? 0 : selectedBooking.final_amount)) <= 0 ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-2">
                <CheckCircle className="w-6 h-6 text-[#047857] mx-auto" aria-hidden="true" />
                <p className="font-bold text-slate-900 text-xs">
                  This booking is already 100% settled.
                </p>
                <p className="text-slate-600 text-[11px]">
                  Total paid: ₹{Number(selectedBooking.amount_paid || selectedBooking.final_amount).toLocaleString("en-IN")} • No remaining balance due.
                </p>
                <div className="pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={onClose}>
                    Close Window
                  </Button>
                </div>
              </div>
            ) : selectedBooking && (
              <>
                <div className="space-y-1.5">
                  <span className="block font-bold text-slate-700">
                    How was the payment received?
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {([
                      { id: "CASH",          label: "Cash",       Icon: Banknote },
                      { id: "UPI",           label: "UPI / QR",   Icon: QrCode },
                      { id: "CARD",          label: "POS Card",   Icon: CreditCard },
                      { id: "BANK_TRANSFER", label: "Transfer",   Icon: Building2 },
                      { id: "OTHER",         label: "Other",      Icon: MoreHorizontal },
                    ] as { id: string; label: string; Icon: React.ElementType }[]).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={paymentMethod === m.id}
                        onClick={() => setPaymentMethod(m.id as any)}
                        className={`min-h-[44px] flex flex-col items-center justify-center gap-1.5 py-2.5 px-1.5 rounded-xl font-bold text-[11px] text-center border transition cursor-pointer ${
                          paymentMethod === m.id
                            ? "bg-emerald-50 text-[#047857] border-[#047857] ring-2 ring-emerald-500/20"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <m.Icon className="w-4 h-4" aria-hidden="true" />
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {paymentMethod === "UPI" && isAdmin && (
                    <div className="flex items-center justify-between gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl mt-2 animate-in fade-in duration-150">
                      <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-900">
                        <QrCode className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                        <span>Present official Counter UPI QR to player</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowUPIQR(true)}
                        className="min-h-[44px] md:min-h-0 px-3 py-1.5 bg-[#047857] hover:bg-[#065F46] text-white text-[11px] font-bold rounded-lg transition shadow-2xs cursor-pointer shrink-0"
                      >
                        Show QR Code
                      </button>
                    </div>
                  )}
                </div>

                {/* Step 3: Amount */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Input
                      label="Amount Received (₹)"
                      isRequired
                      type="number"
                      step="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="e.g. 1400"
                    />
                  </div>
                  <div>
                    <Input
                      label="Payment Reference / Transaction ID (Optional)"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="e.g. UPI Ref #402910394"
                    />
                  </div>
                </div>

                {/* Quick Quickfill Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-slate-600 font-semibold">Quick Set:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAmount(
                        String(
                          selectedBooking.balance_due ?? selectedBooking.final_amount ?? 0
                        )
                      )
                    }
                    className="min-h-[44px] md:min-h-0 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    Full Balance (₹{selectedBooking.balance_due ?? selectedBooking.final_amount ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAmount(
                        String(
                          Math.round(
                            Number(
                              selectedBooking.balance_due ?? selectedBooking.final_amount ?? 0
                            ) / 2
                          )
                        )
                      )
                    }
                    className="min-h-[44px] md:min-h-0 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    50% Advance
                  </button>
                </div>

                {/* Internal Notes */}
                <div>
                  <label htmlFor={`${baseId}-notes`} className="block font-bold text-slate-700 mb-1">
                    Internal Front-Desk Note (Optional)
                  </label>
                  <input
                    id={`${baseId}-notes`}
                    type="text"
                    placeholder="e.g. Collected cash at entrance desk from captain"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full min-h-[44px] md:min-h-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <Button type="button" variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={submitting}
                    leftIcon={<DollarSign className="w-4 h-4" />}
                  >
                    Record Payment
                  </Button>
                </div>
              </>
            )}
          </form>
        )}
      </div>

      <AdminPaymentQRModal
        isOpen={showUPIQR}
        onClose={() => setShowUPIQR(false)}
      />
    </Modal>
  );
};
