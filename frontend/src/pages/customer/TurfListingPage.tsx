import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Search, Filter, ShieldCheck, MapPin, Sparkles, LayoutGrid, ListFilter, Calendar } from "lucide-react";
import api from "../../services/api";
import { Turf } from "../../types";
import { PitchCard } from "../../components/common/PitchCard";
import { SearchFilterBar } from "../../components/common/SearchFilterBar";
import { DailyScheduleMatrix } from "../../components/common/DailyScheduleMatrix";
import { useBusinessSettings } from "../../hooks/useBusinessSettings";

export const TurfListingPage: React.FC = () => {
  const { company, booking } = useBusinessSettings();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState(true);

  const initialSport = searchParams.get("sport") || "ALL";
  const initialDate = searchParams.get("date") || new Date().toISOString().split("T")[0];
  const initialSession = searchParams.get("session") || "ALL";

  const [selectedSport, setSelectedSport] = useState<string>(initialSport);
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [selectedSession, setSelectedSession] = useState<string>(initialSession);
  const [selectedTurfId, setSelectedTurfId] = useState<string | number>("");
  const [viewMode, setViewMode] = useState<"cards" | "matrix">("cards");
  const [sortBy, setSortBy] = useState<"rating" | "price_asc" | "price_desc">("rating");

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
        if (list.length > 0 && !selectedTurfId) {
          setSelectedTurfId(list[0].id);
        }
      })
      .catch((err) => {
        console.error("Failed to load turfs:", err);
        setTurfs([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearchSubmit = () => {
    const targetId = selectedTurfId || turfs[0]?.id;
    if (targetId) {
      navigate(`/?turf=${targetId}&date=${selectedDate}&session=${selectedSession}`);
    } else {
      setSearchParams({
        sport: selectedSport,
        date: selectedDate,
        session: selectedSession,
      });
    }
  };

  const filteredTurfs = turfs
    .filter((t) => {
      return selectedSport === "ALL" || t.sport_type === selectedSport;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc")
        return Number(a.base_price) - Number(b.base_price);
      if (sortBy === "price_desc")
        return Number(b.base_price) - Number(a.base_price);
      return Number(b.rating) - Number(a.rating);
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* 1. Header */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
          {company.name} • TIRUPPUR
        </span>
        <h1 className="text-[26px] sm:text-[32px] font-extrabold text-slate-900 tracking-tight">
          Our Pitches &amp; Arenas
        </h1>
        <p className="text-sm text-slate-600">
          Tournament-grade football pitches, box cricket arenas, and multi-sport grounds in {company.address.split(",")[0] || "Tiruppur"}. Direct booking with guaranteed {booking.slotHoldMinutes}-minute slot lock.
        </p>
      </div>

      {/* 2. Pitch & Slot Finder */}
      <SearchFilterBar
        turfs={turfs}
        selectedTurfId={selectedTurfId}
        onSelectTurfId={setSelectedTurfId}
        selectedSport={selectedSport}
        onSelectSport={setSelectedSport}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        selectedSession={selectedSession}
        onSessionChange={setSelectedSession}
        onSearchSubmit={handleSearchSubmit}
      />

      {/* 3. Results Header, View Mode Switcher & Sort Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-bold text-slate-900">
            {filteredTurfs.length} {filteredTurfs.length === 1 ? "Pitch" : "Pitches"} at Complex
          </span>
          {selectedSport !== "ALL" && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-xs font-bold border border-emerald-200">
              {selectedSport}
            </span>
          )}
        </div>

        {/* View Switcher & Sort */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              aria-pressed={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
              className={`min-h-[44px] md:min-h-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === "cards"
                  ? "bg-white text-[#047857] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pitch Cards</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "matrix"}
              onClick={() => setViewMode("matrix")}
              className={`min-h-[44px] md:min-h-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === "matrix"
                  ? "bg-white text-[#047857] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Timeline</span>
            </button>
          </div>

          {/* Sort Select */}
          {viewMode === "cards" && (
            <div className="flex items-center space-x-2">
              <label htmlFor="turf-sort-select" className="hidden sm:inline text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">
                Sort:
              </label>
              <select
                id="turf-sort-select"
                aria-label="Sort pitches"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "rating" | "price_asc" | "price_desc")}
                className="min-h-[44px] md:min-h-0 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:border-[#047857] focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
              >
                <option value="rating">Top Rated (★)</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* 4. Display Content: Either Cards or Daily Schedule Matrix */}
      {viewMode === "matrix" ? (
        <DailyScheduleMatrix initialDate={selectedDate} selectedSport={selectedSport} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col animate-pulse shadow-sm h-[440px]"
            >
              <div className="h-52 sm:h-56 bg-slate-200/70 w-full shrink-0" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="w-3/4 h-5 rounded bg-slate-200/80" />
                  <div className="w-1/2 h-3.5 rounded bg-slate-200/60" />
                </div>
                <div className="space-y-2 py-1">
                  <div className="w-full h-8 rounded-xl bg-slate-100" />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="w-20 h-5 rounded bg-slate-200/70" />
                  <div className="w-24 h-9 rounded-xl bg-slate-200/80" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredTurfs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredTurfs.map((turf) => (
            <PitchCard key={turf.id} turf={turf} />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-600">
            <Search className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">No pitches match your selected sport</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Choose "All Pitches & Arenas" to view all grounds at {company.name}.
          </p>
          <button
            type="button"
            onClick={() => setSelectedSport("ALL")}
            className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-[#047857] text-white font-bold text-xs shadow-sm hover:bg-[#065F46] cursor-pointer"
          >
            Show All Pitches
          </button>
        </div>
      )}
    </div>
  );
};
