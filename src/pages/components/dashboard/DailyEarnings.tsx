import DashboardCard from "../shared/DashboardCard";
import { useEffect, useState } from "react";
import { useAppSelector } from "@/lib/hooks";
import { getDailyOverviewAction } from "@/actions/reportsActions";
import { useDashboardSummary } from "./DashboardContext";
import toast from "react-hot-toast";
import {
  IconCurrencyDollar,
  IconRefresh,
  IconReceiptRefund,
} from "@tabler/icons-react";
import { Row, Col, Statistic, Card, Tag, Button } from "antd";
import Spinner from "../shared/Spinner";

const DailyEarnings = () => {
  const { data: summaryData, loading: summaryLoading } = useDashboardSummary();
  const [totalGrossSales, setTotalGrossSales] = useState(0);
  const [totalNetSales, setTotalNetSales] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [totalDiscount, setTotalDiscount] = useState(0);
  const [totalRefunds, setTotalRefunds] = useState(0); // Future Implementation (Default 0)
  const [invoiceCount, setInvoiceCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAppSelector((state) => state.authSlice);

  useEffect(() => {
    if (summaryData?.daily) {
      setTotalGrossSales(summaryData.daily.totalGrossSales || 0);
      setTotalNetSales(summaryData.daily.totalNetSales || 0);
      setTotalProfit(summaryData.daily.totalProfit || 0);
      setInvoiceCount(summaryData.daily.totalOrders || 0);
      setTotalDiscount(summaryData.daily.totalDiscount || 0);
      setLoading(false);
    }
  }, [summaryData]);

  const fetchDailyEarnings = async (showLoading = true) => {
    if (showLoading && !summaryData?.daily) setLoading(true);
    try {
      const overview = await getDailyOverviewAction();
      setTotalGrossSales(overview.totalGrossSales);
      setTotalNetSales(overview.totalNetSales);
      setTotalProfit(overview.totalProfit);
      setInvoiceCount(overview.totalOrders);
      setTotalDiscount(overview.totalDiscount);
    } catch (error: any) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    fetchDailyEarnings(true);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchDailyEarnings(false);
      }
    }, 30000);

    return () => window.clearInterval(interval);
  }, [currentUser]);

  return (
    <DashboardCard>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center mb-6 min-w-0 gap-2">
        <div className="flex items-center gap-2 overflow-hidden">
          <h4 className="text-sm font-semibold text-text-main tracking-tight">
            Daily Overview
          </h4>
        </div>

        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface text-text-sub border border-card-border/60">
          {invoiceCount} Orders
        </span>
      </div>

      <Spinner spinning={loading}>
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Profit Block */}
          <div className="flex-1 bg-surface border border-card-border/40 rounded-xl p-5 flex flex-col justify-between min-h-[140px] transition-all hover:border-card-border">
            <div>
              <span className="text-xs font-medium text-text-muted block mb-1">
                Net Profit
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-sm font-bold text-text-muted">LKR</span>
                <span className="text-2xl font-bold text-text-main tracking-tight">
                  {totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            <div className="text-[11px] text-text-muted mt-4 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>
              Live calculations
            </div>
          </div>

          {/* Grid of other metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 flex-[2]">
            {/* Gross Sales */}
            <div className="border border-card-border bg-white rounded-lg p-4 transition-all hover:border-card-border/60">
              <span className="text-[11px] font-medium text-text-muted block mb-1">
                Gross Sales
              </span>
              <div className="text-sm font-semibold text-text-main">
                LKR {totalGrossSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            {/* Net Sales */}
            <div className="border border-card-border bg-white rounded-lg p-4 transition-all hover:border-card-border/60">
              <span className="text-[11px] font-medium text-text-muted block mb-1">
                Net Sales
              </span>
              <div className="text-sm font-semibold text-text-main">
                LKR {totalNetSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            {/* Total Discounts */}
            <div className="border border-card-border bg-white rounded-lg p-4 transition-all hover:border-card-border/60">
              <span className="text-[11px] font-medium text-text-muted block mb-1">
                Discounts Given
              </span>
              <div className="text-sm font-semibold text-text-main">
                LKR {totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            {/* Refunds */}
            <div className="border border-card-border bg-white rounded-lg p-4 transition-all hover:border-card-border/60">
              <div className="flex items-center gap-1 mb-1">
                <span className="text-[11px] font-medium text-text-muted">Refunds</span>
                <IconReceiptRefund size={12} className="text-text-muted" />
              </div>
              <div className="text-sm font-semibold text-text-main">
                LKR {totalRefunds.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>
      </Spinner>
    </DashboardCard>
  );
};

export const dynamic = "force-dynamic";
export default DailyEarnings;
