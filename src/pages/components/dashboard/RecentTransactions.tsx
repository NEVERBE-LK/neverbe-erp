import React, { useEffect, useState } from "react";
import DashboardCard from "../shared/DashboardCard";
import toast from "react-hot-toast";
import { IconReceipt, IconRefresh } from "@tabler/icons-react";
import { getRecentOrdersAction } from "@/actions/reportsActions";
import { useDashboardSummary } from "./DashboardContext";
import { useAppSelector } from "@/lib/hooks";
import { Timeline, Tag, Button, Typography, Card } from "antd";
import Spinner from "../shared/Spinner";

interface RecentOrder {
  orderId: string;
  paymentStatus: string;
  customerName: string;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  createdAt: string;
}

const RecentTransactions = () => {
  const { data: summaryData } = useDashboardSummary();
  const [orders, setOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAppSelector((state) => state.authSlice);

  useEffect(() => {
    if (summaryData?.recentOrders) {
      setOrders(summaryData.recentOrders);
      setLoading(false);
    }
  }, [summaryData]);

  useEffect(() => {
    if (!currentUser) return;

    if (!summaryData?.recentOrders) {
      fetchRecentOrders(true);
    }

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchRecentOrders(false);
      }
    }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, [currentUser, summaryData]);

  const fetchRecentOrders = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const data = await getRecentOrdersAction(6);
      setOrders(data);
    } catch (e: any) {
      console.error(e);
      toast.error(e.message);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const getStatusClasses = (status: string) => {
    switch (status) {
      case "Paid":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200/50";
      case "Pending":
        return "bg-surface text-text-muted border border-card-border/50";
      case "Failed":
        return "bg-rose-50 text-rose-700 border border-rose-200/50";
      case "Refunded":
        return "bg-amber-50 text-amber-700 border border-amber-200/50";
      default:
        return "bg-surface text-text-muted border border-card-border/50";
    }
  };

  return (
    <div className="py-2 flex flex-col h-[350px]">
      <div className="flex justify-between items-center mb-4 pb-3 border-b border-card-border shrink-0">
        <span className="text-xs font-semibold text-text-sub">
          Latest Customer Activity & Orders
        </span>
        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-panel text-text-muted border border-card-border/50">
          REALTIME FEED
        </span>
      </div>

      <div className="flex-1 overflow-hidden min-h-0">
        <Spinner spinning={loading}>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-text-muted">
              <IconReceipt size={32} className="mb-2 opacity-50 text-text-muted" />
              <span className="text-xs font-semibold text-text-muted">No Recent Orders</span>
            </div>
          ) : (
            <div className="h-full overflow-y-auto px-2 pr-1 no-scrollbar">
              <Timeline
                items={orders.map((order) => ({
                  color:
                    order.paymentStatus === "Paid"
                      ? "#183d2b"
                      : order.paymentStatus === "Failed"
                        ? "#dc2626"
                        : "#757268",
                  children: (
                    <div className="pb-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-text-sub font-medium">
                          {order.createdAt}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${getStatusClasses(order.paymentStatus)}`}
                        >
                          {order.paymentStatus}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-text-main m-0">
                        Order #{order.orderId}
                      </h4>
                      <p className="text-xs text-text-sub mb-2 truncate">
                        {order.customerName}
                      </p>

                      <div className="border border-card-border bg-panel rounded-lg p-3 mt-2 transition-all hover:border-text-sub/30">
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between text-[11px] text-text-sub font-medium">
                            <span>Gross Sale</span>
                            <span className="font-semibold text-text-main">
                              LKR {order.grossAmount.toFixed(2)}
                            </span>
                          </div>
                          {order.discountAmount > 0 && (
                            <div className="flex justify-between text-[11px] text-red-500 font-medium">
                              <span>Discount</span>
                              <span className="font-semibold">
                                - LKR {order.discountAmount.toFixed(2)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between items-center border-t border-card-border pt-1 mt-1">
                            <span className="text-xs font-bold text-text-sub">
                              Net Total
                            </span>
                            <span className="text-sm font-bold text-text-main">
                              LKR {order.netAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
                }))}
              />
            </div>
          )}
        </Spinner>
      </div>
    </div>
  );
};

export default RecentTransactions;
