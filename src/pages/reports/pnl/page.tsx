import api from "@/lib/api";
import { DatePicker, Form, Progress } from "antd";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, syncUrlParams } from "@/lib/urlFilters";
import * as XLSX from "xlsx";
import dayjs from "dayjs";
import {
  IconFilter,
  IconFileTypePdf,
  IconTrendingUp,
  IconTrendingDown,
  IconMinus,
  IconReceipt,
  IconCoin,
  IconFileSpreadsheet,
  IconPrinter,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { RootState } from "@/lib/store";
import { generatePNLPDFPreview } from "@/lib/pdf/exportPNLPDF";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import Spinner from "@/pages/components/shared/Spinner";
import { companyConfig } from "@/lib/pdf/companyConfig";
import { formatGeneratedTimestamp } from "@/lib/pdf/pdfUtils";

interface ProfitLossStatement {
  period: { from: string; to: string };
  revenue: {
    grossSales: number;
    discounts: number;
    netSales: number;
    shippingIncome: number;
    otherIncome: number;
    totalRevenue: number;
  };
  costOfGoodsSold: {
    productCost: number;
    shippingCost: number;
    totalCOGS: number;
  };
  grossProfit: number;
  grossProfitMargin: number;
  operatingExpenses: {
    byCategory: { category: string; amount: number }[];
    totalExpenses: number;
  };
  operatingIncome: number;
  otherExpenses: {
    transactionFees: number;
    otherFees: number;
    totalOther: number;
  };
  netProfit: number;
  netProfitMargin: number;
}

const fmt = (v: number) =>
  new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v || 0);

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

const pctOf = (part: number, total: number) => {
  if (!total || total === 0) return "—";
  return `${((part / total) * 100).toFixed(1)}%`;
};

const ProfitLossPage = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [from, setFrom] = useState(
    () => searchParams.get("from") || dayjs().startOf("year").format("YYYY-MM-DD"),
  );
  const [to, setTo] = useState(
    () => searchParams.get("to") || dayjs().endOf("month").format("YYYY-MM-DD"),
  );
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ProfitLossStatement | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFilename, setPreviewFilename] = useState("pnl_statement.pdf");

  const { currentUser } = useAppSelector((state: RootState) => state.authSlice);

interface PnLFilterValues {
  dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
}

  const fetchReport = async (values?: PnLFilterValues) => {
    setLoading(true);
    const range = values?.dateRange || form.getFieldValue("dateRange");
    const fromDate = range?.[0]
      ? range[0].startOf("month").format("YYYY-MM-DD")
      : from;
    const toDate = range?.[1]
      ? range[1].endOf("month").format("YYYY-MM-DD")
      : to;

    if (range?.[0] && range?.[1]) {
      setFrom(fromDate);
      setTo(toDate);
    }
    syncUrlParams(setSearchParams, { from: fromDate, to: toDate });

    try {
      const res = await api.get<ProfitLossStatement>(
        "/api/v1/erp/reports/pnl",
        {
          params: { from: fromDate, to: toDate },
        },
      );
      setReport(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch P&L statement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      const urlRange = getUrlDateRange(searchParams, "from", "to");
      const defaultRange: [dayjs.Dayjs, dayjs.Dayjs] = urlRange || [
        dayjs().startOf("year"),
        dayjs(),
      ];
      form.setFieldsValue({ dateRange: defaultRange });
      if (urlRange) {
        fetchReport({ dateRange: urlRange });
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

  const getPeriodLabel = () => {
    const range = form.getFieldValue("dateRange");
    if (range?.[0] && range?.[1]) {
      return `${range[0].format("MMM YYYY")} – ${range[1].format("MMM YYYY")}`;
    }
    return `${dayjs(from).format("MMM YYYY")} – ${dayjs(to).format("MMM YYYY")}`;
  };

  const handleExportExcel = () => {
    if (!report) {
      toast.error("No data to export");
      return;
    }

    const totalRev = report.revenue.totalRevenue;
    const rows: (string | number)[][] = [
      ["neverbe. ERP — Profit & Loss Statement"],
      ["Period", getPeriodLabel()],
      ["Date Range", `${report.period.from} to ${report.period.to}`],
      ["Generated On", formatGeneratedTimestamp()],
      [],
      ["Line Item", "Amount (LKR)", "% of Total Revenue"],
      ["REVENUE & INCOME", "", ""],
      ["Gross Sales", round2(report.revenue.grossSales), pctOf(report.revenue.grossSales, totalRev)],
      ["Less: Promotional Discounts", -round2(report.revenue.discounts), pctOf(report.revenue.discounts, totalRev)],
      ["Net Sales", round2(report.revenue.netSales), pctOf(report.revenue.netSales, totalRev)],
      ["Shipping Income (Collected)", round2(report.revenue.shippingIncome), pctOf(report.revenue.shippingIncome, totalRev)],
      ...(report.revenue.otherIncome > 0
        ? [["Other Income", round2(report.revenue.otherIncome), pctOf(report.revenue.otherIncome, totalRev)]]
        : []),
      ["Total Operating Revenue", round2(totalRev), "100.0%"],
      [],
      ["COST OF GOODS SOLD (COGS)", "", ""],
      ["Direct Product Cost", round2(report.costOfGoodsSold.productCost), pctOf(report.costOfGoodsSold.productCost, totalRev)],
      ...(report.costOfGoodsSold.shippingCost > 0
        ? [["Shipping & Logistics Cost", round2(report.costOfGoodsSold.shippingCost), pctOf(report.costOfGoodsSold.shippingCost, totalRev)]]
        : []),
      ["Total Cost of Goods Sold", round2(report.costOfGoodsSold.totalCOGS), pctOf(report.costOfGoodsSold.totalCOGS, totalRev)],
      ["GROSS PROFIT", round2(report.grossProfit), `${report.grossProfitMargin.toFixed(1)}%`],
      [],
      ["OPERATING EXPENSES", "", ""],
      ...report.operatingExpenses.byCategory.map((e) => [
        e.category,
        round2(e.amount),
        pctOf(e.amount, totalRev),
      ]),
      ["Total Operating Expenses", round2(report.operatingExpenses.totalExpenses), pctOf(report.operatingExpenses.totalExpenses, totalRev)],
      ["OPERATING INCOME (EBIT)", round2(report.operatingIncome), pctOf(report.operatingIncome, totalRev)],
      [],
      ["NON-OPERATING EXPENSES", "", ""],
      ["Transaction & Gateway Fees", round2(report.otherExpenses.transactionFees), pctOf(report.otherExpenses.transactionFees, totalRev)],
      ...(report.otherExpenses.otherFees > 0
        ? [["Other Miscellaneous Fees", round2(report.otherExpenses.otherFees), pctOf(report.otherExpenses.otherFees, totalRev)]]
        : []),
      ["Total Non-Operating Expenses", round2(report.otherExpenses.totalOther), pctOf(report.otherExpenses.totalOther, totalRev)],
      [],
      ["NET PROFIT / (LOSS)", round2(report.netProfit), `${report.netProfitMargin.toFixed(1)}%`],
    ];

    const wsStatement = XLSX.utils.aoa_to_sheet(rows);
    wsStatement["!cols"] = [{ wch: 36 }, { wch: 20 }, { wch: 20 }];

    const expRows: (string | number)[][] = [
      ["Operating Expense Category Breakdown", getPeriodLabel()],
      [],
      ["Category", "Amount (LKR)", "% of Total Expenses"],
      ...report.operatingExpenses.byCategory.map((e) => [
        e.category,
        round2(e.amount),
        report.operatingExpenses.totalExpenses > 0
          ? round2((e.amount / report.operatingExpenses.totalExpenses) * 100)
          : 0,
      ]),
      ["TOTAL OPERATING EXPENSES", round2(report.operatingExpenses.totalExpenses), 100],
    ];
    const wsExpenses = XLSX.utils.aoa_to_sheet(expRows);
    wsExpenses["!cols"] = [{ wch: 32 }, { wch: 20 }, { wch: 22 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsStatement, "P&L Statement");
    XLSX.utils.book_append_sheet(wb, wsExpenses, "Operating Expenses");
    XLSX.writeFile(wb, `pnl_statement_${from}_to_${to}.xlsx`);
    toast.success("Excel exported!");
  };

  const handleOpenPDFPreview = async () => {
    if (!report) {
      toast.error("No data to preview");
      return;
    }
    const toastId = toast.loading("Generating P&L PDF preview...");
    try {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const { blobUrl, filename } = await generatePNLPDFPreview({
        periodLabel: getPeriodLabel(),
        report,
        filename: `pnl_statement_${from}_to_${to}`,
      });
      setPreviewUrl(blobUrl);
      setPreviewFilename(filename);
      setPreviewOpen(true);
      toast.dismiss(toastId);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF preview", { id: toastId });
    }
  };

  const handleNativePrint = () => {
    if (!report) {
      toast.error("No statement to print");
      return;
    }
    window.print();
  };

  const kpiCards = report
    ? [
        {
          label: "Total Revenue",
          value: report.revenue.totalRevenue,
          icon: <IconCoin size={18} />,
          color: "text-blue-600",
          bg: "bg-blue-50",
          margin: null,
        },
        {
          label: "Gross Profit",
          value: report.grossProfit,
          icon:
            report.grossProfit >= 0 ? (
              <IconTrendingUp size={18} />
            ) : (
              <IconTrendingDown size={18} />
            ),
          color: report.grossProfit >= 0 ? "text-emerald-600" : "text-rose-600",
          bg: report.grossProfit >= 0 ? "bg-emerald-50" : "bg-rose-50",
          margin: report.grossProfitMargin,
        },
        {
          label: "Operating Expenses",
          value: report.operatingExpenses.totalExpenses,
          icon: <IconReceipt size={18} />,
          color: "text-purple-600",
          bg: "bg-purple-50",
          margin: null,
        },
        {
          label: "Net Profit",
          value: report.netProfit,
          icon:
            report.netProfit >= 0 ? (
              <IconTrendingUp size={18} />
            ) : (
              <IconTrendingDown size={18} />
            ),
          color: report.netProfit >= 0 ? "text-emerald-600" : "text-rose-600",
          bg: report.netProfit >= 0 ? "bg-emerald-50" : "bg-rose-50",
          margin: report.netProfitMargin,
        },
      ]
    : [];

  return (
    <PageContainer title="Profit & Loss Statement">
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          .ant-modal-root { display: none !important; }
          body { background: #ffffff !important; }
          #printable-pnl-report tr { break-inside: avoid; page-break-inside: avoid; }
        }
      `}</style>

      {/* Screen View */}
      <div className="w-full space-y-6 print:hidden">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-slate-900 rounded-full" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-text-sub leading-none mb-1 font-mono block">
                Financial Statements
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold text-text-main tracking-tight leading-none font-mono m-0">
                  Profit & Loss Statement
                </h2>
                {report && (
                  <span className="whitespace-nowrap flex-shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-card-border font-mono">
                    {getPeriodLabel()}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Month/Year Picker & Actions */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="bg-card border border-card-border p-1.5 rounded-xl shadow-xs">
              <Form
                form={form}
                layout="inline"
                onFinish={fetchReport}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
              >
                <Form.Item name="dateRange" className="mb-0!">
                  <DatePicker.RangePicker
                    picker="month"
                    format="MMM YYYY"
                    allowClear={false}
                    size="middle"
                    className="rounded-lg text-xs"
                  />
                </Form.Item>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-slate-900 text-white font-semibold text-xs rounded-lg px-3 py-1.5 flex items-center justify-center gap-1.5 hover:bg-slate-800 transition-colors cursor-pointer border-none disabled:opacity-50"
                >
                  <IconFilter size={14} />
                  <span>Filter</span>
                </button>
              </Form>
            </div>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!report}
              className="flex-1 sm:flex-none justify-center bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconFileSpreadsheet size={15} />
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPDFPreview}
              disabled={!report}
              className="flex-1 sm:flex-none justify-center bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconFileTypePdf size={15} />
              <span>PDF Preview</span>
            </button>

            <button
              type="button"
              onClick={handleNativePrint}
              disabled={!report}
              className="flex-1 sm:flex-none justify-center bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 cursor-pointer border-none"
            >
              <IconPrinter size={15} />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-20">
            <Spinner />
          </div>
        )}

        {/* Content */}
        {!loading && report && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-card border border-card-border rounded-xl p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-sub">
                      {card.label}
                    </span>
                    <span className={`p-1.5 rounded-lg ${card.bg} ${card.color}`}>
                      {card.icon}
                    </span>
                  </div>
                  <p className={`text-lg font-mono font-bold ${card.color} leading-none mb-1`}>
                    {card.value < 0 ? "-" : ""}Rs {fmt(Math.abs(card.value))}
                  </p>
                  {card.margin !== null && card.margin !== undefined && (
                    <div className="mt-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                        <span className="text-text-sub">Margin</span>
                        <span className={`font-bold ${card.color}`}>
                          {card.margin.toFixed(1)}%
                        </span>
                      </div>
                      <Progress
                        percent={Math.min(Math.abs(card.margin), 100)}
                        showInfo={false}
                        strokeColor={card.value >= 0 ? "#10b981" : "#f43f5e"}
                        trailColor="rgba(148, 163, 184, 0.15)"
                        size="small"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Operating Expense Breakdown */}
            {report.operatingExpenses.byCategory.length > 0 && (
              <div className="bg-card border border-card-border rounded-xl p-4 shadow-xs">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-sub block mb-3">
                  Operating Expense Category Breakdown
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {report.operatingExpenses.byCategory.map((cat) => {
                    const pct =
                      report.operatingExpenses.totalExpenses > 0
                        ? (cat.amount / report.operatingExpenses.totalExpenses) * 100
                        : 0;
                    return (
                      <div
                        key={cat.category}
                        className="bg-slate-50 p-2.5 rounded-lg border border-card-border"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-text-main truncate max-w-[180px]">
                            {cat.category}
                          </span>
                          <span className="font-mono font-bold text-text-main">
                            Rs {fmt(cat.amount)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <Progress
                              percent={pct}
                              showInfo={false}
                              strokeColor="#3b82f6"
                              trailColor="rgba(148, 163, 184, 0.2)"
                              size="small"
                            />
                          </div>
                          <span className="text-[10px] font-mono text-text-sub shrink-0">
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main Statement Table */}
            <div className="bg-card border border-card-border rounded-xl shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-card-border flex items-center justify-between bg-slate-50/70">
                <div>
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-text-sub block">
                    Statement of Operations
                  </span>
                  <span className="text-xs font-bold text-text-main">
                    Period: {getPeriodLabel()}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-200 text-slate-700">
                  LKR
                </span>
              </div>

              <div className="divide-y divide-card-border font-mono text-xs">
                {/* 1. REVENUE */}
                <div className="p-4 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub block font-mono">
                    1. Revenue & Income
                  </span>
                  <div className="flex justify-between pl-3 text-text-main">
                    <span>Gross Sales</span>
                    <span>Rs {fmt(report.revenue.grossSales)}</span>
                  </div>
                  <div className="flex justify-between pl-3 text-rose-600">
                    <span>Less: Promotional Discounts</span>
                    <span>- Rs {fmt(report.revenue.discounts)}</span>
                  </div>
                  <div className="flex justify-between pl-3 font-semibold text-text-main">
                    <span>Net Sales</span>
                    <span>Rs {fmt(report.revenue.netSales)}</span>
                  </div>
                  <div className="flex justify-between pl-3 text-text-sub">
                    <span>Shipping Income (Collected)</span>
                    <span>Rs {fmt(report.revenue.shippingIncome)}</span>
                  </div>
                  {report.revenue.otherIncome > 0 && (
                    <div className="flex justify-between pl-3 text-text-sub">
                      <span>Other Income</span>
                      <span>Rs {fmt(report.revenue.otherIncome)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-100 font-bold text-text-main mt-1">
                    <span>Total Operating Revenue</span>
                    <span>Rs {fmt(report.revenue.totalRevenue)}</span>
                  </div>
                </div>

                {/* 2. COGS */}
                <div className="p-4 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub block font-mono">
                    2. Cost of Goods Sold (COGS)
                  </span>
                  <div className="flex justify-between pl-3 text-text-main">
                    <span>Direct Product Cost</span>
                    <span>Rs {fmt(report.costOfGoodsSold.productCost)}</span>
                  </div>
                  {report.costOfGoodsSold.shippingCost > 0 && (
                    <div className="flex justify-between pl-3 text-text-sub">
                      <span>Shipping & Logistics Cost</span>
                      <span>Rs {fmt(report.costOfGoodsSold.shippingCost)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-2.5 rounded-lg bg-rose-50 text-rose-700 font-bold mt-1">
                    <span>Total Cost of Goods Sold</span>
                    <span>Rs {fmt(report.costOfGoodsSold.totalCOGS)}</span>
                  </div>
                </div>

                {/* GROSS PROFIT HIGHLIGHT */}
                <div className="p-4 bg-emerald-50/70">
                  <div className="flex justify-between items-center font-bold text-emerald-800 text-sm">
                    <span>GROSS PROFIT ({report.grossProfitMargin.toFixed(1)}% Margin)</span>
                    <span>Rs {fmt(report.grossProfit)}</span>
                  </div>
                </div>

                {/* 3. OPERATING EXPENSES */}
                <div className="p-4 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub block font-mono">
                    3. Operating Expenses
                  </span>
                  {report.operatingExpenses.byCategory.map((cat) => (
                    <div key={cat.category} className="flex justify-between pl-3 text-text-main">
                      <span>{cat.category}</span>
                      <span>Rs {fmt(cat.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between p-2.5 rounded-lg bg-purple-50 text-purple-700 font-bold mt-1">
                    <span>Total Operating Expenses</span>
                    <span>Rs {fmt(report.operatingExpenses.totalExpenses)}</span>
                  </div>
                </div>

                {/* OPERATING INCOME */}
                <div className="p-4">
                  <div className="flex justify-between items-center font-bold text-text-main text-xs p-2.5 rounded-lg bg-slate-100">
                    <span>Operating Income (EBIT)</span>
                    <span>Rs {fmt(report.operatingIncome)}</span>
                  </div>
                </div>

                {/* 4. NON-OPERATING EXPENSES */}
                <div className="p-4 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub block font-mono">
                    4. Non-Operating Expenses
                  </span>
                  <div className="flex justify-between pl-3 text-text-main">
                    <span>Transaction & Gateway Fees</span>
                    <span>Rs {fmt(report.otherExpenses.transactionFees)}</span>
                  </div>
                  {report.otherExpenses.otherFees > 0 && (
                    <div className="flex justify-between pl-3 text-text-sub">
                      <span>Other Miscellaneous Fees</span>
                      <span>Rs {fmt(report.otherExpenses.otherFees)}</span>
                    </div>
                  )}
                  <div className="flex justify-between p-2.5 rounded-lg bg-slate-100 font-bold text-text-main mt-1">
                    <span>Total Non-Operating Expenses</span>
                    <span>Rs {fmt(report.otherExpenses.totalOther)}</span>
                  </div>
                </div>

                {/* 5. NET PROFIT FINAL ROW */}
                <div className={`p-4 ${report.netProfit >= 0 ? "bg-slate-900 text-white" : "bg-rose-900 text-white"}`}>
                  <div className="flex justify-between items-center font-bold text-sm">
                    <span>NET PROFIT / LOSS ({report.netProfitMargin.toFixed(1)}% Net Margin)</span>
                    <span className="text-base">Rs {fmt(report.netProfit)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && !report && (
          <div className="bg-card border border-card-border rounded-2xl p-12 text-center text-text-sub">
            <IconMinus size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-xs font-semibold">
              Select a month range and click Filter to generate statement.
            </p>
          </div>
        )}
      </div>

      {/* Native Browser Print Layout */}
      {report && (
        <div
          id="printable-pnl-report"
          className="hidden print:block bg-white text-slate-900 font-sans w-full"
        >
          {/* Print Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-5">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt={companyConfig.name} className="h-9 w-auto object-contain" />
              <div>
                <h1 className="text-lg font-bold text-slate-900 m-0 leading-tight font-mono">
                  {companyConfig.name}
                </h1>
                <p className="text-[10px] text-slate-500 m-0">
                  {companyConfig.addressLine1} • {companyConfig.phone}
                </p>
              </div>
            </div>
            <div className="text-right font-mono">
              <h2 className="text-base font-bold uppercase text-slate-900 m-0">
                Profit & Loss Statement
              </h2>
              <p className="text-[11px] font-semibold text-slate-700 m-0 mt-0.5">
                Period: {getPeriodLabel()} ({report.period.from} to {report.period.to})
              </p>
              <p className="text-[10px] text-slate-500 m-0 mt-0.5">
                Generated: {formatGeneratedTimestamp()}
              </p>
            </div>
          </div>

          {/* Print Statement Table */}
          <table className="w-full text-xs font-mono border border-slate-300 border-collapse">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="py-2 px-3 text-left uppercase">Line Item</th>
                <th className="py-2 px-3 text-right uppercase">Amount (LKR)</th>
                <th className="py-2 px-3 text-right uppercase">% of Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr className="bg-slate-100 font-bold">
                <td colSpan={3} className="py-1.5 px-3 uppercase text-[10px]">
                  1. Revenue & Income
                </td>
              </tr>
              <tr>
                <td className="py-1.5 px-5">Gross Sales</td>
                <td className="py-1.5 px-3 text-right">Rs {fmt(report.revenue.grossSales)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.revenue.grossSales, report.revenue.totalRevenue)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-5">Less: Promotional Discounts</td>
                <td className="py-1.5 px-3 text-right">- Rs {fmt(report.revenue.discounts)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.revenue.discounts, report.revenue.totalRevenue)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-5 font-semibold">Net Sales</td>
                <td className="py-1.5 px-3 text-right font-semibold">Rs {fmt(report.revenue.netSales)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.revenue.netSales, report.revenue.totalRevenue)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-5">Shipping Income (Collected)</td>
                <td className="py-1.5 px-3 text-right">Rs {fmt(report.revenue.shippingIncome)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.revenue.shippingIncome, report.revenue.totalRevenue)}</td>
              </tr>
              {report.revenue.otherIncome > 0 && (
                <tr>
                  <td className="py-1.5 px-5">Other Income</td>
                  <td className="py-1.5 px-3 text-right">Rs {fmt(report.revenue.otherIncome)}</td>
                  <td className="py-1.5 px-3 text-right">{pctOf(report.revenue.otherIncome, report.revenue.totalRevenue)}</td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="py-2 px-3">Total Operating Revenue</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.revenue.totalRevenue)}</td>
                <td className="py-2 px-3 text-right">100.0%</td>
              </tr>

              <tr className="bg-slate-100 font-bold">
                <td colSpan={3} className="py-1.5 px-3 uppercase text-[10px]">
                  2. Cost of Goods Sold (COGS)
                </td>
              </tr>
              <tr>
                <td className="py-1.5 px-5">Direct Product Cost</td>
                <td className="py-1.5 px-3 text-right">Rs {fmt(report.costOfGoodsSold.productCost)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.costOfGoodsSold.productCost, report.revenue.totalRevenue)}</td>
              </tr>
              {report.costOfGoodsSold.shippingCost > 0 && (
                <tr>
                  <td className="py-1.5 px-5">Shipping & Logistics Cost</td>
                  <td className="py-1.5 px-3 text-right">Rs {fmt(report.costOfGoodsSold.shippingCost)}</td>
                  <td className="py-1.5 px-3 text-right">{pctOf(report.costOfGoodsSold.shippingCost, report.revenue.totalRevenue)}</td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="py-2 px-3">Total Cost of Goods Sold</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.costOfGoodsSold.totalCOGS)}</td>
                <td className="py-2 px-3 text-right">{pctOf(report.costOfGoodsSold.totalCOGS, report.revenue.totalRevenue)}</td>
              </tr>

              <tr className="bg-emerald-50 font-bold border-y-2 border-slate-400">
                <td className="py-2 px-3">GROSS PROFIT ({report.grossProfitMargin.toFixed(1)}% Margin)</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.grossProfit)}</td>
                <td className="py-2 px-3 text-right">{pctOf(report.grossProfit, report.revenue.totalRevenue)}</td>
              </tr>

              <tr className="bg-slate-100 font-bold">
                <td colSpan={3} className="py-1.5 px-3 uppercase text-[10px]">
                  3. Operating Expenses
                </td>
              </tr>
              {report.operatingExpenses.byCategory.length > 0 ? (
                report.operatingExpenses.byCategory.map((cat) => (
                  <tr key={cat.category}>
                    <td className="py-1.5 px-5">{cat.category}</td>
                    <td className="py-1.5 px-3 text-right">Rs {fmt(cat.amount)}</td>
                    <td className="py-1.5 px-3 text-right">{pctOf(cat.amount, report.revenue.totalRevenue)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-1.5 px-5 text-slate-500">No operating expenses recorded for period</td>
                  <td className="py-1.5 px-3 text-right">Rs 0.00</td>
                  <td className="py-1.5 px-3 text-right">0.0%</td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="py-2 px-3">Total Operating Expenses</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.operatingExpenses.totalExpenses)}</td>
                <td className="py-2 px-3 text-right">{pctOf(report.operatingExpenses.totalExpenses, report.revenue.totalRevenue)}</td>
              </tr>
              <tr className="bg-slate-100 font-bold">
                <td className="py-2 px-3">Operating Income (EBIT)</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.operatingIncome)}</td>
                <td className="py-2 px-3 text-right">{pctOf(report.operatingIncome, report.revenue.totalRevenue)}</td>
              </tr>

              <tr className="bg-slate-100 font-bold">
                <td colSpan={3} className="py-1.5 px-3 uppercase text-[10px]">
                  4. Non-Operating Expenses
                </td>
              </tr>
              <tr>
                <td className="py-1.5 px-5">Transaction & Gateway Fees</td>
                <td className="py-1.5 px-3 text-right">Rs {fmt(report.otherExpenses.transactionFees)}</td>
                <td className="py-1.5 px-3 text-right">{pctOf(report.otherExpenses.transactionFees, report.revenue.totalRevenue)}</td>
              </tr>
              {report.otherExpenses.otherFees > 0 && (
                <tr>
                  <td className="py-1.5 px-5">Other Miscellaneous Fees</td>
                  <td className="py-1.5 px-3 text-right">Rs {fmt(report.otherExpenses.otherFees)}</td>
                  <td className="py-1.5 px-3 text-right">{pctOf(report.otherExpenses.otherFees, report.revenue.totalRevenue)}</td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="py-2 px-3">Total Non-Operating Expenses</td>
                <td className="py-2 px-3 text-right">Rs {fmt(report.otherExpenses.totalOther)}</td>
                <td className="py-2 px-3 text-right">{pctOf(report.otherExpenses.totalOther, report.revenue.totalRevenue)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="bg-slate-900 text-white font-bold">
                <td className="py-2.5 px-3">
                  NET PROFIT / LOSS ({report.netProfitMargin.toFixed(1)}% Net Margin)
                </td>
                <td className="py-2.5 px-3 text-right">Rs {fmt(report.netProfit)}</td>
                <td className="py-2.5 px-3 text-right">{report.netProfitMargin.toFixed(1)}%</td>
              </tr>
            </tfoot>
          </table>

          <div className="mt-4 pt-2 border-t border-slate-200 flex justify-between text-[9px] text-slate-500 font-mono">
            <span>{companyConfig.name} ERP • {companyConfig.email}</span>
            <span>Confidential Financial Statement • All values in LKR</span>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      <ReportPDFPreviewModal
        open={previewOpen}
        onClose={handleClosePreview}
        title="Profit & Loss Statement"
        subtitle={getPeriodLabel()}
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
        onNativePrint={handleNativePrint}
      />
    </PageContainer>
  );
};

export default ProfitLossPage;
