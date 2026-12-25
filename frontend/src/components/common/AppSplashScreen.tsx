import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

export const APP_READY_EVENT = "ft_initial_data_ready";
export const DEFAULT_MIN_SPLASH_MS = 750;
export const DEFAULT_MAX_SPLASH_MS = 1800;
export const DEFAULT_EXIT_FADE_MS = 350;

export function shouldSkipSplash(pathname: string): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/print");
}

export function shouldExitSplash(
  elapsedMs: number,
  isReady: boolean,
  minMs: number = DEFAULT_MIN_SPLASH_MS,
  maxMs: number = DEFAULT_MAX_SPLASH_MS
): boolean {
  if (elapsedMs >= maxMs) return true;
  return elapsedMs >= minMs && isReady;
}

interface AppSplashScreenProps {
  minDurationMs?: number;
  maxDurationMs?: number;
  exitFadeMs?: number;
  readyEventName?: string;
  onFinish?: () => void;
}

function removeBootSplash(): void {
  const bootEl = document.getElementById("ft-boot-splash");
  if (bootEl && bootEl.parentNode) {
    bootEl.parentNode.removeChild(bootEl);
  }
}

export const AppSplashScreen: React.FC<AppSplashScreenProps> = ({
  minDurationMs = DEFAULT_MIN_SPLASH_MS,
  maxDurationMs = DEFAULT_MAX_SPLASH_MS,
  exitFadeMs = DEFAULT_EXIT_FADE_MS,
  readyEventName = APP_READY_EVENT,
  onFinish,
}) => {
  const initialPathname =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const skipped = shouldSkipSplash(initialPathname);

  const [mounted, setMounted] = useState(!skipped);
  const [exiting, setExiting] = useState(false);

  const isReadyRef = useRef<boolean>(initialPathname !== "/");
  const startTimeRef = useRef<number>(Date.now());
  const exitingStartedRef = useRef<boolean>(false);
  const exitFallbackTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  // Hand off seamlessly from the pre-JS HTML boot shell before React's first paint
  useLayoutEffect(() => {
    removeBootSplash();
  }, []);

  // Lock body scroll while the splash is active and restore cleanly on exit/unmount
  useEffect(() => {
    if (!mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mounted]);

  // Splash lifecycle state machine:
  // Exit once (elapsed >= minDurationMs && isReady) OR elapsed >= maxDurationMs.
  useEffect(() => {
    if (!mounted) {
      if (skipped) {
        onFinishRef.current?.();
      }
      return;
    }

    startTimeRef.current = Date.now();
    let minTimer: number | null = null;
    let maxTimer: number | null = null;
    let minElapsed = false;

    const finishUnmount = () => {
      if (exitFallbackTimerRef.current !== null) {
        window.clearTimeout(exitFallbackTimerRef.current);
        exitFallbackTimerRef.current = null;
      }
      setMounted(false);
      onFinishRef.current?.();
    };

    const beginExit = () => {
      if (exitingStartedRef.current) return;
      exitingStartedRef.current = true;
      if (minTimer !== null) window.clearTimeout(minTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
      setExiting(true);

      // Guaranteed unmount fallback in case prefers-reduced-motion disables transitionend
      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const fallbackDelay = reducedMotion ? 30 : exitFadeMs + 100;
      exitFallbackTimerRef.current = window.setTimeout(finishUnmount, fallbackDelay);
    };

    const tryExit = () => {
      const elapsed = Date.now() - startTimeRef.current;
      if (shouldExitSplash(elapsed, isReadyRef.current, minDurationMs, maxDurationMs)) {
        beginExit();
      }
    };

    const handleReadyEvent = () => {
      isReadyRef.current = true;
      if (minElapsed) {
        beginExit();
      } else {
        tryExit();
      }
    };

    window.addEventListener(readyEventName, handleReadyEvent);

    minTimer = window.setTimeout(() => {
      minElapsed = true;
      if (isReadyRef.current) {
        beginExit();
      }
    }, minDurationMs);

    maxTimer = window.setTimeout(() => {
      beginExit();
    }, maxDurationMs);

    return () => {
      window.removeEventListener(readyEventName, handleReadyEvent);
      if (minTimer !== null) window.clearTimeout(minTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
      if (exitFallbackTimerRef.current !== null) {
        window.clearTimeout(exitFallbackTimerRef.current);
        exitFallbackTimerRef.current = null;
      }
    };
  }, [mounted, skipped, minDurationMs, maxDurationMs, exitFadeMs, readyEventName]);

  const handleTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (!exiting) return;
    if (event.target !== event.currentTarget || event.propertyName !== "opacity") return;
    if (exitFallbackTimerRef.current !== null) {
      window.clearTimeout(exitFallbackTimerRef.current);
      exitFallbackTimerRef.current = null;
    }
    setMounted(false);
    onFinishRef.current?.();
  };

  if (!mounted) return null;

  return (
    <div
      className={`ft-app-splash fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A] select-none print:hidden ${
        exiting ? "pointer-events-none opacity-0 scale-[1.03]" : "opacity-100 scale-100"
      }`}
      style={{
        height: "100dvh",
        paddingTop: "env(safe-area-inset-top, 16px)",
        paddingBottom: "env(safe-area-inset-bottom, 16px)",
        paddingLeft: "env(safe-area-inset-left, 16px)",
        paddingRight: "env(safe-area-inset-right, 16px)",
        transition: `opacity ${exitFadeMs}ms cubic-bezier(0.4, 0, 0.2, 1), transform ${exitFadeMs}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        willChange: "opacity, transform",
      }}
      role="status"
      aria-live="polite"
      aria-label="Loading Friends Turf"
      onTransitionEnd={handleTransitionEnd}
    >
      {/* Stadium radial atmosphere */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,78,59,0.58)_0%,#0F172A_58%,#020617_100%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:32px_32px]" />

      {/* Center brand emblem */}
      <div className="relative z-10 flex flex-col items-center text-center gap-5 w-full max-w-[280px] sm:max-w-xs">
        <div className="relative flex items-center justify-center">
          {/* Expanding emerald halo rings (GPU transform + opacity) */}
          <span
            aria-hidden="true"
            className="ft-splash-ring pointer-events-none absolute rounded-full border border-emerald-400/35"
            style={{ width: "clamp(108px, 28vw, 136px)", height: "clamp(108px, 28vw, 136px)" }}
          />
          <span
            aria-hidden="true"
            className="ft-splash-ring ft-splash-ring-delay pointer-events-none absolute rounded-full border border-emerald-300/25"
            style={{ width: "clamp(108px, 28vw, 136px)", height: "clamp(108px, 28vw, 136px)" }}
          />

          {/* Soft glow behind logo card */}
          <span
            aria-hidden="true"
            className="ft-splash-glow pointer-events-none absolute rounded-3xl bg-emerald-500/25 blur-xl"
            style={{ width: "clamp(88px, 24vw, 112px)", height: "clamp(88px, 24vw, 112px)" }}
          />

          {/* Logo container */}
          <div
            className="ft-splash-breathe relative rounded-3xl bg-white/95 border-2 border-emerald-400/50 shadow-2xl flex items-center justify-center p-3"
            style={{
              width: "clamp(80px, 22vw, 100px)",
              height: "clamp(80px, 22vw, 100px)",
            }}
          >
            <picture className="w-full h-full flex items-center justify-center">
              <source srcSet="/logo.webp" type="image/webp" />
              <img
                src="/logo.png"
                alt="Friends Turf"
                width={96}
                height={96}
                decoding="sync"
                fetchPriority="high"
                className="w-full h-full object-contain"
              />
            </picture>
          </div>
        </div>

        {/* Brand wordmark */}
        <div className="space-y-1">
          <p
            className="font-black tracking-[0.06em] text-white leading-none"
            style={{ fontSize: "clamp(20px, 5.6vw, 26px)" }}
          >
            FRIENDS <span className="text-emerald-400">TURF</span>
          </p>
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
            Premier Sports Arena
          </p>
        </div>

        {/* Smooth GPU-composited sweeping progress bar */}
        <div className="w-40 sm:w-48 h-1 rounded-full bg-slate-800/90 overflow-hidden">
          <div className="ft-splash-sweep h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-500/20 via-emerald-400 to-teal-300" />
        </div>
      </div>
    </div>
  );
};

export default AppSplashScreen;
