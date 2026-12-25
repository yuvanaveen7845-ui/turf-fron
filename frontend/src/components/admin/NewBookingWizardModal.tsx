import React, { useState, useEffect, useMemo, useId } from "react";
import {
  Calendar,
  Clock,
  User,
  Phone,
  Layers,
  CreditCard,
  CheckCircle,
  AlertCircle,
  DollarSign,
  PlusCircle,
  UserPlus,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import api from "../../services/api";

interface NewBookingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookingCreated?: (booking: any) => void;
  defaultDate?: string;
  defaultTurfId?: number;
  preselectedCustomerId?: string | number;
}

export const NewBookingWizardModal: React.FC<NewBookingWizardModalProps> = ({
  isOpen,
  onClose,
  onBookingCreated,
  defaultDate,
  defaultTurfId,
  preselectedCustomerId,
}) => {
  // Wizard Steps: 1: Customer -> 2: Turf -> 3: Time -> 4: Payment
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Turfs & Slots
  const [turfs, setTurfs] = useState<any[]>([]);
  const [selectedTurf, setSelectedTurf] = useState<any | null>(null);
  const [date, setDate] = useState<string>(
    defaultDate || new Date().toISOString().split("T")[0]
  );
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [selectedSlotIds, setSelectedSlotIds] = useState<number[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Customer selection / creation
  const [customerMode, setCustomerMode] = useState<"SEARCH" | "NEW">("SEARCH");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerSearchResults, setCustomerSearchResults] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");

  // Payment Selection
  const [paymentOption, setPaymentOption] = useState<
    "PAID_CASH" | "PAID_UPI" | "PAY_ON_ARRIVAL" | "PARTIAL"
  >("PAID_CASH");
  const [notes, setNotes] = useState("");

  // Price Calculation
  const [priceData, setPriceData] = useState<any | null>(null);
  const [calculatingPrice, setCalculatingPrice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successBooking, setSuccessBooking] = useState<any | null>(null);
  const baseId = useId();

  // Load Turfs
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setErrorMsg("");
      setSuccessBooking(null);
      api
        .get("/turfs/")
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
          setTurfs(list);
          if (defaultTurfId) {
            const match = list.find((t: any) => t.id === defaultTurfId);
            if (match) setSelectedTurf(match);
          } else if (list.length > 0 && !selectedTurf) {
            setSelectedTurf(list[0]);
          }
        })
        .catch(console.error);
    }
  }, [isOpen, defaultTurfId]);

  // Customer search debounce
  useEffect(() => {
    if (!customerSearch || customerSearch.trim().length < 2) {
      setCustomerSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/auth/admin/customers/?search=${encodeURIComponent(customerSearch.trim())}`);
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCustomerSearchResults(list.slice(0, 5));
      } catch (err) {
        console.error(err);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [customerSearch]);

  // Fetch slots whenever turf or date changes
  useEffect(() => {
    if (selectedTurf && date) {
      setSlotsLoading(true);
      api
        .get(`/turfs/${selectedTurf.id}/availability/?date=${date}`)
        .then((res) => {
          const slotList = Array.isArray(res.data)
            ? res.data
            : Array.isArray(res.data?.slots)
            ? res.data.slots
            : [];
          setAvailableSlots(slotList);
          setSelectedSlotIds([]);
          setPriceData(null);
        })
        .catch(console.error)
        .finally(() => setSlotsLoading(false));
    }
  }, [selectedTurf, date]);

  // Price Calculation
  useEffect(() => {
    if (selectedTurf && date && selectedSlotIds.length > 0) {
      setCalculatingPrice(true);
      api
        .post("/bookings/price-preview/", {
          turf_id: selectedTurf.id,
          date: date,
          slot_ids: selectedSlotIds,
        })
        .then((res) => setPriceData(res.data))
        .catch(console.error)
        .finally(() => setCalculatingPrice(false));
    } else {
      setPriceData(null);
    }
  }, [selectedTurf, date, selectedSlotIds]);

  // Helper: calculate exact minutes of a slot
  const calcSlotMinutes = (slot: any): number => {
    if (!slot?.start_time || !slot?.end_time) return 60;
    const [sh, sm] = slot.start_time.split(":").map(Number);
    const [eh, em] = slot.end_time.split(":").map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff < 0) diff += 24 * 60;
    return diff > 0 ? diff : 60;
  };

  const is30MinPitch = useMemo(() => {
    if (!availableSlots || availableSlots.length === 0) return false;
    return availableSlots.some((s) => calcSlotMinutes(s) === 30);
  }, [availableSlots]);

  const [preferredDuration, setPreferredDuration] = useState<number>(60);

  const durationPresets = useMemo(() => {
    if (is30MinPitch) {
      return [
        { mins: 60, label: "60 mins", sub: "1.0 hr" },
        { mins: 90, label: "90 mins", sub: "1.5 hrs", badge: "+½h" },
        { mins: 120, label: "120 mins", sub: "2.0 hrs" },
        { mins: 150, label: "150 mins", sub: "2.5 hrs", badge: "+½h" },
        { mins: 180, label: "180 mins", sub: "3.0 hrs" },
        { mins: 240, label: "240 mins", sub: "4.0 hrs" },
      ];
    }
    return [
      { mins: 60, label: "60 mins", sub: "1.0 hr" },
      { mins: 120, label: "120 mins", sub: "2.0 hrs" },
      { mins: 180, label: "180 mins", sub: "3.0 hrs" },
      { mins: 240, label: "240 mins", sub: "4.0 hrs" },
    ];
  }, [is30MinPitch]);

  const totalDurationMins = useMemo(() => {
    return selectedSlotIds.reduce((acc, id) => {
      const slot = availableSlots.find((s) => s.id === id);
      return acc + (slot ? calcSlotMinutes(slot) : 60);
    }, 0);
  }, [selectedSlotIds, availableSlots]);

  const activeDurationMins = totalDurationMins > 0 ? totalDurationMins : preferredDuration;

  const handleDurationPresetClick = (mins: number) => {
    setPreferredDuration(mins);
    if (selectedSlotIds.length > 0) {
      const firstSelectedSlot = availableSlots.find((s) => s.id === selectedSlotIds[0]);
      if (firstSelectedSlot) {
        const newIds: number[] = [firstSelectedSlot.id];
        let accumulatedMins = calcSlotMinutes(firstSelectedSlot);
        let nextEndTime = firstSelectedSlot.end_time;
        while (accumulatedMins < mins) {
          const nextSlot = availableSlots.find(
            (s) => s.is_available && s.start_time === nextEndTime
          );
          if (!nextSlot) break;
          newIds.push(nextSlot.id);
          accumulatedMins += calcSlotMinutes(nextSlot);
          nextEndTime = nextSlot.end_time;
        }
        setSelectedSlotIds(newIds);
      }
    }
  };

  const handleSlotClick = (slot: any) => {
    if (!slot.is_available) return;

    if (selectedSlotIds.includes(slot.id)) {
      setSelectedSlotIds((prev) => prev.filter((id) => id !== slot.id));
      return;
    }

    const targetMins = preferredDuration || 60;
    const newIds: number[] = [slot.id];
    let accumulatedMins = calcSlotMinutes(slot);
    let nextEndTime = slot.end_time;

    while (accumulatedMins < targetMins) {
      const nextSlot = availableSlots.find(
        (s) => s.is_available && s.start_time === nextEndTime
      );
      if (!nextSlot) break;
      newIds.push(nextSlot.id);
      accumulatedMins += calcSlotMinutes(nextSlot);
      nextEndTime = nextSlot.end_time;
    }

    setSelectedSlotIds(newIds);
  };

  const toggleSlot = (id: number) => {
    const slot = availableSlots.find((s) => s.id === id);
    if (slot) {
      handleSlotClick(slot);
    } else {
      setSelectedSlotIds((prev) =>
        prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
      );
    }
  };

  const handleCreateBooking = async () => {
    setErrorMsg("");
    setSubmitting(true);

    try {
      const custName = selectedCustomer
        ? selectedCustomer.full_name || selectedCustomer.email
        : newCustomerName;
      const custPhone = selectedCustomer
        ? selectedCustomer.phone
        : newCustomerPhone;
      const custEmail = selectedCustomer
        ? selectedCustomer.email
        : newCustomerEmail;

      let paymentType: "FULL" | "PARTIAL" | "PENDING" = "FULL";
      let paymentMethod: "CASH" | "UPI" = "CASH";

      if (paymentOption === "PAID_CASH") {
        paymentType = "FULL";
        paymentMethod = "CASH";
      } else if (paymentOption === "PAID_UPI") {
        paymentType = "FULL";
        paymentMethod = "UPI";
      } else if (paymentOption === "PAY_ON_ARRIVAL") {
        paymentType = "PENDING";
        paymentMethod = "CASH";
      } else if (paymentOption === "PARTIAL") {
        paymentType = "PARTIAL";
        paymentMethod = "CASH";
      }

      let res;
      if (!selectedCustomer) {
        // Walk-in counter guest flow
        res = await api.post("/bookings/walk-in/", {
          turf_id: selectedTurf.id,
          date: date,
          slot_ids: selectedSlotIds,
          customer_name: custName,
          customer_phone: custPhone,
          payment_type: paymentType,
          payment_method: paymentMethod,
          notes: notes,
        });
      } else {
        // Registered customer counter reservation
        res = await api.post("/bookings/", {
          turf_id: selectedTurf.id,
          date: date,
          slot_ids: selectedSlotIds,
          customer_id: selectedCustomer.id,
          booking_type: "REGULAR",
          payment_type: paymentType,
          payment_method: paymentMethod,
          notes: notes,
        });
      }

      setSuccessBooking(res.data);
      if (onBookingCreated) {
        onBookingCreated(res.data);
      }
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Failed to create booking."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Match Booking"
      description="Fast 4-step wizard for front-desk reservations and walk-in counter bookings"
      maxWidth="lg"
    >
      <div className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center space-x-2 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Screen */}
        {successBooking ? (
          <div className="p-6 bg-[#F0FDF4] border border-emerald-200 rounded-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-emerald-100 text-[#047857] rounded-2xl flex items-center justify-center mx-auto shadow-sm" aria-hidden="true">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                Match Booking Confirmed!
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Ref <strong className="font-mono text-slate-900">#{successBooking.booking_id || successBooking.id}</strong> •{" "}
                {selectedTurf?.name} • {date}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-100 text-left space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-600">Player Name:</span>
                <strong className="text-slate-900">
                  {selectedCustomer?.full_name || newCustomerName || "Walk-In Guest"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Venue Pitch:</span>
                <strong className="text-slate-900">{selectedTurf?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Total Booking Amount:</span>
                <strong className="text-[#047857] font-mono text-sm">
                  ₹{Number(priceData?.final_amount || selectedTurf?.base_price || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSuccessBooking(null);
                  setSelectedSlotIds([]);
                  setStep(1);
                }}
              >
                + Create Another Booking
              </Button>
              <Button variant="primary" size="sm" onClick={onClose}>
                Done &amp; Close
              </Button>
            </div>
          </div>
        ) : (
          <div>
            {/* Step Progress Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1.5 bg-slate-100 rounded-2xl mb-4 text-[11px] font-bold">
              {[
                { s: 1, label: "1. Player" },
                { s: 2, label: "2. Pitch" },
                { s: 3, label: "3. Time Slot" },
                { s: 4, label: "4. Payment" },
              ].map((item) => (
                <button
                  key={item.s}
                  type="button"
                  aria-current={step === item.s ? "step" : undefined}
                  onClick={() => setStep(item.s as any)}
                  className={`min-h-[44px] md:min-h-0 py-1.5 px-2 rounded-xl transition cursor-pointer ${
                    step === item.s
                      ? "bg-[#047857] text-white shadow-sm"
                      : step > item.s
                      ? "bg-emerald-100 text-[#047857]"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Step 1: Customer */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
                  <button
                    type="button"
                    aria-pressed={customerMode === "SEARCH"}
                    onClick={() => setCustomerMode("SEARCH")}
                    className={`flex-1 min-h-[44px] md:min-h-0 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer ${
                      customerMode === "SEARCH" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Search Existing Player
                  </button>
                  <button
                    type="button"
                    aria-pressed={customerMode === "NEW"}
                    onClick={() => setCustomerMode("NEW")}
                    className={`flex-1 min-h-[44px] md:min-h-0 py-1.5 px-2 rounded-lg font-bold transition cursor-pointer ${
                      customerMode === "NEW" ? "bg-white text-[#047857] shadow-xs" : "text-slate-600"
                    }`}
                  >
                    + New Player / Walk-In
                  </button>
                </div>

                {customerMode === "SEARCH" ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      aria-label="Search player name, phone, or email"
                      placeholder="Search player name, phone, or email..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="w-full min-h-[44px] md:min-h-0 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-[#047857]"
                    />

                    {selectedCustomer && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <strong className="text-slate-900 block truncate">{selectedCustomer.full_name || selectedCustomer.email}</strong>
                          <div className="text-[11px] text-slate-600 truncate">
                            {selectedCustomer.phone} • {selectedCustomer.email}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(null)}
                          className="min-h-[44px] md:min-h-0 px-2 text-xs text-slate-600 hover:text-rose-700 font-bold cursor-pointer shrink-0"
                        >
                          Change
                        </button>
                      </div>
                    )}

                    {customerSearchResults.length > 0 && !selectedCustomer && (
                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-40 overflow-y-auto">
                        {customerSearchResults.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedCustomer(c)}
                            className="w-full min-h-[44px] p-2.5 hover:bg-slate-50 cursor-pointer flex justify-between items-center text-left gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{c.full_name || c.email}</div>
                              <div className="text-[11px] text-slate-600">{c.phone || "No phone"}</div>
                            </div>
                            <span className="text-[10px] font-bold text-[#047857] bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                              Select
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Player Full Name"
                      isRequired
                      placeholder="e.g. Rahul Sharma"
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                    />
                    <Input
                      label="Phone Number"
                      isRequired
                      placeholder="e.g. 9876543210"
                      value={newCustomerPhone}
                      onChange={(e) => setNewCustomerPhone(e.target.value)}
                    />
                    <div className="sm:col-span-2">
                      <Input
                        label="Email Address (Optional)"
                        placeholder="e.g. rahul@example.com"
                        value={newCustomerEmail}
                        onChange={(e) => setNewCustomerEmail(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-3 border-t border-slate-100">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep(2)}
                    disabled={!selectedCustomer && (!newCustomerName || !newCustomerPhone)}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    Next: Choose Pitch
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Turf */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto p-0.5">
                  {turfs.map((t) => {
                    const isSelected = selectedTurf?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedTurf(t)}
                        className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                          isSelected
                            ? "bg-emerald-50/80 border-[#047857] ring-2 ring-emerald-500/20"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {t.sport_type}
                          </span>
                          <span className="font-mono font-black text-[#047857] text-xs">
                            ₹{t.base_price}/hr
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm mt-1.5">{t.name}</h3>
                        <p className="text-[11px] text-slate-600">{t.surface_spec || "FIFA Synthetic Turf"}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between pt-3 border-t border-slate-100">
                  <Button variant="outline" size="sm" onClick={() => setStep(1)} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep(3)}
                    disabled={!selectedTurf}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    Next: Pick Time Slot
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Time Slot */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <label htmlFor={`${baseId}-date`} className="block font-bold text-slate-700 mb-1">Match Date</label>
                    <input
                      id={`${baseId}-date`}
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[44px] md:min-h-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-[#047857]"
                    />
                  </div>
                  <div className="sm:pb-2">
                    <span className="text-[11px] font-bold text-slate-600">
                      {selectedTurf?.name}
                    </span>
                  </div>
                </div>

                {/* Match Duration Selector */}
                <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block font-bold text-slate-800 text-xs">
                      Target Match Duration
                    </span>
                    <span className="text-[10px] font-semibold text-slate-600">
                      {is30MinPitch ? "30-min intervals (90m, 150m supported)" : "60-min intervals"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {durationPresets.map((p) => {
                      const isSelected = activeDurationMins === p.mins;
                      return (
                        <button
                          key={p.mins}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleDurationPresetClick(p.mins)}
                          className={`min-h-[44px] md:min-h-0 py-2 px-1.5 rounded-xl text-center border font-bold transition-all cursor-pointer relative ${
                            isSelected
                              ? "bg-[#047857] text-white border-[#047857] shadow-xs"
                              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {p.badge && (
                            <span className={`absolute -top-1 -right-1 text-[8px] font-black px-1 rounded-full border ${
                              isSelected ? "bg-amber-400 text-slate-950 border-amber-300" : "bg-emerald-100 text-emerald-900 border-emerald-200"
                            }`}>
                              {p.badge}
                            </span>
                          )}
                          <div className="text-xs leading-none">{p.mins}m</div>
                          <div className={`text-[9px] mt-0.5 ${isSelected ? "text-emerald-100" : "text-slate-600"}`}>
                            {p.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-600">
                    💡 Select a duration above, then click any open slot below to auto-fill consecutive intervals.
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <span className="block font-bold text-slate-700">
                      Available Time Slots ({availableSlots.filter((s) => s.is_available).length} Open)
                    </span>
                    {totalDurationMins > 0 && (
                      <span className="text-[11px] font-bold text-[#047857] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {totalDurationMins} Mins ({totalDurationMins / 60} hrs • {selectedSlotIds.length} slots)
                      </span>
                    )}
                  </div>
                  {slotsLoading ? (
                    <div className="p-8 text-center text-slate-600 animate-pulse">Loading slots...</div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
                      {availableSlots.map((slot) => {
                        const isAvailable = slot.is_available;
                        const isOngoing = slot.is_ongoing || slot.slot_state === "ONGOING";
                        const isSelected = selectedSlotIds.includes(slot.id);
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={!isAvailable}
                            aria-pressed={isSelected}
                            onClick={() => toggleSlot(slot.id)}
                            className={`min-h-[44px] md:min-h-0 p-2 rounded-xl text-center border font-bold transition ${
                              isSelected
                                ? "bg-[#047857] text-white border-[#047857] shadow-sm cursor-pointer"
                                : isAvailable
                                ? "bg-emerald-50 text-[#047857] border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                                : isOngoing
                                ? "bg-amber-50 text-amber-900 border-amber-300 cursor-not-allowed"
                                : "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed opacity-70 line-through"
                            }`}
                          >
                            <div className="text-xs">{slot.start_time.slice(0, 5)}</div>
                            <div className="text-[10px] font-normal">
                              {isAvailable ? `₹${slot.price}` : isOngoing ? "in session" : "past"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {priceData && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#047857]">Calculated Amount</span>
                      <div className="text-base font-black text-slate-900 font-mono">
                        ₹{Number(priceData.final_amount).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-700 block">
                        {totalDurationMins} Mins ({totalDurationMins / 60} hrs)
                      </span>
                      <span className="text-[10px] text-slate-600">
                        {selectedSlotIds.length} Selected Slot{selectedSlotIds.length > 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-3 border-t border-slate-100">
                  <Button variant="outline" size="sm" onClick={() => setStep(2)} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep(4)}
                    disabled={selectedSlotIds.length === 0}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    Next: Payment
                  </Button>
                </div>
              </div>
            )}

            {/* Step 4: Payment & Review */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <span className="block font-bold text-slate-700">Select Payment Terms</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { id: "PAID_CASH", label: "💵 Paid Cash (Desk)", desc: "Collect cash now" },
                      { id: "PAID_UPI", label: "📱 Paid UPI (Spot)", desc: "Direct QR scan paid" },
                      { id: "PAY_ON_ARRIVAL", label: "⏳ Pay on Arrival", desc: "Collect at check-in" },
                      { id: "PARTIAL", label: "💳 Partial / Advance", desc: "Deposit paid" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={paymentOption === p.id}
                        onClick={() => setPaymentOption(p.id as any)}
                        className={`min-h-[44px] p-3 rounded-xl text-left border transition cursor-pointer ${
                          paymentOption === p.id
                            ? "bg-emerald-50 text-[#047857] border-[#047857] ring-2 ring-emerald-500/20"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="font-bold text-xs">{p.label}</div>
                        <div className="text-[10px] text-slate-600 mt-0.5">{p.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                  <div className="font-bold text-slate-900 text-xs">Summary Review:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div>Player: <strong>{selectedCustomer?.full_name || newCustomerName}</strong></div>
                    <div>Pitch: <strong>{selectedTurf?.name}</strong></div>
                    <div>Date: <strong>{date}</strong></div>
                    <div>Duration: <strong>{totalDurationMins} mins ({totalDurationMins / 60} hrs • {selectedSlotIds.length} slots)</strong></div>
                  </div>
                  <div className="pt-2 flex justify-between items-center border-t border-slate-200">
                    <span className="font-bold text-slate-700">Total Booking Price:</span>
                    <span className="text-base font-black text-[#047857] font-mono">
                      ₹{Number(priceData?.final_amount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  {paymentOption === "PARTIAL" && (
                    <div className="pt-2 border-t border-slate-200 grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800">
                        <span className="text-[10px] uppercase font-bold block text-emerald-600">Deposit Due Now (30%)</span>
                        <strong className="font-mono text-sm">₹{Math.round(Number(priceData?.final_amount || 0) * 0.3).toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-amber-800">
                        <span className="text-[10px] uppercase font-bold block text-amber-600">Balance at Gate (70%)</span>
                        <strong className="font-mono text-sm">₹{(Number(priceData?.final_amount || 0) - Math.round(Number(priceData?.final_amount || 0) * 0.3)).toLocaleString("en-IN")}</strong>
                      </div>
                    </div>
                  )}

                  {paymentOption === "PAY_ON_ARRIVAL" && (
                    <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 flex justify-between items-center">
                      <span><strong>Pay at Check-In:</strong> ₹0.00 collected now</span>
                      <span className="font-bold font-mono">₹{Number(priceData?.final_amount || 0).toLocaleString("en-IN")} Due at Gate</span>
                    </div>
                  )}

                  {(paymentOption === "PAID_CASH" || paymentOption === "PAID_UPI") && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex justify-between items-center">
                      <span><strong>100% Fully Settled:</strong> Immediate Spot Collection</span>
                      <span className="font-bold font-mono text-emerald-700">₹{Number(priceData?.final_amount || 0).toLocaleString("en-IN")} (Zero Balance)</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-3 border-t border-slate-100">
                  <Button variant="outline" size="sm" onClick={() => setStep(3)} leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCreateBooking}
                    isLoading={submitting}
                    leftIcon={<CheckCircle className="w-4 h-4" />}
                  >
                    Confirm & Create Booking
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
