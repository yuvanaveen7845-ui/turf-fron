import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar as CalendarIcon,
  Clock,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Flame,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Lock,
  Phone,
  X,
  Info,
  RefreshCw,
} from "lucide-react";
import {
  fetchEdgeJson,
  readCachedSchedule,
  writeCachedSchedule,
} from "../../services/edgeApi";
import { useSlotRealtime } from "../../hooks/useRealtime";
import { useBusinessSettings } from "../../hooks/useBusinessSettings";
import { saveBookingIntent } from "../../utils/bookingIntent";
import { triggerHaptic } from "../../utils/haptics";

interface ScheduleSlot {
  id: string;
  start_time: string;
  end_time: string;
  status: "AVAILABLE" | "BOOKED" | "LOCKED" | "MAINTENANCE";
  price: number;
  is_available: boolean;
  is_past?: boolean;
  is_ongoing?: boolean;
  slot_state?: "AVAILABLE" | "BOOKED" | "LOCKED" | "MAINTENANCE" | "ONGOING" | "PAST" | "COMPLETED";
}

interface ScheduleTurf {
  id: string;
  name: string;
  slug: string;
  sport_type: string;
  base_price: number;
  capacity: number;
  dimensions: string;
  surface_spec: string;
  lighting_spec: string;
  available_slots_count: number;
  is_fast_fill: boolean;
  slots: ScheduleSlot[];
}

interface DailyScheduleMatrixProps {
  initialDate?: string;
  selectedSport?: string;
  compact?: boolean;
}

export const DailyScheduleMatrix: React.FC<DailyScheduleMatrixProps> = ({
  initialDate,
  selectedSport = "ALL",
  compact = false,
}) => {
  const navigate = useNavigate();
  const { company } = useBusinessSettings();
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate || (() => new Date().toISOString().split("T")[0])
  );
  const [scheduleTurfs, setScheduleTurfs] = useState<ScheduleTurf[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncingLive, setIsSyncingLive] = useState(false);
  const [selectedTimeFilter, setSelectedTimeFilter] = useState<string>("ALL");
  const requestSeqRef = React.useRef(0);
  const [blockedSlotNotice, setBlockedSlotNotice] = useState<{
    slot: ScheduleSlot;
    turfName: string;
    date: string;
  } | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const fetchSchedule = (options?: { force?: boolean }) => {
    const requestSeq = ++requestSeqRef.current;
    const sportParam = selectedSport && selectedSport !== "ALL" ? `&sport_type=${selectedSport}` : "";
    const cached = !options?.force && (!selectedSport || selectedSport === "ALL")
      ? readCachedSchedule(selectedDate)
      : null;

    if (cached && cached.turfs.length > 0) {
      setScheduleTurfs(cached.turfs as unknown as ScheduleTurf[]);
      setLoading(false);
    } else if (!options?.force) {
      setLoading(true);
    }

    setIsSyncingLive(true);

    fetchEdgeJson<{ turfs?: ScheduleTurf[] }>(`/turfs/schedule/?date=${selectedDate}${sportParam}`, {
      bypassCache: Boolean(options?.force),
    })
      .then(({ data }) => {
        if (requestSeq !== requestSeqRef.current) return;
        const list = Array.isArray(data.turfs) ? data.turfs : [];
        setScheduleTurfs(list);
        if (!selectedSport || selectedSport === "ALL") {
          const countMap: Record<string, number> = {};
          list.forEach((item) => {
            countMap[String(item.id)] = item.available_slots_count ?? 0;
          });
          writeCachedSchedule(selectedDate, list as any[], countMap);
        }
      })
      .catch((err) => {
        if (requestSeq !== requestSeqRef.current) return;
        console.error("Failed to load schedule matrix:", err);
      })
      .finally(() => {
        if (requestSeq === requestSeqRef.current) {
          setLoading(false);
          setIsSyncingLive(false);
        }
      });
  };

  useEffect(() => {
    fetchSchedule();
  }, [selectedDate, selectedSport]);

  // Live Realtime Synchronization for Daily Matrix
  useSlotRealtime(undefined, selectedDate, () => {
    fetchSchedule({ force: true });
  });

  const filterSlotsByTime = (slots?: ScheduleSlot[]) => {
    const safeSlots = Array.isArray(slots) ? slots : [];
    if (selectedTimeFilter === "MORNING") {
      return safeSlots.filter((s) => s.start_time >= "06:00" && s.start_time < "12:00");
    }
    if (selectedTimeFilter === "AFTERNOON") {
      return safeSlots.filter((s) => s.start_time >= "12:00" && s.start_time < "17:00");
    }
    if (selectedTimeFilter === "NIGHT") {
      return safeSlots.filter((s) => s.start_time >= "17:00");
    }
    return safeSlots;
  };

  const formatTimeSlot = (timeStr: string) => {
    const parts = timeStr.split(":");
    const hour = parseInt(parts[0], 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return `${hour12}:${parts[1]} ${ampm}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-pitch-card overflow-hidden">
      {/* 1. Header with Title & Date Switcher */}
      <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#F8FAFC]/50">
        <div>
          <div className="inline-flex items-center flex-wrap gap-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-[#059669]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Live Ground Schedule</span>
            </div>
            {isSyncingLive && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80"
              >
                <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                <span>Syncing live availability...</span>
              </span>
            )}
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Today & Upcoming Pitch Availability
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time slots across all arenas at {company.name}.
          </p>
        </div>

        {/* Date & Time of Day Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Date buttons */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedDate === todayStr
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(tomorrowStr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedDate === tomorrowStr
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Tomorrow
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={todayStr}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white shadow-sm focus:border-[#059669] outline-none cursor-pointer"
          />

          {/* Time Filter */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedTimeFilter("ALL")}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedTimeFilter === "ALL"
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSelectedTimeFilter("MORNING")}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedTimeFilter === "MORNING"
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Morning
            </button>
            <button
              type="button"
              onClick={() => setSelectedTimeFilter("AFTERNOON")}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedTimeFilter === "AFTERNOON"
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Afternoon
            </button>
            <button
              type="button"
              onClick={() => setSelectedTimeFilter("NIGHT")}
              className={`px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                selectedTimeFilter === "NIGHT"
                  ? "bg-white text-[#059669] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Night (Floodlit)
            </button>
          </div>
        </div>
      </div>

      {/* 2. Schedule Grid Content */}
      <div className="p-4 sm:p-6 space-y-6">
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 space-y-4 animate-pulse"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-20 h-5 rounded-full bg-slate-200/70" />
                    <div className="w-36 h-5 rounded-md bg-slate-200/80" />
                  </div>
                  <div className="w-28 h-5 rounded-full bg-slate-200/60" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-11 rounded-xl bg-slate-100" />
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="w-32 h-4 rounded bg-slate-200/50" />
                  <div className="w-28 h-8 rounded-xl bg-slate-200/70" />
                </div>
              </div>
            ))}
          </div>
        ) : scheduleTurfs.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            No pitches found matching your criteria.
          </div>
        ) : (
          <div className="space-y-6">
            {scheduleTurfs.map((turf) => {
              const filteredSlots = filterSlotsByTime(turf.slots);
              const availableCount = filteredSlots.filter((s) => s.is_available).length;

              return (
                <div
                  key={turf.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 transition-all hover:border-emerald-300"
                >
                  {/* Pitch Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#059669] text-xs font-extrabold uppercase tracking-wide">
                          {turf.sport_type}
                        </span>
                        <h4 className="text-base sm:text-lg font-bold text-slate-900">
                          {turf.name}
                        </h4>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
                        <span>{turf.dimensions}</span>
                        <span>•</span>
                        <span>{turf.surface_spec ? turf.surface_spec.split(" ")[0] : "50mm"} Turf</span>
                        <span>•</span>
                        <span className="text-[#059669] font-bold">
                          {availableCount} slots open
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center space-x-3 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-xs text-slate-400 font-semibold block">Base Rate</span>
                        <span className="text-base font-extrabold text-slate-900">
                          ₹{Number(turf.base_price).toLocaleString("en-IN")}/hr
                        </span>
                      </div>
                      <Link
                        to={`/?turf=${turf.id}`}
                        className="px-3.5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs flex items-center space-x-1 transition-colors shadow-sm"
                      >
                        <span>View Pitch</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Slot Pills Horizontal Scrollable / Wrap Strip */}
                  <div className="pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Available Time Slots ({availableCount} Open)
                      </span>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500">
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-[#059669]" />
                          <span>Available</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          <span>In Session</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-slate-300" />
                          <span>Booked</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <span className="w-2 h-2 rounded-full bg-slate-200" />
                          <span className="line-through text-slate-400">Past</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {filteredSlots.map((slot) => {
                        const isAvail = slot.is_available;
                        const isOngoing = slot.is_ongoing || slot.slot_state === "ONGOING";
                        const isPast = slot.is_past || slot.slot_state === "PAST" || slot.slot_state === "COMPLETED";
                        const isLocked = slot.status === "LOCKED";
                        const isBooked = slot.status === "BOOKED";

                        const isBlocked = slot.status === "MAINTENANCE";

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={!isAvail && !isBlocked}
                            onClick={() => {
                              if (isBlocked) {
                                setBlockedSlotNotice({
                                  slot,
                                  turfName: turf.name,
                                  date: selectedDate,
                                });
                                return;
                              }
                              if (!isAvail) return;
                              triggerHaptic("light");

                              // Pre-save customer booking intent so it persists whether logged in or not
                              saveBookingIntent({
                                turfId: String(turf.id),
                                turfName: turf.name,
                                date: selectedDate,
                                slotIds: [String(slot.id)],
                                totalAmount: Number(slot.price),
                                returnUrl: `/?turf=${turf.id}&date=${selectedDate}&slot=${slot.id}`,
                              });

                              navigate(
                                `/?turf=${turf.id}&date=${selectedDate}&slot=${slot.id}`
                              );
                            }}
                            title={
                              isAvail
                                ? `Click to book ${formatTimeSlot(slot.start_time)} (₹${slot.price})`
                                : isBlocked
                                  ? `Slot reserved by management (${formatTimeSlot(slot.start_time)} - ${formatTimeSlot(slot.end_time)}) • Click for details`
                                  : isOngoing
                                    ? `Match currently in session (${formatTimeSlot(slot.start_time)} - ${formatTimeSlot(slot.end_time)})`
                                    : isPast
                                      ? `Slot time has ended (${formatTimeSlot(slot.start_time)})`
                                      : slot.status
                            }
                            className={`group px-3 py-2 rounded-xl text-left transition-all text-xs font-semibold ${
                              isAvail
                                ? "bg-emerald-50 hover:bg-[#059669] hover:text-white border border-emerald-200 text-[#059669] hover:shadow-emerald-glow cursor-pointer"
                                : isBlocked
                                  ? "bg-slate-700 hover:bg-slate-800 border border-slate-800 text-white cursor-pointer shadow-2xs ring-1 ring-slate-600"
                                  : isOngoing
                                    ? "bg-amber-50/90 border border-amber-300 text-amber-900 cursor-not-allowed shadow-2xs"
                                    : isPast
                                      ? "bg-slate-100/70 border border-slate-200 text-slate-400 cursor-not-allowed opacity-60 line-through"
                                      : isLocked
                                        ? "bg-amber-50 border border-amber-200 text-amber-800 cursor-not-allowed opacity-80"
                                        : "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed line-through"
                            }`}
                          >
                            <div className="font-bold whitespace-nowrap flex items-center">
                              {isOngoing && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse mr-1 inline-block" />
                              )}
                              <span>{formatTimeSlot(slot.start_time)}</span>
                            </div>
                            <div className="text-[10px] mt-0.5 opacity-85 font-medium">
                              {isAvail
                                ? `₹${Number(slot.price).toLocaleString("en-IN")}`
                                : isOngoing
                                  ? "in session"
                                  : isPast
                                    ? "ended"
                                    : slot.status.toLowerCase()}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Footer Strip */}
      <div className="p-4 bg-[#F8FAFC] border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <span className="flex items-center space-x-1.5 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
          <span>Direct booking with guaranteed 5-minute checkout lock</span>
        </span>
        <Link
          to="/"
          className="font-bold text-[#059669] hover:underline flex items-center space-x-1"
        >
          <span>See all pitches & detailed specs</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Blocked Slot Details Modal */}
      {blockedSlotNotice && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setBlockedSlotNotice(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">Reserved Slot Details</h3>
                  <p className="text-[11px] text-slate-400">Turf Management Hold / Maintenance</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlockedSlotNotice(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Pitch / Ground:</span>
                  <span className="font-extrabold text-slate-900">{blockedSlotNotice.turfName}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Slot Time:</span>
                  <span className="font-black text-[#059669]">
                    {formatTimeSlot(blockedSlotNotice.slot.start_time)} - {formatTimeSlot(blockedSlotNotice.slot.end_time)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Date:</span>
                  <span className="font-bold text-slate-800">{blockedSlotNotice.date}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-medium">Status:</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-200 text-slate-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    MANAGEMENT RESERVED
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-600 leading-relaxed bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 flex gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900 mb-0.5">Why is this slot blocked?</p>
                  <p className="text-[11px] text-amber-800">
                    This slot is temporarily reserved by turf management for routine pitch grooming, floodlight checks, private coaching academy sessions, or scheduled maintenance.
                  </p>
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <a
                  href={`tel:${company.phone || "+919361989494"}`}
                  className="w-full py-3 px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center space-x-2 transition cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Reception to Inquire: {company.phone || "+91 93619 89494"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setBlockedSlotNotice(null)}
                  className="w-full py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
