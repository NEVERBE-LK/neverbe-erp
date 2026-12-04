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
  const [unreadCount, setUnreadCount] = useState(0);
  const { currentUser } = useAppSelector((state) => state.authSlice);
  const initialLoadRef = useRef(true);
  const seenIdsRef = useRef<Set<string>>(new Set());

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
    if (!currentUser) return;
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
      setUnreadCount(valid.filter((n) => !n.read).length);
    } catch (err) {
      console.error("[useNotifications] Failed to fetch notifications via API:", err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadCount(0);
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
  }, [currentUser, fetchFromApi]);

  return {
    notifications,
    unreadCount,
    requestPermission,
    refreshNotifications: fetchFromApi,
  };
};
