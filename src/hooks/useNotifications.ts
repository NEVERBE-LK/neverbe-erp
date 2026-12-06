import { useEffect, useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { useAppSelector } from "@/lib/hooks";
import { playNotificationChime } from "@/utils/audioChime";

export interface Notification {
  id: string;
  type: "ORDER" | "STOCK" | "SYSTEM";
  title: string;
  message: string;
  metadata?: any;
  read: boolean;
  createdAt: any;
}

export const isOrderAlertTarget = (n: Partial<Notification>) => {
  if (n.type !== "ORDER") return true;
  const meta = n.metadata || {};
  const title = (n.title || "").toLowerCase();
  const body = (n.message || "").toLowerCase();

  const paymentStatus = (meta.paymentStatus || "").toLowerCase();
  const paymentMethod = (meta.paymentMethod || "").toLowerCase();
  const paymentMethodId = (meta.paymentMethodId || "").toUpperCase();

  // 1. Explicitly failed payments or cancellations are NEVER eligible
  if (
    paymentStatus === "failed" ||
    title.includes("failed") ||
    body.includes("failed") ||
    paymentStatus === "cancelled" ||
    title.includes("cancelled")
  ) {
    return false;
  }

  // 2. Identify COD orders (Cash On Delivery)
  const isCod =
    paymentMethod === "cod" ||
    paymentMethodId === "PM-001" ||
    paymentMethod.includes("cash on delivery") ||
    title.includes("cod") ||
    body.includes("cash on delivery");

  // 3. Identify Paid orders
  const isPaid =
    paymentStatus === "paid" ||
    paymentStatus === "completed" ||
    title.includes("paid") ||
    body.includes("paid");

  // 4. Online Gateways (PayHere, Koko, Card, etc.) MUST be Paid. Non-paid are strictly suppressed!
  const isOnlineGateway =
    paymentMethod.includes("payhere") ||
    paymentMethod.includes("koko") ||
    paymentMethod.includes("card") ||
    paymentMethod.includes("online") ||
    paymentMethodId === "PM-002" ||
    paymentMethodId === "PM-003" ||
    paymentMethodId === "PM-006" ||
    title.includes("payhere") ||
    title.includes("koko") ||
    body.includes("payhere") ||
    body.includes("koko");

  if (isOnlineGateway) {
    return isPaid;
  }

  // 5. If paymentStatus is explicitly Pending and not COD: Suppress
  if (paymentStatus === "pending" && !isCod) {
    return false;
  }

  // 6. Confirmed targets: COD orders OR Paid online orders
  return isCod || isPaid;
};

const POLL_INTERVAL_MS = 15000;

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { currentUser } = useAppSelector((state) => state.authSlice);
  const userId = currentUser?.userId || "";
  const initialLoadRef = useRef(true);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const requestPermission = useCallback(async () => {
    try {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (window.Notification.permission === "default") {
        await window.Notification.requestPermission();
      }
    } catch {
      // Browser notification permission is optional.
    }
  }, []);

  const fetchFromApi = useCallback(async () => {
    if (!userId || inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await api.get("/api/v1/erp/notifications");
      const list: Notification[] = Array.isArray(res.data) ? res.data : [];
      const valid = list.filter(isOrderAlertTarget);

      if (!initialLoadRef.current) {
        for (const item of valid) {
          if (!seenIdsRef.current.has(item.id) && !item.read) {
            playNotificationChime();
            toast.success(`${item.title}: ${item.message}`, {
              icon: "🔔",
              duration: 6000,
            });
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              window.Notification.permission === "granted"
            ) {
              try {
                new window.Notification(item.title, { body: item.message });
              } catch {
                // Ignore Notification constructor errors in restricted browsers.
              }
            }
          }
        }
      } else {
        initialLoadRef.current = false;
      }

      for (const item of valid) {
        seenIdsRef.current.add(item.id);
      }

      setNotifications(valid);
    } catch (err) {
      console.error("[useNotifications] Failed to fetch notifications via API:", err);
    } finally {
      inFlightRef.current = false;
    }
  }, [userId]);

  const markAsRead = useCallback(
    async (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
      try {
        await api.patch("/api/v1/erp/notifications", { id });
      } catch (err) {
        console.error("[useNotifications] Failed to mark as read:", err);
        void fetchFromApi();
      }
    },
    [fetchFromApi],
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.patch("/api/v1/erp/notifications", { all: true });
      toast.success("All notifications marked as read");
    } catch (err) {
      console.error("[useNotifications] Failed to mark all as read:", err);
      toast.error("Failed to mark all notifications as read");
      void fetchFromApi();
    }
  }, [fetchFromApi]);

  const deleteNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      seenIdsRef.current.delete(id);
      try {
        await api.delete(`/api/v1/erp/notifications/${encodeURIComponent(id)}`);
      } catch (err) {
        console.error("[useNotifications] Failed to delete notification:", err);
        toast.error("Failed to delete notification");
        void fetchFromApi();
      }
    },
    [fetchFromApi],
  );

  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    seenIdsRef.current.clear();
    try {
      await api.delete("/api/v1/erp/notifications", { params: { all: true } });
      toast.success("All notifications cleared");
    } catch (err) {
      console.error("[useNotifications] Failed to clear notifications:", err);
      toast.error("Failed to clear notifications");
      void fetchFromApi();
    }
  }, [fetchFromApi]);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      initialLoadRef.current = true;
      seenIdsRef.current.clear();
      return;
    }

    void fetchFromApi();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchFromApi();
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [userId, fetchFromApi]);

  return {
    notifications,
    unreadCount,
    requestPermission,
    refreshNotifications: fetchFromApi,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  };
};
