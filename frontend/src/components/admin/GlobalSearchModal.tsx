import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  CalendarDays,
  Users,
  Layers,
  CreditCard,
  UserCog,
  QrCode,
  ArrowRight,
  Loader2,
  DollarSign,
  PlusCircle,
  Lock,
  Sliders,
  UserPlus,
  Wrench,
  Sparkles,
  Phone,
} from "lucide-react";
import api from "../../services/api";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNewBooking?: () => void;
  onOpenRecordPayment?: () => void;
  onOpenPriceChange?: () => void;
  onOpenBlockSlot?: () => void;
  onOpenAddCustomer?: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onOpenNewBooking,
  onOpenRecordPayment,
  onOpenPriceChange,
  onOpenBlockSlot,
  onOpenAddCustomer,
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();

  // Quick Command Actions list
  const quickActions = [
    {
      id: "action_booking",
      title: "New Booking / Walk-In",
      desc: "Fast match booking desk & player reservation",
      icon: PlusCircle,
      badge: "Action",
      color: "text-[#059669] bg-emerald-50 border-emerald-200",
      execute: () => {
        onClose();
        if (onOpenNewBooking) onOpenNewBooking();
      },
    },
    {
      id: "action_payment",
      title: "Record Offline Payment",
      desc: "Collect counter cash, spot UPI, or card payment",
      icon: DollarSign,
      badge: "Finance",
      color: "text-blue-600 bg-blue-50 border-blue-200",
      execute: () => {
        onClose();
        if (onOpenRecordPayment) onOpenRecordPayment();
      },
    },
    {
      id: "action_price",
      title: "Change Turf Price",
      desc: "Instantly update hourly rate for today or any date",
      icon: Sliders,
      badge: "Yield",
      color: "text-purple-600 bg-purple-50 border-purple-200",
      execute: () => {
        onClose();
        if (onOpenPriceChange) onOpenPriceChange();
      },
    },
    {
      id: "action_block",
      title: "Block Turf Slot",
      desc: "Lock slot for private events or pitch grooming",
      icon: Lock,
      badge: "Ops",
      color: "text-amber-600 bg-amber-50 border-amber-200",
      execute: () => {
        onClose();
        if (onOpenBlockSlot) onOpenBlockSlot();
      },
    },
    {
      id: "action_customer",
      title: "Add New Customer",
      desc: "Register player profile for instant booking & passes",
      icon: UserPlus,
      badge: "CRM",
      color: "text-teal-600 bg-teal-50 border-teal-200",
      execute: () => {
        onClose();
        if (onOpenAddCustomer) onOpenAddCustomer();
      },
    },
    {
      id: "action_maintenance",
      title: "Schedule Maintenance Block",
      desc: "Pitch repairs, brushing, floodlight maintenance",
      icon: Wrench,
      badge: "Facilities",
      color: "text-orange-600 bg-orange-50 border-orange-200",
      execute: () => {
        onClose();
        navigate("/admin/maintenance");
      },
    },
  ];

  const filteredActions = query.trim()
    ? quickActions.filter(
        (a) =>
          a.title.toLowerCase().includes(query.toLowerCase()) ||
          a.desc.toLowerCase().includes(query.toLowerCase()) ||
          a.badge.toLowerCase().includes(query.toLowerCase())
      )
    : quickActions;

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults(null);
      return;
    }

    previousActiveRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const FOCUSABLE =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const els = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (els.length === 0) {
          e.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === dialogRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const timer = setTimeout(() => inputRef.current?.focus(), 50);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  // Debounced search
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/reports/global-search/?q=${encodeURIComponent(query.trim())}`);
        setResults(res.data);
      } catch (err) {
        console.error("Global search error:", err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (url: string) => {
    navigate(url);
    onClose();
  };

  const hasEntityResults =
    results &&
    (results.bookings?.length > 0 ||
      results.customers?.length > 0 ||
      results.facilities?.length > 0 ||
      results.payments?.length > 0 ||
      results.staff?.length > 0 ||
      results.passes?.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-24 px-3 sm:px-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Search"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[80vh] animate-in zoom-in-95 duration-150 outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="p-3 sm:p-5 border-b border-slate-100 flex items-center space-x-2 sm:space-x-3 bg-[#F8FAFC]">
          <Search className="w-5 h-5 text-[#047857] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            aria-label="Search bookings, customers, turfs or actions"
            placeholder="Search bookings, customers, turfs or actions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 min-w-0 min-h-[44px] md:min-h-0 bg-transparent border-none text-slate-900 placeholder:text-slate-500 text-sm font-semibold focus-visible:outline-none"
          />
          {loading ? (
            <Loader2 className="w-4 h-4 text-[#047857] animate-spin shrink-0" aria-hidden="true" />
          ) : query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search query"
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold text-slate-600 bg-white border border-slate-200 rounded-lg shadow-2xs shrink-0">
              ESC
            </kbd>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-5 text-xs">
          {/* Quick Actions Group */}
          {filteredActions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center space-x-1.5 px-2 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                <span>Instant Operations &amp; Actions</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {filteredActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      onClick={action.execute}
                      className="min-h-[44px] p-3 text-left bg-slate-50 hover:bg-emerald-50/70 border border-slate-200 hover:border-emerald-300 rounded-2xl flex items-center space-x-3 transition cursor-pointer group"
                    >
                      <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${action.color}`} aria-hidden="true">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900 group-hover:text-[#047857] transition truncate">
                          {action.title}
                        </div>
                        <div className="text-[10px] text-slate-600 truncate mt-0.5">
                          {action.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* If search query entered, show matching entities */}
          {query.trim().length >= 2 && (
            <>
              {/* Bookings */}
              {results?.bookings?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 px-2 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider">
                    <CalendarDays className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>Bookings ({results.bookings.length})</span>
                  </div>
                  <div className="divide-y divide-slate-100 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                    {results.bookings.map((b: any) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleSelect(`/admin/bookings`)}
                        className="w-full min-h-[44px] p-3 hover:bg-emerald-50/60 cursor-pointer flex items-center justify-between gap-2 text-left transition group"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 group-hover:text-[#047857] transition truncate">
                            #{b.booking_number} • {b.customer_name}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {b.facility_name} • {b.date} ({b.start_time?.slice(0, 5)})
                          </div>
                        </div>
                        <div className="text-right flex items-center space-x-2 shrink-0">
                          <span className="font-mono font-bold text-slate-900">
                            ₹{b.total_amount}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            b.status === "CONFIRMED" ? "bg-emerald-100 text-[#047857]" : "bg-slate-200 text-slate-700"
                          }`}>
                            {b.status}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Customers */}
              {results?.customers?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 px-2 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider">
                    <Users className="w-3.5 h-3.5 text-purple-600" aria-hidden="true" />
                    <span>Customers ({results.customers.length})</span>
                  </div>
                  <div className="divide-y divide-slate-100 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                    {results.customers.map((c: any) => (
                      <div
                        key={c.id}
                        className="p-2.5 sm:p-3 hover:bg-emerald-50/60 flex items-center justify-between gap-2 transition"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelect(`/admin/customers`)}
                          className="flex-1 min-w-0 min-h-[44px] md:min-h-0 flex items-center justify-between gap-2 text-left cursor-pointer group"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-[#047857] transition truncate">
                              {c.name}
                            </div>
                            <div className="text-[11px] text-slate-600 truncate mt-0.5">
                              {c.email}
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#047857] transition shrink-0" aria-hidden="true" />
                        </button>
                        {c.phone && (
                          <a
                            href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`}
                            className="min-h-[44px] md:min-h-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[#047857] hover:underline font-semibold inline-flex items-center gap-1 text-[11px] shrink-0"
                            title="Click to dial customer"
                            aria-label={`Call ${c.name} at ${c.phone}`}
                          >
                            <Phone className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                            <span>{c.phone}</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Facilities / Turfs */}
              {results?.facilities?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 px-2 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider">
                    <Layers className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                    <span>Turfs &amp; Facilities ({results.facilities.length})</span>
                  </div>
                  <div className="divide-y divide-slate-100 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                    {results.facilities.map((f: any) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleSelect(`/admin/turfs`)}
                        className="w-full min-h-[44px] p-3 hover:bg-emerald-50/60 cursor-pointer flex items-center justify-between gap-2 text-left transition group"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 group-hover:text-[#047857] transition truncate">
                            {f.name}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            {f.sport} • Base: ₹{f.hourly_rate}/hr
                          </div>
                        </div>
                        <span className="px-2 py-0.5 bg-emerald-100 text-[#047857] rounded-full text-[10px] font-bold shrink-0">
                          {f.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Payments */}
              {results?.payments?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-1.5 px-2 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider">
                    <CreditCard className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                    <span>Payments ({results.payments.length})</span>
                  </div>
                  <div className="divide-y divide-slate-100 bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
                    {results.payments.map((p: any) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelect(`/admin/payments`)}
                        className="w-full min-h-[44px] p-3 hover:bg-emerald-50/60 cursor-pointer flex items-center justify-between gap-2 text-left transition group"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 group-hover:text-[#047857] transition truncate">
                            #{p.payment_id} • {p.customer_name}
                          </div>
                          <div className="text-[11px] text-slate-600 truncate">
                            Method: {p.method} • {p.provider}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-bold text-slate-900">
                            ₹{p.amount}
                          </span>
                          <div className="text-[10px] text-[#047857] font-bold uppercase">
                            {p.status}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {!hasEntityResults && query.trim().length >= 2 && filteredActions.length === 0 && (
            <div className="py-12 text-center text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">No matching records or actions found</p>
              <p className="text-xs">Try searching by player phone, booking code, or turf name</p>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600 font-medium">
          <div className="flex items-center space-x-3">
            <span>
              Tip: Press <kbd className="px-1.5 py-0.5 font-bold bg-white border border-slate-200 rounded">⌘/Ctrl+K</kbd> anywhere
            </span>
          </div>
          <span>Friends Turf Command Desk</span>
        </div>
      </div>
    </div>
  );
};
