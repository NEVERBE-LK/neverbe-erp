import api from "@/lib/api";
import { Form, Table, DatePicker, Select, Button } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import {
  IconFilter,
  IconFileTypePdf,
  IconShoppingCart,
  IconTrendingUp,
  IconPackages,
  IconPercentage,
  IconCurrencyDollar,
  IconTruckDelivery,
  IconFileSpreadsheet,
  IconPrinter,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import dayjs from "dayjs";
import { useAppSelector } from "@/lib/hooks";
import { RootState } from "@/lib/store";
import { generateDailySalesPDFPreview } from "@/lib/pdf/exportDailySalesPDF";
import {
  DailySalesRow,
  DailySalesSummaryData,
} from "@/lib/pdf/DailySalesPDFDocument";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import { companyConfig } from "@/lib/pdf/companyConfig";
import { formatGeneratedTimestamp } from "@/lib/pdf/pdfUtils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface DailySummaryFilterValues {
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  status?: string;
}

const fmt = (v: number) =>
  (v || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

const DailySummaryPage = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<DailySalesSummaryData | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>(
    () => getUrlString(searchParams, "status", "Paid"),
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFilename, setPreviewFilename] = useState("daily_sales_summary.pdf");

  const { currentUser } = useAppSelector((state: RootState) => state.authSlice);

  const [dateRange, setDateRange] = useState<[string, string]>(() => [
    searchParams.get("from") || dayjs().subtract(30, "day").format("YYYY-MM-DD"),
    searchParams.get("to") || dayjs().format("YYYY-MM-DD"),
  ]);

  const fetchReport = async (values?: DailySummaryFilterValues) => {
    const from = values?.dateRange?.[0]?.format("YYYY-MM-DD") || dateRange[0];
    const to = values?.dateRange?.[1]?.format("YYYY-MM-DD") || dateRange[1];
    const status = values?.status || statusFilter || "Paid";

    const start = new Date(from);
    const end = new Date(to);
    const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays < 0) {
      toast.error("'To' date must be after 'From' date");
      return;
    }

    if (diffDays > 62) {
      toast.error("Max allowed range is 62 days for daily summary");
      return;
    }

    setDateRange([from, to]);
    setStatusFilter(status);
    syncUrlParams(setSearchParams, { from, to, status }, { status: "Paid" });
    setLoading(true);
    try {
      const res = await api.get("/api/v1/erp/reports/sales/daily-summary", {
        params: { from, to, status },
      });
      setSummary(res.data.summary || null);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } }; message?: string };
      toast.error(
        err.response?.data?.error || err.message || "Failed to fetch report",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      const urlRange = getUrlDateRange(searchParams, "from", "to");
      const urlStatus = getUrlString(searchParams, "status", "Paid");
      const initialRange: [string, string] = [
        urlRange ? urlRange[0].format("YYYY-MM-DD") : dayjs().subtract(30, "day").format("YYYY-MM-DD"),
        urlRange ? urlRange[1].format("YYYY-MM-DD") : dayjs().format("YYYY-MM-DD"),
      ];
      form.setFieldsValue({
        dateRange: [dayjs(initialRange[0]), dayjs(initialRange[1])],
        status: urlStatus,
      });
      if (urlRange || searchParams.has("status")) {
        fetchReport({
          dateRange: [dayjs(initialRange[0]), dayjs(initialRange[1])],
          status: urlStatus,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleClosePreview = () => {
    setPreviewOpen(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleExportExcel = () => {
    if (!summary?.daily || summary.daily.length === 0) {
      toast.error("No data to export");
      return;
    }

    // Sheet 1: Executive Summary
    const summaryRows = [
      ["neverbe. ERP — Daily Sales Summary"],
      ["Period", `${dateRange[0]} to ${dateRange[1]}`],
      ["Order Status", statusFilter],
      ["Generated On", formatGeneratedTimestamp()],
      [],
      ["Metric", "Value"],
      ["Total Orders", summary.totalOrders],
      ["Total Items Sold", summary.totalItemsSold],
      ["Gross Revenue (LKR)", round2(summary.totalSales)],
      ["Net Sales (LKR)", round2(summary.totalNetSales)],
      ["Total COGS (LKR)", round2(summary.totalCOGS)],
      ["Gross Profit (LKR)", round2(summary.totalGrossProfit)],
      ["Gross Profit Margin (%)", round2(summary.totalGrossProfitMargin)],
      ["Average Order Value (LKR)", round2(summary.averageOrderValue)],
      ["Total Shipping (LKR)", round2(summary.totalShipping)],
      ["Total Discounts (LKR)", round2(summary.totalDiscount)],
      ["Total Transaction Fees (LKR)", round2(summary.totalTransactionFee)],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    wsSummary["!cols"] = [{ wch: 30 }, { wch: 24 }];

    // Sheet 2: Day-by-Day Breakdown
    const headers = [
      "Date",
      "Orders",
      "Items Sold",
      "Gross Revenue (LKR)",
      "Net Sales (LKR)",
      "COGS (LKR)",
      "Gross Profit (LKR)",
      "Gross Margin (%)",
      "Avg Order Value (LKR)",
      "Shipping (LKR)",
      "Discount (LKR)",
      "Transaction Fee (LKR)",
    ];
    const dataRows = summary.daily.map((d) => [
      d.date,
      d.orders,
      d.itemsSold,
      round2(d.sales),
      round2(d.netSales),
      round2(d.cogs),
      round2(d.grossProfit),
      round2(d.grossProfitMargin),
      round2(d.averageOrderValue),
      round2(d.shipping),
      round2(d.discount),
      round2(d.transactionFee),
    ]);
    const totalRow = [
      "TOTAL",
      summary.totalOrders,
      summary.totalItemsSold,
      round2(summary.totalSales),
      round2(summary.totalNetSales),
      round2(summary.totalCOGS),
      round2(summary.totalGrossProfit),
      round2(summary.totalGrossProfitMargin),
      round2(summary.averageOrderValue),
      round2(summary.totalShipping),
      round2(summary.totalDiscount),
      round2(summary.totalTransactionFee),
    ];

    const wsDaily = XLSX.utils.aoa_to_sheet([
      ["Daily Sales Breakdown", `${dateRange[0]} to ${dateRange[1]} (${statusFilter})`],
      [],
      headers,
      ...dataRows,
      totalRow,
    ]);
    wsDaily["!cols"] = [
      { wch: 13 },
      { wch: 9 },
      { wch: 11 },
      { wch: 18 },
      { wch: 16 },
      { wch: 14 },
      { wch: 17 },
      { wch: 15 },
      { wch: 19 },
      { wch: 14 },
      { wch: 14 },
      { wch: 18 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");
    XLSX.utils.book_append_sheet(wb, wsDaily, "Daily Breakdown");
    XLSX.writeFile(
      wb,
      `daily_sales_summary_${dateRange[0]}_to_${dateRange[1]}.xlsx`,
    );
    toast.success("Excel exported!");
  };

  const handleOpenPDFPreview = async () => {
    if (!summary?.daily?.length) {
      toast.error("No data to preview");
      return;
    }

    const toastId = toast.loading("Generating PDF preview...");
    try {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const { blobUrl, filename } = await generateDailySalesPDFPreview({
        from: dateRange[0],
        to: dateRange[1],
        statusFilter,
        summary,
      });
      setPreviewUrl(blobUrl);
      setPreviewFilename(filename);
      setPreviewOpen(true);
      toast.dismiss(toastId);
    } catch (e) {
      console.error(e);
      toast.error("Failed to generate PDF preview", { id: toastId });
    }
  };

  const handleNativePrint = () => {
    if (!summary?.daily?.length) {
      toast.error("No data to print");
      return;
    }
    window.print();
  };

  const SummaryCard = ({
    title,
    value,
    sub,
    icon,
  }: {
    title: string;
    value: string | number;
    sub?: string;
    icon: React.ReactNode;
  }) => (
    <div className="bg-card border border-card-border p-4 rounded-xl shadow-xs flex flex-col justify-between font-mono">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub">
          {title}
        </span>
        <div className="p-2 rounded-xl bg-panel text-text-sub">
          {icon}
        </div>
      </div>
      <div>
        <span className="text-xl font-bold text-text-main tracking-tight">
          {value}
        </span>
        {sub && (
          <span className="text-[10px] text-text-sub block mt-0.5">{sub}</span>
        )}
      </div>
    </div>
  );

  const columns: ColumnsType<DailySalesRow> = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (text) => (
        <span className="font-semibold text-xs text-text-main font-mono">
          {text}
        </span>
      ),
    },
    {
      title: "Orders",
      dataIndex: "orders",
      key: "orders",
      align: "center",
      render: (text) => (
        <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-panel text-text-sub border border-card-border">
          {text}
        </span>
      ),
    },
    {
      title: "Total Revenue",
      dataIndex: "sales",
      key: "sales",
      align: "right",
      render: (val) => (
        <span className="font-bold text-xs text-text-main font-mono">
          LKR {fmt(val)}
        </span>
      ),
    },
    {
      title: "Net Sales",
      dataIndex: "netSales",
      key: "netSales",
      align: "right",
      render: (val) => (
        <span className="text-xs text-text-sub font-mono">LKR {fmt(val)}</span>
      ),
    },
    {
      title: "COGS",
      dataIndex: "cogs",
      key: "cogs",
      align: "right",
      render: (val) => (
        <span className="text-xs text-rose-600 font-mono">
          (LKR {fmt(val || 0)})
        </span>
      ),
    },
    {
      title: "Profit",
      dataIndex: "grossProfit",
      key: "grossProfit",
      align: "right",
      render: (val) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full font-mono ${
            val >= 0
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
              : "bg-rose-50 text-rose-700 border border-rose-200/60"
          }`}
        >
          {val < 0 ? "(" : ""}LKR {fmt(Math.abs(val || 0))}
          {val < 0 ? ")" : ""}
        </span>
      ),
    },
    {
      title: "Items",
      dataIndex: "itemsSold",
      key: "itemsSold",
      align: "center",
      render: (text) => (
        <span className="text-xs text-text-sub font-mono">{text}</span>
      ),
    },
    {
      title: "Shipping",
      dataIndex: "shipping",
      key: "shipping",
      align: "right",
      render: (val) => (
        <span className="text-xs text-text-sub font-mono">LKR {fmt(val)}</span>
      ),
    },
  ];

  return (
    <PageContainer title="Daily Sales Summary">
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .ant-modal-root { display: none !important; }
          body { background: #ffffff !important; }
          #printable-daily-sales-report table { width: 100%; border-collapse: collapse; page-break-inside: auto; }
          #printable-daily-sales-report thead { display: table-header-group; }
          #printable-daily-sales-report tr { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>

      {/* Screen View */}
      <div className="w-full space-y-6 print:hidden">
        {/* Header */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-brand rounded-full" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-text-sub leading-none mb-1 font-mono block">
                Sales Intelligence
              </span>
              <h2 className="text-2xl font-bold text-text-main tracking-tight leading-none font-mono m-0">
                Daily Sales Summary
              </h2>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto">
            <div className="bg-card border border-card-border rounded-xl p-1.5 flex items-center">
              <Form
                form={form}
                layout="inline"
                onFinish={fetchReport}
                className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto"
              >
                <Form.Item name="dateRange" className="!mb-0">
                  <DatePicker.RangePicker allowClear={false} className="h-9 rounded-lg" />
                </Form.Item>
                <Form.Item name="status" className="!mb-0 w-32">
                  <Select className="h-9">
                    <Select.Option value="Paid">Paid</Select.Option>
                    <Select.Option value="Pending">Pending</Select.Option>
                    <Select.Option value="Refunded">Refunded</Select.Option>
                    <Select.Option value="all">All Status</Select.Option>
                  </Select>
                </Form.Item>
                <Form.Item className="!mb-0">
                  <Button
                    htmlType="submit"
                    type="primary"
                    loading={loading}
                    icon={<IconFilter size={15} />}
                    className="bg-brand hover:bg-brand-hover border-none h-9 px-4 rounded-lg text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    Filter
                  </Button>
                </Form.Item>
              </Form>
            </div>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!summary?.daily?.length}
              className="flex-1 sm:flex-none justify-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconFileSpreadsheet size={15} />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={handleOpenPDFPreview}
              disabled={!summary?.daily?.length}
              className="flex-1 sm:flex-none justify-center bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconFileTypePdf size={15} />
              <span>PDF Preview</span>
            </button>
            <button
              type="button"
              onClick={handleNativePrint}
              disabled={!summary?.daily?.length}
              className="flex-1 sm:flex-none justify-center bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconPrinter size={15} />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Content */}
        {summary && (
          <div className="space-y-6">
            {/* KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SummaryCard
                title="Total Orders"
                value={summary.totalOrders.toLocaleString()}
                icon={<IconShoppingCart size={18} />}
              />
              <SummaryCard
                title="Total Revenue"
                value={`LKR ${fmt(summary.totalSales)}`}
                icon={<IconTrendingUp size={18} />}
              />
              <SummaryCard
                title="Net Sales"
                value={`LKR ${fmt(summary.totalNetSales)}`}
                icon={<IconTrendingUp size={18} />}
              />
              <SummaryCard
                title="Items Sold"
                value={summary.totalItemsSold.toLocaleString()}
                icon={<IconPackages size={18} />}
              />
              <SummaryCard
                title="Gross Profit"
                value={`LKR ${fmt(summary.totalGrossProfit || 0)}`}
                icon={<IconTrendingUp size={18} />}
                sub={`${(summary.totalGrossProfitMargin || 0).toFixed(1)}% margin`}
              />
              <SummaryCard
                title="Avg Order Value"
                value={`LKR ${fmt(summary.averageOrderValue || 0)}`}
                icon={<IconCurrencyDollar size={18} />}
              />
              <SummaryCard
                title="Shipping Total"
                value={`LKR ${fmt(summary.totalShipping)}`}
                icon={<IconTruckDelivery size={18} />}
              />
              <SummaryCard
                title="Total Discount"
                value={`LKR ${fmt(summary.totalDiscount)}`}
                icon={<IconPercentage size={18} />}
              />
            </div>

            {/* Charts Section */}
            {summary.daily && summary.daily.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div
                  id="daily-sales-trend-chart"
                  className="bg-card border border-card-border p-5 rounded-xl shadow-xs space-y-4"
                >
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-sub font-mono block">
                    Daily Revenue Trend
                  </span>
                  <div className="h-[280px] w-full text-xs font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={summary.daily}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d4d0c5" opacity={0.5} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#525049", fontSize: 10 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#525049", fontSize: 10 }} width={60} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#183d2b",
                            borderColor: "#112c1f",
                            borderRadius: "10px",
                            color: "#f7f6f2",
                            fontSize: "12px",
                          }}
                        />
                        <Line dataKey="sales" name="Total Revenue" stroke="#183d2b" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div
                  id="daily-sales-volume-chart"
                  className="bg-card border border-card-border p-5 rounded-xl shadow-xs space-y-4"
                >
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-sub font-mono block">
                    Daily Volume (Items Sold)
                  </span>
                  <div className="h-[280px] w-full text-xs font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.daily}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d4d0c5" opacity={0.5} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#525049", fontSize: 10 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#525049", fontSize: 10 }} width={40} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#183d2b",
                            borderColor: "#112c1f",
                            borderRadius: "10px",
                            color: "#f7f6f2",
                            fontSize: "12px",
                          }}
                        />
                        <Bar dataKey="itemsSold" name="Items" fill="#111210" radius={[4, 4, 0, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Table Container */}
            <div className="bg-card border border-card-border rounded-xl shadow-xs overflow-hidden">
              <Table
                loading={loading}
                pagination={false}
                className="pnl-table"
                columns={columns}
                dataSource={summary.daily || []}
                rowKey={(record) => record.date}
                scroll={{ x: 800 }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Native Browser Print Layout */}
      {summary && (
        <div
          id="printable-daily-sales-report"
          className="hidden print:block bg-white text-text-main font-sans w-full"
        >
          {/* Print Header */}
          <div className="flex justify-between items-start border-b-2 border-text-main pb-4 mb-5">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt={companyConfig.name} className="h-9 w-auto object-contain" />
              <div>
                <h1 className="text-lg font-bold text-text-main m-0 leading-tight font-mono">
                  {companyConfig.name}
                </h1>
                <p className="text-[10px] text-text-muted m-0">
                  {companyConfig.addressLine1} • {companyConfig.phone}
                </p>
              </div>
            </div>
            <div className="text-right font-mono">
              <h2 className="text-base font-bold uppercase font-display text-text-main m-0">
                Daily Sales Summary
              </h2>
              <p className="text-[11px] font-semibold text-text-sub m-0 mt-0.5">
                Period: {dateRange[0]} to {dateRange[1]} • Status: {statusFilter}
              </p>
              <p className="text-[10px] text-text-muted m-0 mt-0.5">
                Generated: {formatGeneratedTimestamp()}
              </p>
            </div>
          </div>

          {/* Print KPI Summary */}
          <div className="grid grid-cols-4 gap-2.5 mb-5 font-mono">
            <div className="border border-border-strong rounded p-2.5">
              <span className="block text-[9px] uppercase text-text-muted font-bold">Total Orders</span>
              <span className="text-sm font-bold text-text-main">{summary.totalOrders.toLocaleString()}</span>
              <span className="block text-[9px] text-text-muted">{summary.totalItemsSold} items</span>
            </div>
            <div className="border border-border-strong rounded p-2.5">
              <span className="block text-[9px] uppercase text-text-muted font-bold">Gross Revenue</span>
              <span className="text-sm font-bold text-text-main">LKR {fmt(summary.totalSales)}</span>
            </div>
            <div className="border border-border-strong rounded p-2.5">
              <span className="block text-[9px] uppercase text-text-muted font-bold">Net Sales / COGS</span>
              <span className="text-sm font-bold text-text-main">LKR {fmt(summary.totalNetSales)}</span>
              <span className="block text-[9px] text-text-muted">COGS: LKR {fmt(summary.totalCOGS)}</span>
            </div>
            <div className="border border-text-main rounded p-2.5 bg-surface">
              <span className="block text-[9px] uppercase text-text-muted font-bold">Gross Profit</span>
              <span className="text-sm font-bold text-text-main">LKR {fmt(summary.totalGrossProfit)}</span>
              <span className="block text-[9px] text-text-sub">{(summary.totalGrossProfitMargin || 0).toFixed(1)}% Margin</span>
            </div>
          </div>

          {/* Print Data Table */}
          <table className="w-full text-[10px] font-mono border border-border-strong">
            <thead className="bg-brand text-white">
              <tr>
                <th className="py-2 px-2 text-left uppercase">Date</th>
                <th className="py-2 px-1.5 text-center uppercase">Orders</th>
                <th className="py-2 px-1.5 text-center uppercase">Items</th>
                <th className="py-2 px-2 text-right uppercase">Revenue</th>
                <th className="py-2 px-2 text-right uppercase">Net Sales</th>
                <th className="py-2 px-2 text-right uppercase">COGS</th>
                <th className="py-2 px-2 text-right uppercase">Profit</th>
                <th className="py-2 px-1.5 text-right uppercase">Margin</th>
                <th className="py-2 px-2 text-right uppercase">Shipping</th>
                <th className="py-2 px-2 text-right uppercase">Discount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {summary.daily.map((row) => (
                <tr key={row.date}>
                  <td className="py-1.5 px-2 font-semibold">{row.date}</td>
                  <td className="py-1.5 px-1.5 text-center">{row.orders}</td>
                  <td className="py-1.5 px-1.5 text-center">{row.itemsSold}</td>
                  <td className="py-1.5 px-2 text-right font-semibold">{fmt(row.sales)}</td>
                  <td className="py-1.5 px-2 text-right">{fmt(row.netSales)}</td>
                  <td className="py-1.5 px-2 text-right">{fmt(row.cogs)}</td>
                  <td className="py-1.5 px-2 text-right font-semibold">{fmt(row.grossProfit)}</td>
                  <td className="py-1.5 px-1.5 text-right">{(row.grossProfitMargin || 0).toFixed(1)}%</td>
                  <td className="py-1.5 px-2 text-right">{fmt(row.shipping)}</td>
                  <td className="py-1.5 px-2 text-right">{fmt(row.discount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-panel border-t-2 border-text-main font-bold">
              <tr>
                <td className="py-2 px-2">TOTAL</td>
                <td className="py-2 px-1.5 text-center">{summary.totalOrders}</td>
                <td className="py-2 px-1.5 text-center">{summary.totalItemsSold}</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalSales)}</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalNetSales)}</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalCOGS)}</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalGrossProfit)}</td>
                <td className="py-2 px-1.5 text-right">{(summary.totalGrossProfitMargin || 0).toFixed(1)}%</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalShipping)}</td>
                <td className="py-2 px-2 text-right">{fmt(summary.totalDiscount)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="mt-4 pt-2 border-t border-card-border flex justify-between text-[9px] text-text-muted font-mono">
            <span>{companyConfig.name} ERP • {companyConfig.email}</span>
            <span>Confidential Sales Report • All values in LKR</span>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      <ReportPDFPreviewModal
        open={previewOpen}
        onClose={handleClosePreview}
        title="Daily Sales Summary"
        subtitle={`${dateRange[0]} – ${dateRange[1]} (${statusFilter})`}
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
        onNativePrint={handleNativePrint}
      />
    </PageContainer>
  );
};

export default DailySummaryPage;
