import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

const DEFAULT_OPEN_MINS = 6 * 60; // 06:00 AM
const DEFAULT_CLOSE_MINS = 24 * 60; // 12:00 AM (midnight)
const PRIME_START_MINS = 18 * 60; // 06:00 PM

function parseTimeToMinutes(timeStr: string | undefined | null, fallbackMins: number): number {
  if (!timeStr || typeof timeStr !== "string") return fallbackMins;
  const parts = timeStr.trim().split(":");
  if (parts.length < 2) return fallbackMins;
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return fallbackMins;
  }
  return hour * 60 + minute;
}

function formatMinutes12h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const ampm = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${ampm}`;
}

function formatDuration(diffMins: number): string {
  const safeMins = Math.max(1, Math.round(diffMins));
  const hours = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

export function getKickoffCountdownLabel(
  now: Date,
  openTime?: string,
  closeTime?: string
): string {
  const openMins = parseTimeToMinutes(openTime, DEFAULT_OPEN_MINS);
  const rawCloseMins = parseTimeToMinutes(closeTime, DEFAULT_CLOSE_MINS);
  // Treat 00:00, 23:50+, or close <= open as end-of-day midnight (1440)
  const closeMins =
    rawCloseMins === 0 || rawCloseMins >= 23 * 60 + 50 || rawCloseMins <= openMins
      ? DEFAULT_CLOSE_MINS
      : rawCloseMins;

  const nowMins = now.getHours() * 60 + now.getMinutes();

  // Overnight / before opening
  if (nowMins < openMins) {
    return `Next morning kickoff in ${formatDuration(openMins - nowMins)} • ${formatMinutes12h(openMins)}`;
  }

  // After closing (when close < midnight)
  if (nowMins >= closeMins) {
    const minsUntilOpen = 1440 - nowMins + openMins;
    return `Next morning kickoff in ${formatDuration(minsUntilOpen)} • ${formatMinutes12h(openMins)}`;
  }

  // Venue closes before evening floodlight window
  if (closeMins <= PRIME_START_MINS) {
    return `Arena open now • Till ${formatMinutes12h(closeMins)}`;
  }

  // Daytime: countdown to prime evening floodlights
  if (nowMins < PRIME_START_MINS) {
    return `Prime floodlights in ${formatDuration(PRIME_START_MINS - nowMins)} • ${formatMinutes12h(PRIME_START_MINS)}`;
  }

  // Evening prime floodlight window active
  return `Floodlight prime LIVE • Open till ${formatMinutes12h(closeMins)}`;
}

interface HeroKickoffChipProps {
  openTime?: string;
  closeTime?: string;
  className?: string;
}

/**
 * Zero-API live kickoff countdown chip (#2), computed purely from the device clock
 * and refreshed once every 60 seconds.
 */
export const HeroKickoffChip: React.FC<HeroKickoffChipProps> = ({
  openTime,
  closeTime,
  className = "",
}) => {
  const [label, setLabel] = useState<string>(() =>
    getKickoffCountdownLabel(new Date(), openTime, closeTime)
  );

  useEffect(() => {
    const update = () => {
      setLabel(getKickoffCountdownLabel(new Date(), openTime, closeTime));
    };
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, [openTime, closeTime]);

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/75 border border-white/15 text-slate-100 text-[10px] sm:text-xs font-semibold backdrop-blur-md shadow-sm max-w-full min-w-0 ${className}`}
    >
      <Clock className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </div>
  );
};

export default HeroKickoffChip;
