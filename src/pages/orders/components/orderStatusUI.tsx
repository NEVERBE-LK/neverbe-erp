import React from "react";
import { Link } from "react-router-dom";
import {
  IconBuildingStore,
  IconWorld,
  IconUser,
  IconShieldCheck,
  IconAlertTriangle,
  IconListDetails,
  IconTruck,
  IconCreditCard,
} from "@tabler/icons-react";
import { Order } from "@/model/Order";

export const formatLKR = (amount?: number): string => {
  const value = Number(amount || 0);
  return `Rs. ${value.toLocaleString("en-LK")}`;
};

export const isCODOrder = (paymentMethod?: string): boolean => {
  const pm = (paymentMethod || "").toLowerCase();
  return pm.includes("cod") || pm.includes("cash on delivery");
};

export const OrderStatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const st = (status || "Pending").toLowerCase();
  let cls = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400";
  let dot = "bg-amber-500";

  if (st === "completed") {
    cls = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400";
    dot = "bg-emerald-500";
  } else if (st === "delivered") {
    cls = "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400";
    dot = "bg-teal-500";
  } else if (st === "shipped") {
    cls = "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400";
    dot = "bg-indigo-500";
  } else if (st === "processing") {
    cls = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400";
    dot = "bg-blue-500";
  } else if (st === "returned") {
    cls = "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400";
    dot = "bg-purple-500";
  } else if (st === "cancelled" || st === "refused (rto)") {
    cls = "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400";
    dot = "bg-rose-500";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono ${cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
      {status || "Pending"}
    </span>
  );
};

export const PaymentStatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const st = (status || "Pending").toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300";
  let dot = "bg-slate-400";

  if (st === "paid") {
    cls = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400";
    dot = "bg-emerald-500";
  } else if (st === "partially paid") {
    cls = "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-400";
    dot = "bg-cyan-500";
  } else if (st === "pending") {
    cls = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400";
    dot = "bg-amber-500";
  } else if (st === "failed") {
    cls = "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400";
    dot = "bg-rose-500";
  } else if (st === "refunded" || st === "partially refunded") {
    cls = "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400";
    dot = "bg-purple-500";
  } else if (st === "voided" || st === "cancelled") {
    cls = "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400";
    dot = "bg-slate-400";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono ${cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
      {status || "Pending"}
    </span>
  );
};

export const ChannelBadge: React.FC<{ source?: string }> = ({ source }) => {
  if (!source) return null;
  const src = source.toLowerCase();
  if (src === "website") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200/70 rounded-full px-2 py-0.5 uppercase whitespace-nowrap font-mono">
        <IconWorld size={11} /> Website
      </span>
    );
  }
  if (src === "store") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200/70 rounded-full px-2 py-0.5 uppercase whitespace-nowrap font-mono">
        <IconBuildingStore size={11} /> Store
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-full px-2 py-0.5 uppercase whitespace-nowrap font-mono">
      <IconUser size={11} /> Admin
    </span>
  );
};

export const getOrderRiskTier = (
  order?: Partial<Order> | null,
  isSpammerBlacklisted?: boolean,
): "HIGH" | "MEDIUM" | "LOW" | null => {
  if (!order) return null;
  if (
    isSpammerBlacklisted ||
    order.riskStatus === "HIGH_RISK" ||
    (order.ipqsRiskLevel || "").toUpperCase() === "HIGH" ||
    (order.ipqsFraudScore !== undefined && order.ipqsFraudScore >= 70)
  ) {
    return "HIGH";
  }
  if (
    (order.ipqsRiskLevel || "").toUpperCase() === "MEDIUM" ||
    (order.ipqsFraudScore !== undefined && order.ipqsFraudScore >= 40)
  ) {
    return "MEDIUM";
  }
  if (order.ipqsFraudScore !== undefined || order.riskStatus) {
    return "LOW";
  }
  return null;
};

export const OrderRiskBadge: React.FC<{
  order?: Partial<Order> | null;
  isSpammerBlacklisted?: boolean;
}> = ({ order, isSpammerBlacklisted }) => {
  const tier = getOrderRiskTier(order, isSpammerBlacklisted);
  if (!tier) return null;
  const score = order?.ipqsFraudScore;

  if (tier === "HIGH") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono bg-rose-50 text-rose-700 border-rose-200">
        <IconAlertTriangle size={11} />
        High Risk{score !== undefined ? ` • ${score}/100` : ""}
      </span>
    );
  }
  if (tier === "MEDIUM") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono bg-amber-50 text-amber-700 border-amber-200">
        <IconAlertTriangle size={11} />
        Medium Risk{score !== undefined ? ` • ${score}/100` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono bg-emerald-50 text-emerald-700 border-emerald-200">
      <IconShieldCheck size={11} />
      Low Risk{score !== undefined ? ` • ${score}/100` : ""}
    </span>
  );
};

export const OrderQueueNav: React.FC<{
  active: "all" | "processing" | "payment-pending";
}> = ({ active }) => {
  const tabs = [
    { key: "all", label: "All Orders", to: "/orders/order-list", icon: IconListDetails },
    { key: "processing", label: "Processing", to: "/orders/processing", icon: IconTruck },
    { key: "payment-pending", label: "Pending Payments", to: "/orders/payment-pending", icon: IconCreditCard },
  ] as const;

  return (
    <nav
      aria-label="Order queues"
      className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-zinc-900 border border-card-border dark:border-card-border-dark overflow-x-auto no-scrollbar w-full sm:w-auto"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.key;
        return (
          <Link
            key={tab.key}
            to={tab.to}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex-1 sm:flex-initial ${
              isActive
                ? "bg-black text-white dark:bg-white dark:text-black shadow-xs"
                : "!text-neutral-600 dark:!text-zinc-400 hover:!text-black dark:hover:!text-white"
            }`}
          >
            <Icon size={14} className="shrink-0" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
