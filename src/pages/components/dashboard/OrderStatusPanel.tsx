import DashboardCard from "../shared/DashboardCard";
import { useEffect, useState, lazy } from "react";
import { useAppSelector } from "@/lib/hooks";
import { getOrderStatusDistributionAction } from "@/actions/reportsActions";
import { useDashboardSummary } from "./DashboardContext";
import toast from "react-hot-toast";
import {
  IconChartPie,
  IconRefresh,
  IconClock,
  IconChecklist,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { Button, Tag } from "antd";
import Spinner from "../shared/Spinner";

const Chart = lazy(() => import("react-apexcharts"));

interface StatusData {
  pending: number;
  processing: number;
  shipped?: number;
  delivered?: number;
  completed: number;
  cancelled: number;
  returned?: number;
  refusedRto?: number;
}

const OrderStatusPanel = () => {
  const { data: summaryData } = useDashboardSummary();
  const [statusData, setStatusData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAppSelector((state) => state.authSlice);

  useEffect(() => {
    if (summaryData?.orderStatusDistribution) {
      setStatusData(summaryData.orderStatusDistribution);
      setLoading(false);
    }
  }, [summaryData]);

  useEffect(() => {
    if (!currentUser) return;

    if (!summaryData?.orderStatusDistribution) {
      fetchAll(true);
    }

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchAll(false);
      }
    }, 60000);

    return () => {
      clearInterval(interval);
    };
  }, [currentUser, summaryData]);

  const fetchAll = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const status = await getOrderStatusDistributionAction();
      setStatusData(status);
    } catch (error: unknown) {
      const err = error as Error;
      toast.error(err.message || "Failed to load order status");
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const chartOptions: ApexCharts.ApexOptions = {
    chart: { type: "donut", fontFamily: "inherit" },
    labels: ["Pending", "Processing", "Shipped", "Delivered", "Completed", "Cancelled", "Returned", "Refused (RTO)"],
    colors: ["#d97706", "#2c5a44", "#525049", "#183d2b", "#15803d", "#757268", "#854d0e", "#b91c1c"],
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            name: {
              show: true,
              fontSize: "11px",
              fontFamily: "inherit",
              fontWeight: 500,
              color: "#757268",
            },
            value: {
              show: true,
              fontSize: "20px",
              fontFamily: "inherit",
              fontWeight: 600,
              color: "#111210",
            },
            total: {
              show: true,
              label: "Total",
              fontSize: "11px",
              fontFamily: "inherit",
              fontWeight: 500,
              color: "#757268",
              formatter: (w) =>
                w.globals.seriesTotals.reduce(
                  (a: number, b: number) => a + b,
                  0,
                ),
            },
          },
        },
      },
    },
    tooltip: {
      enabled: true,
      y: { formatter: (val: number) => `${val} orders` },
    },
  };

  const series = statusData
    ? [
        statusData.pending || 0,
        statusData.processing || 0,
        statusData.shipped || 0,
        statusData.delivered || 0,
        statusData.completed || 0,
        statusData.cancelled || 0,
        statusData.returned || 0,
        statusData.refusedRto || 0,
      ]
    : [];

  return (
    <DashboardCard 
      title="Order Status"      subtitle="This Month"
    >
      <Spinner spinning={loading}>
        <div className="flex flex-col md:flex-row items-center gap-5 sm:gap-6 justify-between">
          {/* Donut Chart */}
          <div className="w-full flex-1 flex justify-center items-center max-w-full overflow-hidden">
            {statusData && series.some((v) => v > 0) ? (
              <Chart
                options={chartOptions}
                series={series}
                type="donut"
                height={220}
                width={240}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-[200px] text-text-muted">
                <IconChartPie size={32} className="mb-2 opacity-50 text-text-muted" />
                <span className="text-xs font-semibold text-text-muted">No orders this month</span>
              </div>
            )}
          </div>

          {/* Details & Needs Attention Panel */}
          <div className="w-full md:w-[220px] shrink-0 flex flex-col justify-between">
            {/* Custom Status Legend */}
            <div className="flex flex-col gap-2.5">
              {[
                { label: "Pending", count: statusData?.pending || 0, color: "bg-[#d97706]" },
                { label: "Processing", count: statusData?.processing || 0, color: "bg-[#2c5a44]" },
                { label: "Shipped", count: statusData?.shipped || 0, color: "bg-[#525049]" },
                { label: "Delivered", count: statusData?.delivered || 0, color: "bg-[#183d2b]" },
                { label: "Completed", count: statusData?.completed || 0, color: "bg-[#15803d]" },
                { label: "Cancelled", count: statusData?.cancelled || 0, color: "bg-[#757268]" },
                { label: "Returned", count: statusData?.returned || 0, color: "bg-[#854d0e]" },
                { label: "Refused (RTO)", count: statusData?.refusedRto || 0, color: "bg-[#b91c1c]" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-text-sub font-medium">{item.label}</span>
                  </div>
                  <span className="font-bold text-text-main">{item.count}</span>
                </div>
              ))}
            </div>

            {/* Needs Attention Section */}
            {statusData && (
              <div className="border-t border-card-border pt-4 mt-5">
                <div className="flex items-center gap-1.5 mb-2.5">
                  <IconAlertTriangle size={14} className="text-amber-500 animate-pulse" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-sub">
                    Needs Attention
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 border border-card-border bg-panel rounded-lg">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-text-sub block truncate">
                      Awaiting Pay
                    </span>
                    <span className="text-base font-bold text-text-main block mt-0.5">
                      {statusData.pending}
                    </span>
                  </div>
                  <div className="p-2.5 border border-card-border bg-panel rounded-lg">
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-text-sub block truncate">
                      To Fulfill
                    </span>
                    <span className="text-base font-bold text-text-main block mt-0.5">
                      {statusData.processing}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Spinner>
    </DashboardCard>
  );
};

export default OrderStatusPanel;
