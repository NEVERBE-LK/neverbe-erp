import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, getUrlInt, syncUrlParams } from "@/lib/urlFilters";
import * as XLSX from "xlsx";
import dayjs from "dayjs";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconPrinter,
  IconArrowUpRight,
  IconArrowDownRight,
  IconScale,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import toast from "react-hot-toast";

interface CashFlowMethodRow {
  method: string;
  amount: number;
  count: number;
}

interface CashFlowDailyRow {
  date: string;
  inflow: number;
  outflow: number;
  net: number;
}

interface CashFlowReport {
  period: { from: string; to: string };
  summary: {
    totalInflow: number;
    totalOutflow: number;
    netCashFlow: number;
    salesInflow: number;
    otherInflow: number;
    expenseOutflow: number;
    supplierOutflow: number;
    refundOutflow: number;
  };
  byMethod: CashFlowMethodRow[];
  daily: CashFlowDailyRow[];
}

const fmt = (v: number) =>
  (v || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const CashFlowPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CashFlowReport | null>(null);
  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 20),
  });

  const handleGenerate = async (
    values?: { dateRange?: [dayjs.Dayjs, dayjs.Dayjs] },
    preservePage = false,
  ) => {
    const range = values?.dateRange || form.getFieldValue("dateRange");
    if (!range?.[0] || !range?.[1]) {
      toast.error("Please select a date range");
      return;
    }
    const from = range[0].format("YYYY-MM-DD");
    const to = range[1].format("YYYY-MM-DD");
    const nextPage = preservePage ? pagination.current : 1;
    syncUrlParams(setSearchParams, { page: nextPage, size: pagination.pageSize, from, to }, { size: 20 });
    if (!preservePage) {
      setPagination((prev) => ({ ...prev, current: 1 }));
    }

    setLoading(true);
    try {
      const res = await api.get<CashFlowReport>("/api/v1/erp/reports/cashflow", {
        params: { from, to },
      });
      setReport(res.data);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to load cash flow report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlRange = getUrlDateRange(searchParams, "from", "to");
    form.setFieldsValue({
      dateRange: urlRange || [dayjs().subtract(30, "day"), dayjs()],
    });
    if (urlRange) {
      handleGenerate({ dateRange: urlRange }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ["neverbe. ERP — Cash Flow Statement"],
      ["Period", `${report.period.from} to ${report.period.to}`],
      [],
      ["Metric", "Amount (LKR)"],
      ["Sales Inflow", report.summary.salesInflow],
      ["Other Income", report.summary.otherInflow],
      ["Total Inflow", report.summary.totalInflow],
      ["Operating Expenses", report.summary.expenseOutflow],
      ["Supplier Payments", report.summary.supplierOutflow],
      ["Refunds", report.summary.refundOutflow],
      ["Total Outflow", report.summary.totalOutflow],
      ["Net Cash Flow", report.summary.netCashFlow],
      [],
      ["Date", "Inflow (LKR)", "Outflow (LKR)", "Net (LKR)"],
      ...report.daily.map((d) => [d.date, d.inflow, d.outflow, d.net]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cash Flow");
    XLSX.writeFile(wb, `cashflow_${report.period.from}_${report.period.to}.xlsx`);
  };

  const dailyColumns: ColumnsType<CashFlowDailyRow> = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (d: string) => <span className="font-mono text-xs font-semibold">{d}</span>,
    },
    {
      title: "Inflow (LKR)",
      dataIndex: "inflow",
      key: "inflow",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs text-emerald-700 font-semibold">{fmt(v)}</span>,
    },
    {
      title: "Outflow (LKR)",
      dataIndex: "outflow",
      key: "outflow",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs text-rose-600 font-semibold">{fmt(v)}</span>,
    },
    {
      title: "Net (LKR)",
      dataIndex: "net",
      key: "net",
      align: "right",
      render: (v: number) => (
        <span className={`font-mono text-xs font-bold ${v >= 0 ? "text-slate-900" : "text-rose-600"}`}>
          {fmt(v)}
        </span>
      ),
    },
  ];

  return (
    <PageContainer title="Cash Flow Statement">
      <div className="w-full space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-slate-900 rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Cash Flow Statement
            </h2>
          </div>
          {report && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                icon={<IconFileSpreadsheet size={15} />}
                onClick={handleExportExcel}
                className="rounded-xl text-xs font-semibold"
              >
                Excel
              </Button>
              <Button
                icon={<IconPrinter size={15} />}
                onClick={() => window.print()}
                className="rounded-xl text-xs font-semibold"
              >
                Print
              </Button>
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <div className="bg-card border border-card-border rounded-2xl p-3 sm:p-4 shadow-xs print:hidden">
          <Form
            form={form}
            onFinish={handleGenerate}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <Form.Item name="dateRange" className="!mb-0 flex-1 sm:max-w-xs">
              <DatePicker.RangePicker className="w-full h-10 rounded-xl" />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<IconFilter size={15} />}
              className="h-10 px-5 rounded-xl text-xs font-bold"
            >
              Generate
            </Button>
          </Form>
        </div>

        {!report ? (
          <div className="bg-card border border-card-border rounded-2xl p-10 text-center">
            <Empty description="Select a date range and click Generate to load the cash flow statement." />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-text-sub font-mono">
                  <span>Total Inflow</span>
                  <IconArrowUpRight size={16} className="text-emerald-600" />
                </div>
                <div className="text-lg sm:text-xl font-bold font-mono text-emerald-700">
                  Rs. {fmt(report.summary.totalInflow)}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  Sales: {fmt(report.summary.salesInflow)} · Other: {fmt(report.summary.otherInflow)}
                </div>
              </div>

              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-text-sub font-mono">
                  <span>Total Outflow</span>
                  <IconArrowDownRight size={16} className="text-rose-600" />
                </div>
                <div className="text-lg sm:text-xl font-bold font-mono text-rose-600">
                  Rs. {fmt(report.summary.totalOutflow)}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  Expenses: {fmt(report.summary.expenseOutflow)} · Suppliers: {fmt(report.summary.supplierOutflow)} · Refunds: {fmt(report.summary.refundOutflow)}
                </div>
              </div>

              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-text-sub font-mono">
                  <span>Net Cash Flow</span>
                  <IconScale size={16} className="text-slate-700" />
                </div>
                <div className={`text-lg sm:text-xl font-bold font-mono ${report.summary.netCashFlow >= 0 ? "text-slate-900" : "text-rose-600"}`}>
                  Rs. {fmt(report.summary.netCashFlow)}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  {report.period.from} to {report.period.to}
                </div>
              </div>
            </div>

            {/* Inflows by Payment Method */}
            {report.byMethod.length > 0 && (
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-sub font-mono m-0">
                  Sales Inflow by Payment Method
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {report.byMethod.map((m) => (
                    <div key={m.method} className="p-3 rounded-xl bg-slate-50 border border-card-border">
                      <div className="text-xs font-semibold text-text-main truncate">{m.method}</div>
                      <div className="text-sm font-bold font-mono text-text-main mt-1">Rs. {fmt(m.amount)}</div>
                      <div className="text-[10px] text-text-sub font-mono">{m.count} orders</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Daily Table */}
            <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
              <Table
                columns={dailyColumns}
                dataSource={report.daily}
                rowKey="date"
                loading={loading}
                scroll={{ x: "max-content" }}
                pagination={{
                  current: pagination.current,
                  pageSize: pagination.pageSize,
                  showSizeChanger: true,
                  onChange: (page, size) => {
                    const nextSize = size || pagination.pageSize;
                    setPagination({ current: page, pageSize: nextSize });
                    syncUrlParams(setSearchParams, { page, size: nextSize }, { size: 20 });
                  },
                }}
              />
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
};

export default CashFlowPage;
