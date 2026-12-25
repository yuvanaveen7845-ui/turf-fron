import React, { useState, useEffect, useId, useRef } from "react";
import {
  X,
  Sparkles,
  Layers,
  Image as ImageIcon,
  Sliders,
  Clock,
  ShieldCheck,
  MapPin,
  Users,
  Sun,
  Plus,
  Trash2,
  CheckCircle2,
  Check,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import api from "../../services/api";
import { Turf, Facility } from "../../types";
import { TurfImageManager } from "./TurfImageManager";

interface TurfCustomEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  turf: Turf | null;
  onSaved: () => void;
  onDelete?: (turf: Turf) => void;
  facilities: Facility[];
  onRefreshFacilities?: () => void;
}

export const TurfCustomEditorModal: React.FC<TurfCustomEditorModalProps> = ({
  isOpen,
  onClose,
  turf,
  onSaved,
  onDelete,
  facilities,
  onRefreshFacilities,
}) => {
  const [activeTab, setActiveTab] = useState<
    "general" | "media" | "specs" | "timings" | "amenities" | "location"
  >("general");

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    sport_type: "FOOTBALL",
    description: "",
    location: "Friends Turf, Tiruppur",
    address: "Near Sirupooluvapatti, Kamatchepuram, Tiruppur, Tamil Nadu 641603 (RTO Office Backside)",
    base_price: "1400",
    capacity: 14,
    surface_spec: "50mm Monofilament Synthetic Turf",
    lighting_spec: "400 Lux Anti-Glare Stadium LED Floodlights",
    dugout_spec: "14-Player Shaded Dugout with Tactical Boards",
    dimensions: "110ft x 70ft (7v7 Standard)",
    is_fifa_certified: true,
    operating_hours_start: "05:00:00",
    operating_hours_end: "23:59:00",
    slot_duration_minutes: 60,
    fast_fill_threshold: 4,
    is_active: true,
    images: [] as string[],
    facility_ids: [] as string[],
  });

  const [newFacilityName, setNewFacilityName] = useState("");
  const [isAddingFacility, setIsAddingFacility] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const titleId = useId();
  const baseId = useId();
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const FOCUSABLE =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled])';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && modalRef.current) {
        const els = modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (els.length === 0) {
          e.preventDefault();
          modalRef.current.focus();
          return;
        }
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === modalRef.current) {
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
    const timer = setTimeout(() => {
      if (modalRef.current && !modalRef.current.contains(document.activeElement)) {
        const first = modalRef.current.querySelector<HTMLElement>(FOCUSABLE);
        if (first) first.focus();
        else modalRef.current.focus();
      }
    }, 50);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousActiveRef.current?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (turf) {
      setFormData({
        name: turf.name,
        slug: turf.slug,
        sport_type: turf.sport_type,
        description: turf.description || "",
        location: turf.location || "Friends Turf, Tiruppur",
        address: turf.address || "Near Sirupooluvapatti, Kamatchepuram, Tiruppur, Tamil Nadu 641603 (RTO Office Backside)",
        base_price: String(turf.base_price),
        capacity: turf.capacity || 14,
        surface_spec: turf.surface_spec || "50mm Monofilament Synthetic Turf",
        lighting_spec: turf.lighting_spec || "400 Lux Anti-Glare Stadium LED Floodlights",
        dugout_spec: turf.dugout_spec || "14-Player Shaded Dugout",
        dimensions: turf.dimensions || "110ft x 70ft",
        is_fifa_certified: turf.is_fifa_certified ?? true,
        operating_hours_start: turf.operating_hours_start || "05:00:00",
        operating_hours_end: turf.operating_hours_end || "23:59:00",
        slot_duration_minutes: turf.slot_duration_minutes || 60,
        fast_fill_threshold: turf.fast_fill_threshold || 4,
        is_active: turf.is_active ?? true,
        images:
          turf.images && turf.images.length > 0
            ? turf.images
            : [
                "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=1200&q=80",
              ],
        facility_ids: turf.facilities_data?.map((f) => f.id) || [],
      });
    } else {
      // Default new turf setup
      setFormData({
        name: "",
        slug: "",
        sport_type: "FOOTBALL",
        description: "",
        location: "Friends Turf, Tiruppur",
        address: "Near Sirupooluvapatti, Kamatchepuram, Tiruppur, Tamil Nadu 641603 (RTO Office Backside)",
        base_price: "1400",
        capacity: 14,
        surface_spec: "50mm Monofilament Synthetic Turf",
        lighting_spec: "400 Lux Anti-Glare Stadium LED Floodlights",
        dugout_spec: "14-Player Shaded Dugout",
        dimensions: "110ft x 70ft",
        is_fifa_certified: true,
        operating_hours_start: "05:00:00",
        operating_hours_end: "23:59:00",
        slot_duration_minutes: 60,
        fast_fill_threshold: 4,
        is_active: true,
        images: [
          "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=1200&q=80",
        ],
        facility_ids: facilities.slice(0, 4).map((f) => f.id),
      });
    }
    setErrorMsg("");
    setSuccessMsg("");
    setActiveTab("general");
  }, [turf, isOpen]);

  if (!isOpen) return null;

  const handleCreateFacility = async () => {
    if (!newFacilityName.trim()) return;
    setIsAddingFacility(true);
    try {
      const res = await api.post("/turfs/facilities/", {
        name: newFacilityName.trim(),
        icon: "shield-check",
      });
      if (res.data) {
        setFormData((prev) => ({
          ...prev,
          facility_ids: [...prev.facility_ids, res.data.id],
        }));
        setNewFacilityName("");
        if (onRefreshFacilities) onRefreshFacilities();
      }
    } catch (err: any) {
      console.error("Failed to create facility:", err);
    } finally {
      setIsAddingFacility(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const generatedSlug =
        formData.slug.trim() ||
        formData.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

      const payload = {
        ...formData,
        slug: generatedSlug,
        base_price: parseFloat(formData.base_price) || 0,
        capacity: parseInt(String(formData.capacity)) || 14,
        fast_fill_threshold: parseInt(String(formData.fast_fill_threshold)) || 4,
        slot_duration_minutes: parseInt(String(formData.slot_duration_minutes)) || 60,
      };

      if (turf) {
        await api.put(`/turfs/${turf.id}/`, payload);
      } else {
        await api.post("/turfs/", payload);
      }

      setSuccessMsg("Turf pitch specifications saved successfully!");
      setTimeout(() => {
        onSaved();
        onClose();
      }, 600);
    } catch (err: any) {
      setErrorMsg(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          JSON.stringify(err.response?.data) ||
          "Failed to save turf ground details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] sm:max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200 outline-none"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-r from-slate-900 via-slate-900 to-[#047857] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0" aria-hidden="true">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 block">
                {turf ? "TURF VENUE CUSTOMIZER" : "NEW ARENA CREATOR"}
              </span>
              <h2 id={titleId} className="text-lg sm:text-xl font-black text-white tracking-tight truncate">
                {turf ? turf.name : "Register New Turf Arena"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close turf editor"
            className="min-w-[44px] min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Navigation Strip */}
        <div
          role="tablist"
          aria-label="Turf editor sections"
          className="flex border-b border-slate-200 bg-slate-50 px-3 sm:px-6 overflow-x-auto no-scrollbar shrink-0"
        >
          {[
            { id: "general", label: "General & Branding", icon: Layers },
            { id: "media", label: `Photos & Media (${formData.images.length})`, icon: ImageIcon },
            { id: "specs", label: "Technical Specs", icon: ShieldCheck },
            { id: "timings", label: "Timings & Slots", icon: Clock },
            { id: "amenities", label: "Amenities & Perks", icon: Sun },
            { id: "location", label: "Venue Location", icon: MapPin },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id as any)}
                className={`min-h-[44px] flex items-center space-x-2 py-3 px-3 sm:px-4 text-xs font-bold border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? "border-[#047857] text-[#047857] bg-white shadow-xs"
                    : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? "text-[#047857]" : "text-slate-500"}`} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6 overflow-y-auto overscroll-contain flex-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#047857] text-xs font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#047857]" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: General & Branding */}
          {activeTab === "general" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-name`} className="block text-xs font-bold text-slate-800">
                    Pitch / Arena Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id={`${baseId}-name`}
                    type="text"
                    required
                    placeholder="e.g. Pitch 1 — Champions Arena"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`${baseId}-slug`} className="block text-xs font-bold text-slate-800">
                    Slug / URL Identifier
                  </label>
                  <input
                    id={`${baseId}-slug`}
                    type="text"
                    placeholder="e.g. champions-arena (auto-generated if blank)"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-sport`} className="block text-xs font-bold text-slate-800">Sport Discipline</label>
                  <select
                    id={`${baseId}-sport`}
                    value={formData.sport_type}
                    onChange={(e) => setFormData({ ...formData, sport_type: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857] cursor-pointer"
                  >
                    <option value="FOOTBALL">Football (7v7 / 9v9 / 5v5)</option>
                    <option value="CRICKET">Box Cricket</option>
                    <option value="MULTI_SPORT">Multi-Sport Arena</option>
                    <option value="BADMINTON">Badminton Court</option>
                    <option value="TENNIS">Tennis Court</option>
                    <option value="PICKLEBALL">Pickleball</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor={`${baseId}-price`} className="block text-xs font-bold text-slate-800">
                    Standard Hourly Rate (₹) <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500" aria-hidden="true">₹</span>
                    <input
                      id={`${baseId}-price`}
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                      className="w-full min-h-[44px] md:min-h-0 pl-8 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-bold text-slate-800">Operational Status</span>
                  <div className="flex items-center space-x-2 pt-1">
                    <label htmlFor={`${baseId}-active`} className="relative inline-flex items-center min-h-[44px] md:min-h-0 gap-2.5 cursor-pointer">
                      <input
                        id={`${baseId}-active`}
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[#047857] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[11px] md:after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#047857]" />
                      <span className="text-xs font-bold text-slate-700">
                        {formData.is_active ? "● Open for Booking" : "○ Temporarily Closed"}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor={`${baseId}-desc`} className="block text-xs font-bold text-slate-800">Pitch Description &amp; Highlights</label>
                <textarea
                  id={`${baseId}-desc`}
                  rows={3}
                  placeholder="Describe turf shockpad grading, grass fiber quality, recommended play styles, tournament lighting..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                />
              </div>
            </div>
          )}

          {/* TAB 2: Custom Photos & Media */}
          {activeTab === "media" && (
            <div>
              <TurfImageManager
                images={formData.images}
                onChange={(newImgs) => setFormData({ ...formData, images: newImgs })}
              />
            </div>
          )}

          {/* TAB 3: Technical Specifications */}
          {activeTab === "specs" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F0FDF4] border border-emerald-200 space-y-1">
                <div className="flex items-center space-x-2 text-[#047857] font-extrabold text-xs">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Quality Assurance Badges</span>
                </div>
                <p className="text-[11px] text-slate-700">
                  Provide detailed pitch surface specifications to inspire customer confidence and justify premium match pricing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-surface`} className="block text-xs font-bold text-slate-800">Turf Surface Specification</label>
                  <input
                    id={`${baseId}-surface`}
                    type="text"
                    placeholder="e.g. 50mm Monofilament Synthetic Turf"
                    value={formData.surface_spec}
                    onChange={(e) => setFormData({ ...formData, surface_spec: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`${baseId}-lighting`} className="block text-xs font-bold text-slate-800">Lighting &amp; Floodlight Array</label>
                  <input
                    id={`${baseId}-lighting`}
                    type="text"
                    placeholder="e.g. 400 Lux Anti-Glare Stadium LED Floodlights"
                    value={formData.lighting_spec}
                    onChange={(e) => setFormData({ ...formData, lighting_spec: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-dims`} className="block text-xs font-bold text-slate-800">Pitch Playing Dimensions</label>
                  <input
                    id={`${baseId}-dims`}
                    type="text"
                    placeholder="e.g. 110ft x 70ft (7v7 Standard Pitch)"
                    value={formData.dimensions}
                    onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`${baseId}-dugout`} className="block text-xs font-bold text-slate-800">Dugout &amp; Tactical Amenities</label>
                  <input
                    id={`${baseId}-dugout`}
                    type="text"
                    placeholder="e.g. 14-Player Shaded Dugout with Tactical Boards"
                    value={formData.dugout_spec}
                    onChange={(e) => setFormData({ ...formData, dugout_spec: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-capacity`} className="block text-xs font-bold text-slate-800">Max Athlete Capacity</label>
                  <input
                    id={`${baseId}-capacity`}
                    type="number"
                    min="2"
                    max="50"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 14 })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-bold text-slate-800">Quality / Pro Certified Badge</span>
                  <label htmlFor={`${baseId}-fifa`} className="flex items-center space-x-2 min-h-[44px] md:min-h-0 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100">
                    <input
                      id={`${baseId}-fifa`}
                      type="checkbox"
                      checked={formData.is_fifa_certified}
                      onChange={(e) => setFormData({ ...formData, is_fifa_certified: e.target.checked })}
                      className="rounded text-[#047857] focus:ring-[#047857]"
                    />
                    <span className="text-xs font-bold text-slate-800">Display "Pro Quality Certified" Badge</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Timings & Slots */}
          {activeTab === "timings" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor={`${baseId}-open`} className="block text-xs font-bold text-slate-800">Daily Opening Time</label>
                  <input
                    id={`${baseId}-open`}
                    type="time"
                    value={formData.operating_hours_start}
                    onChange={(e) => setFormData({ ...formData, operating_hours_start: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`${baseId}-close`} className="block text-xs font-bold text-slate-800">Daily Closing Time</label>
                  <input
                    id={`${baseId}-close`}
                    type="time"
                    value={formData.operating_hours_end}
                    onChange={(e) => setFormData({ ...formData, operating_hours_end: e.target.value })}
                    className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-1 sm:col-span-3">
                  <span className="block text-xs font-bold text-slate-800">
                    Slot Interval Granularity &amp; Duration Rules
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      aria-pressed={formData.slot_duration_minutes === 30}
                      onClick={() => setFormData({ ...formData, slot_duration_minutes: 30 })}
                      className={`min-h-[44px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        formData.slot_duration_minutes === 30
                          ? "bg-emerald-50/80 border-[#047857] ring-2 ring-emerald-500/20 shadow-xs"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs font-extrabold text-slate-900 flex flex-wrap items-center gap-1.5">
                          <span>⚡ 30-Minute Flexible Mode</span>
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-[#047857] text-white uppercase">
                            Recommended
                          </span>
                        </span>
                        <div
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            formData.slot_duration_minutes === 30
                              ? "border-[#047857] bg-[#047857]"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {formData.slot_duration_minutes === 30 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-2 font-medium">
                        Generates 30-minute base slots. Allows players to book <strong>1h</strong>, <strong>1.5h (90m)</strong>, <strong>2h</strong>, <strong>2.5h</strong>, or <strong>3h</strong> matches with a 60-minute minimum rule.
                      </p>
                    </button>

                    <button
                      type="button"
                      aria-pressed={formData.slot_duration_minutes === 60}
                      onClick={() => setFormData({ ...formData, slot_duration_minutes: 60 })}
                      className={`min-h-[44px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        formData.slot_duration_minutes === 60
                          ? "bg-emerald-50/80 border-[#047857] ring-2 ring-emerald-500/20 shadow-xs"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs font-extrabold text-slate-900">
                          ⏱️ 60-Minute Standard Mode
                        </span>
                        <div
                          aria-hidden="true"
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            formData.slot_duration_minutes === 60
                              ? "border-[#047857] bg-[#047857]"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {formData.slot_duration_minutes === 60 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-2 font-medium">
                        Generates strict 1-hour slots. Bookings are strictly in full-hour increments (<strong>1h</strong>, <strong>2h</strong>, <strong>3h</strong>, <strong>4h</strong>).
                      </p>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <label htmlFor={`${baseId}-fastfill`} className="block text-xs font-bold text-slate-800">
                  Fast-Fill Threshold (Slots Remaining)
                </label>
                <input
                  id={`${baseId}-fastfill`}
                  type="number"
                  min="1"
                  max="20"
                  value={formData.fast_fill_threshold}
                  onChange={(e) => setFormData({ ...formData, fast_fill_threshold: parseInt(e.target.value) || 4 })}
                  className="w-full max-w-xs min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                />
                <span className="text-[11px] text-slate-600 block">
                  When remaining slots for a day reach this number or lower, the "Fast Fill" badge is automatically displayed to create urgency.
                </span>
              </div>
            </div>
          )}

          {/* TAB 5: Amenities & Facility Checklist */}
          {activeTab === "amenities" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-bold text-slate-800">
                    Included Match Amenities ({formData.facility_ids.length} selected)
                  </span>
                  <span className="text-[11px] text-slate-600">
                    Select perks available for squads playing on this pitch.
                  </span>
                </div>

                {/* Quick Add Custom Facility */}
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    aria-label="New amenity name"
                    placeholder="New amenity name..."
                    value={newFacilityName}
                    onChange={(e) => setNewFacilityName(e.target.value)}
                    className="min-h-[44px] md:min-h-0 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:ring-1 focus:ring-[#047857]"
                  />
                  <button
                    type="button"
                    onClick={handleCreateFacility}
                    disabled={isAddingFacility || !newFacilityName.trim()}
                    className="min-h-[44px] md:min-h-0 px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] disabled:opacity-50 cursor-pointer flex items-center space-x-1 shrink-0"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {facilities.map((f) => {
                  const isChecked = formData.facility_ids.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={isChecked}
                      onClick={() => {
                        if (isChecked) {
                          setFormData({
                            ...formData,
                            facility_ids: formData.facility_ids.filter((id) => id !== f.id),
                          });
                        } else {
                          setFormData({
                            ...formData,
                            facility_ids: [...formData.facility_ids, f.id],
                          });
                        }
                      }}
                      className={`min-h-[44px] p-3 rounded-xl border flex items-center space-x-2.5 text-left cursor-pointer transition-all ${
                        isChecked
                          ? "bg-[#ECFDF5] border-[#047857] text-[#047857]"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-xs transition-all shrink-0 ${
                          isChecked
                            ? "bg-[#047857] text-white"
                            : "border border-slate-300 bg-white"
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <span className="text-xs font-bold select-none">{f.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: Venue Location */}
          {activeTab === "location" && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label htmlFor={`${baseId}-loc`} className="block text-xs font-bold text-slate-800">Campus Location Name</label>
                <input
                  id={`${baseId}-loc`}
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full min-h-[44px] md:min-h-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor={`${baseId}-addr`} className="block text-xs font-bold text-slate-800">Detailed Facility Address</label>
                <textarea
                  id={`${baseId}-addr`}
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-[#047857]"
                />
              </div>
            </div>
          )}

          {/* Modal Actions Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {turf && onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(turf)}
                  className="min-h-[44px] md:min-h-0 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 transition-all flex items-center space-x-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete Arena</span>
                </button>
              )}
              <span className="text-[11px] text-slate-600">
                Changes update real-time booking slots and customer views instantly upon saving.
              </span>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none min-h-[44px] md:min-h-0 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex-1 sm:flex-none min-h-[44px] md:min-h-0 px-6 py-2.5 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                    <span>Saving Arena...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{turf ? "Save Changes" : "Create Pitch"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
