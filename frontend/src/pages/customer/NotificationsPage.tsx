import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  Check,
  Clock,
  Zap,
  Ticket,
  Wallet,
  Sparkles,
  Volume2,
  VolumeX,
  RefreshCw,
  ChevronRight,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";
import { Notification } from "../../types";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { Button } from "../../components/ui/Button";
import { useToast } from "../../context/ToastContext";
import {
  isPushSupported,
  getPushPermissionStatus,
  requestPushPermission,
  isPushSoundEnabled,
  setPushSoundEnabled,
  PushPermissionStatus,
} from "../../services/webPush";

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"ALL" | "UNREAD" | "BOOKING" | "WALLET">("ALL");

  // Web Push State
  const [pushStatus, setPushStatus] = useState<PushPermissionStatus>("default");
  const [soundActive, setSoundActive] = useState<boolean>(true);
  const [requestingPush, setRequestingPush] = useState(false);

  useEffect(() => {
    if (isPushSupported()) {
      setPushStatus(getPushPermissionStatus());
      setSoundActive(isPushSoundEnabled());
    }
  }, []);

  const fetchNotifs = async (showToast = false) => {
    try {
      if (showToast) setIsRefreshing(true);
      else setLoading(true);

      const res = await api.get("/notifications/");
      setNotifications(res.data.notifications || []);
      if (showToast) toast.success("Notification center updated!");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const markAllRead = async () => {
    try {
      await api.post("/notifications/", {});
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to mark all as read.");
    }
  };

  const markSingleRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read/`, {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.is_read) {
      await markSingleRead(notif.id);
    }

    const type = notif.notification_type?.toUpperCase() || "";
    const title = notif.title?.toLowerCase() || "";
    const msg = notif.message?.toLowerCase() || "";

    if (
      type.includes("BOOKING") ||
      title.includes("match pass") ||
      title.includes("booking") ||
      msg.includes("pass")
    ) {
      navigate("/my-bookings");
    } else if (
      type.includes("PAYMENT") ||
      type.includes("REFUND") ||
      title.includes("wallet") ||
      title.includes("cash") ||
      msg.includes("wallet")
    ) {
      navigate("/wallet");
    } else if (type.includes("COUPON") || title.includes("offer")) {
      navigate("/offers");
    } else {
      navigate("/my-bookings");
    }
  };

  const handleEnablePush = async () => {
    setRequestingPush(true);
    try {
      const res = await requestPushPermission();
      setPushStatus(res.status);
      if (res.granted) {
        toast.success("Browser push notifications enabled! You'll receive real-time alerts.");
      } else if (res.status === "denied") {
        toast.warning("Push notifications were denied. You can enable them in browser settings.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRequestingPush(false);
    }
  };

  const handleToggleSound = () => {
    const next = !soundActive;
    setSoundActive(next);
    setPushSoundEnabled(next);
    toast.info(next ? "Notification chime enabled" : "Notification chime muted");
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (activeFilter === "UNREAD") return !n.is_read;
      if (activeFilter === "BOOKING") {
        return (
          n.notification_type?.toUpperCase().includes("BOOKING") ||
          n.title.toLowerCase().includes("booking") ||
          n.title.toLowerCase().includes("match pass")
        );
      }
      if (activeFilter === "WALLET") {
        return (
          n.notification_type?.toUpperCase().includes("PAYMENT") ||
          n.notification_type?.toUpperCase().includes("REFUND") ||
          n.title.toLowerCase().includes("wallet") ||
          n.title.toLowerCase().includes("refund")
        );
      }
      return true;
    });
  }, [notifications, activeFilter]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857] flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-ping" />
            <span>Alerts &amp; Activity</span>
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-extrabold text-slate-900 tracking-tight flex flex-wrap items-center gap-3">
            Notification Center
            {unreadCount > 0 && (
              <span className="text-xs font-black uppercase tracking-wider bg-amber-700 text-white px-2.5 py-0.5 rounded-full ring-2 ring-amber-100">
                {unreadCount} New
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Match confirmations, slot reservations, automated refunds, and promotional alerts.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-center">
          <button
            type="button"
            onClick={() => fetchNotifs(true)}
            disabled={isRefreshing || loading}
            title="Refresh notifications"
            aria-label="Refresh notifications"
            className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-600 font-semibold text-xs flex items-center justify-center space-x-1 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#047857]" : ""}`}
              aria-hidden="true"
            />
          </button>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              leftIcon={<CheckCheck className="w-4 h-4 text-[#047857]" />}
            >
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {/* 2. Web Push Notification Banner */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-emerald-50 via-[#ECFDF5] to-emerald-50 border border-emerald-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-pitch-card">
        {pushStatus === "granted" ? (
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-2 text-emerald-900 font-bold text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Browser Web Push Notifications Active</span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleToggleSound}
                title={soundActive ? "Mute notification chime" : "Enable notification chime"}
                aria-label={soundActive ? "Mute notification chime" : "Enable notification chime"}
                aria-pressed={soundActive}
                className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 p-1.5 rounded-xl bg-white text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer flex items-center justify-center"
              >
                {soundActive ? (
                  <Volume2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-600" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        ) : pushStatus === "denied" ? (
          <div className="flex items-center space-x-2.5 text-xs text-slate-600">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              Push notifications are blocked in your browser. Enable them in site settings to receive live match pass notifications.
            </span>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-2xl bg-[#047857] text-white flex items-center justify-center shrink-0 shadow-emerald-glow">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Enable Instant Web Push Notifications
                </p>
                <p className="text-[11px] text-slate-600">
                  Receive real-time match passes, slot confirmations, and cancellation credits even when this tab is closed.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnablePush}
              disabled={requestingPush}
              className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-extrabold text-xs shadow-emerald-glow transition-all cursor-pointer self-start sm:self-auto disabled:opacity-50"
            >
              {requestingPush ? "Enabling..." : "🔔 Enable Web Push"}
            </button>
          </div>
        )}
      </div>

      {/* 3. Category Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { key: "ALL", label: "All Activity" },
          { key: "UNREAD", label: `Unread (${unreadCount})` },
          { key: "BOOKING", label: "Match Passes" },
          { key: "WALLET", label: "Turf Cash" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeFilter === tab.key}
            onClick={() => setActiveFilter(tab.key as "ALL" | "UNREAD" | "BOOKING" | "WALLET")}
            className={`min-h-[44px] md:min-h-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${
              activeFilter === tab.key
                ? "bg-[#047857] text-white shadow-2xs"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Notification List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : filteredNotifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-8 h-8 text-slate-500" />}
          title={activeFilter === "UNREAD" ? "No unread alerts" : "Your inbox is clear"}
          description={
            activeFilter === "UNREAD"
              ? "All your notifications have been marked as read."
              : "You don't have any notifications right now. New booking updates, payment receipts, and slot reminders will appear here."
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((n) => {
            const isBooking =
              n.notification_type?.toUpperCase().includes("BOOKING") ||
              n.title.toLowerCase().includes("match pass");
            const isWallet =
              n.notification_type?.toUpperCase().includes("PAYMENT") ||
              n.notification_type?.toUpperCase().includes("REFUND") ||
              n.title.toLowerCase().includes("wallet");

            return (
              <button
                key={n.id}
                type="button"
                onClick={() => handleNotificationClick(n)}
                className={`w-full text-left p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer group ${
                  n.is_read
                    ? "bg-white border-slate-200 text-slate-600 hover:border-slate-300 shadow-2xs"
                    : "bg-[#F0FDF4] border-emerald-300 text-slate-900 shadow-sm hover:border-emerald-400 ring-1 ring-emerald-400/20"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                  <div className="flex items-start space-x-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs mt-0.5 ${
                        isBooking
                          ? "bg-[#ECFDF5] text-[#047857] border border-emerald-200"
                          : isWallet
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : "bg-slate-100 text-slate-600 border border-slate-200"
                      }`}
                    >
                      {isBooking ? (
                        <Ticket className="w-5 h-5" aria-hidden="true" />
                      ) : isWallet ? (
                        <Wallet className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Bell className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-extrabold ${
                            n.is_read ? "text-slate-800" : "text-slate-900"
                          }`}
                        >
                          {n.title}
                        </span>
                        {!n.is_read && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-[#047857] text-white">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {n.message}
                      </p>
                      <div className="flex items-center space-x-1.5 text-[11px] text-slate-600 pt-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>
                          {new Date(n.created_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 pl-13 sm:pl-0">
                    <span className="text-[10px] uppercase font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                      {n.notification_type.replace(/_/g, " ")}
                    </span>
                    <span className="text-[11px] text-slate-600 group-hover:text-[#047857] flex items-center space-x-0.5 font-bold transition-colors">
                      <span>View</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
