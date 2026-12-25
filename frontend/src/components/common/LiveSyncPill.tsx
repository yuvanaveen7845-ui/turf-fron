import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

export const SYNC_TICKER_MESSAGES = [
  "Checking live slots...",
  "Warming up tonight's schedule...",
  "4.9★ Google • 350+ squads booked",
  "Zero broker fees • Direct booking",
] as const;

export const WAKING_ARENA_MESSAGE = "Freshening live pitch schedule — almost ready";
export const WAKING_THRESHOLD_MS = 4000;
export const TICKER_INTERVAL_MS = 1800;

export interface SyncPillState {
  isWaking: boolean;
  label: string;
}

export function getSyncPillState(elapsedMs: number, tickIndex: number): SyncPillState {
  if (elapsedMs >= WAKING_THRESHOLD_MS) {
    return { isWaking: true, label: WAKING_ARENA_MESSAGE };
  }
  const safeIndex = Math.abs(Math.floor(tickIndex)) % SYNC_TICKER_MESSAGES.length;
  return { isWaking: false, label: SYNC_TICKER_MESSAGES[safeIndex] };
}

interface LiveSyncPillProps {
  isSyncing: boolean;
  className?: string;
}

/**
 * Compact status pill combining:
 * - #1 Rotating micro-status ticker (0–4s)
 * - #6 Calm emerald "Waking Arena" tone if a rare cold sync exceeds 4s
 */
export const LiveSyncPill: React.FC<LiveSyncPillProps> = ({ isSyncing, className = "" }) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [tickIndex, setTickIndex] = useState(0);

  useEffect(() => {
    if (!isSyncing) {
      setElapsedMs(0);
      setTickIndex(0);
      return;
    }

    const startedAt = Date.now();
    setElapsedMs(0);
    setTickIndex(0);

    const tickerTimer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setElapsedMs(elapsed);
      setTickIndex((prev) => prev + 1);
    }, TICKER_INTERVAL_MS);

    const wakingTimer = window.setTimeout(() => {
      setElapsedMs(WAKING_THRESHOLD_MS);
    }, WAKING_THRESHOLD_MS);

    return () => {
      window.clearInterval(tickerTimer);
      window.clearTimeout(wakingTimer);
    };
  }, [isSyncing]);

  if (!isSyncing) return null;

  const { isWaking, label } = getSyncPillState(elapsedMs, tickIndex);

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold border whitespace-normal sm:whitespace-nowrap max-w-full text-left transition-colors duration-300 ${
        isWaking
          ? "bg-emerald-50 text-emerald-800 border-emerald-200/90"
          : "bg-amber-50 text-amber-800 border-amber-200/80"
      } ${className}`}
    >
      {isWaking ? (
        <span className="w-2 h-2 rounded-full bg-[#10B981] animate-beacon-pulse shrink-0" />
      ) : (
        <RefreshCw className="w-2.5 h-2.5 animate-spin shrink-0" />
      )}
      <span key={label} className="animate-in fade-in duration-200">
        {label}
      </span>
    </span>
  );
};

export default LiveSyncPill;
