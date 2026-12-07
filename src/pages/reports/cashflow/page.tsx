import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, syncUrlParams } from "@/lib/urlFilters";
import dayjs from "dayjs";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconPrinter,
  IconArrowUpRight,
  IconArrowDownRight,
  IconScale,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import { generateTableReportPDFPreview } from "@/lib/pdf/exportTableReportPDF";
import { exportReportWorkbook } from "@/lib/reports/exportReportExcel";
import { useReportPDFPreview } from "@/hooks/useReportPDFPreview";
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

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

const CashFlowPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CashFlowReport | null>(null);
  const {
    previewOpen,
    previewUrl,
    previewFilename,
    openPreview,
    closePreview,
  } = useReportPDFPreview("cashflow_statement.pdf");

  const handleGenerate = async (values?: {
    dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
  }) => {
    const range = values?.dateRange || form.getFieldValue("dateRange");
    if (!range?.[0] || !range?.[1]) {
      toast.error("Please select a date range");
      return;
    }
    const from = range[0].format("YYYY-MM-DD");
    const to = range[1].format("YYYY-MM-DD");
    syncUrlParams(setSearchParams, { page: null, size: null, from, to });

    setLoading(true);
    try {
      const res = await api.get<CashFlowReport>(
        "/api/v1/erp/reports/cashflow",
        {
          params: { from, to },
        },
      );
      setReport(res.data);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { error?: string } };
      };
      toast.error(
        err?.response?.data?.error || "Failed to load cash flow report",
      );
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
      handleGenerate({ dateRange: urlRange });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    exportReportWorkbook(
      [
        {
          name: "Summary & Methods",
          colWidths: [32, 20, 14],
          rows: [
            ["neverbe. ERP — Cash Flow Statement"],
            ["Period", `${report.period.from} to ${report.period.to}`],
            [],
            ["Metric", "Amount (LKR)", ""],
            ["Sales Inflow", round2(report.summary.salesInflow), ""],
            ["Other Income", round2(report.summary.otherInflow), ""],
            ["Total Inflow", round2(report.summary.totalInflow), ""],
            ["Operating Expenses", round2(report.summary.expenseOutflow), ""],
            ["Supplier Payments", round2(report.summary.supplierOutflow), ""],
            ["Refunds", round2(report.summary.refundOutflow), ""],
            ["Total Outflow", round2(report.summary.totalOutflow), ""],
            ["Net Cash Flow", round2(report.summary.netCashFlow), ""],
            [],
            ["Payment Method", "Amount (LKR)", "Orders"],
            ...report.byMethod.map((m) => [m.method, round2(m.amount), m.count]),
          ],
        },
        {
          name: "Daily Cash Flow",
          colWidths: [14, 18, 18, 18],
          rows: [
            ["Daily Cash Flow", `${report.period.from} to ${report.period.to}`],
            [],
            ["Date", "Inflow (LKR)", "Outflow (LKR)", "Net (LKR)"],
            ...report.daily.map((d) => [
              d.date,
              round2(d.inflow),
              round2(d.outflow),
              round2(d.net),
            ]),
            [
              "TOTAL",
              round2(report.summary.totalInflow),
              round2(report.summary.totalOutflow),
              round2(report.summary.netCashFlow),
            ],
          ],
        },
      ],
      `cashflow_${report.period.from}_${report.period.to}.xlsx`,
    );
  };

  const handleOpenPDFPreview = () => {
    if (!report) return;
    const periodLabel = `${report.period.from} to ${report.period.to}`;
    void openPreview("Cash Flow", () =>
      generateTableReportPDFPreview({
        title: "Cash Flow Statement",
        subtitle: periodLabel,
        filename: `cashflow_${report.period.from}_${report.period.to}.pdf`,
        metaItems: [
          { label: "Period", value: periodLabel },
          { label: "Days", value: String(report.daily.length) },
          { label: "Methods", value: String(report.byMethod.length) },
        ],
        kpis: [
          {
            label: "Total Inflow",
            value: `Rs ${fmt(report.summary.totalInflow)}`,
            sub: `Sales ${fmt(report.summary.salesInflow)} · Other ${fmt(report.summary.otherInflow)}`,
            tone: "positive",
          },
          {
            label: "Total Outflow",
            value: `Rs ${fmt(report.summary.totalOutflow)}`,
            sub: `Exp ${fmt(report.summary.expenseOutflow)} · Sup ${fmt(report.summary.supplierOutflow)} · Ref ${fmt(report.summary.refundOutflow)}`,
            tone: "negative",
          },
          {
            label: "Net Cash Flow",
            value: `Rs ${fmt(report.summary.netCashFlow)}`,
            tone:
              report.summary.netCashFlow >= 0 ? "positive" : "negative",
          },
        ],
        summarySections:
          report.byMethod.length > 0
            ? [
                {
                  title: "Sales Inflow by Payment Method",
                  columns: [
                    { key: "method", label: "Payment Method", width: "50%" },
                    {
                      key: "count",
                      label: "Orders",
                      width: "20%",
                      align: "right",
                    },
                    {
                      key: "amount",
                      label: "Amount (LKR)",
                      width: "30%",
                      align: "right",
                    },
                  ],
                  rows: report.byMethod.map((m) => ({
                    method: { value: m.method, tone: "bold" },
                    count: String(m.count),
                    amount: { value: fmt(m.amount), tone: "bold" },
                  })),
                },
              ]
            : [],
        tableTitle: "Daily Cash Flow Ledger (LKR)",
        columns: [
          { key: "date", label: "Date", width: "25%" },
          {
            key: "inflow",
            label: "Inflow (LKR)",
            width: "25%",
            align: "right",
          },
          {
            key: "outflow",
            label: "Outflow (LKR)",
            width: "25%",
            align: "right",
          },
          { key: "net", label: "Net (LKR)", width: "25%", align: "right" },
        ],
        rows: report.daily.map((d) => ({
          date: { value: d.date, tone: "bold" },
          inflow: { value: fmt(d.inflow), tone: "positive" },
          outflow: { value: fmt(d.outflow), tone: "negative" },
          net: {
            value: fmt(d.net),
            tone: d.net >= 0 ? "positive" : "negative",
          },
        })),
        totalsRow: {
          date: "TOTAL",
          inflow: fmt(report.summary.totalInflow),
          outflow: fmt(report.summary.totalOutflow),
          net: fmt(report.summary.netCashFlow),
        },
      }),
    );
  };

  const dailyColumns: ColumnsType<CashFlowDailyRow> = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (d: string) => (
        <span className="font-mono text-xs font-semibold">{d}</span>
      ),
    },
    {
      title: "Inflow (LKR)",
      dataIndex: "inflow",
      key: "inflow",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs text-emerald-700 font-semibold">
          {fmt(v)}
        </span>
      ),
    },
    {
      title: "Outflow (LKR)",
      dataIndex: "outflow",
      key: "outflow",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs text-rose-600 font-semibold">
          {fmt(v)}
        </span>
      ),
    },
    {
      title: "Net (LKR)",
      dataIndex: "net",
      key: "net",
      align: "right",
      render: (v: number) => (
        <span
          className={`font-mono text-xs font-bold ${v >= 0 ? "text-slate-900" : "text-rose-600"}`}
        >
          {fmt(v)}
        </span>
      ),
    },
  ];

  return (
    <PageContainer title="Cash Flow Statement">
      <div className="w-full space-y-5">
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
                className="rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white border-none"
              >
                Excel
              </Button>
              <Button
                icon={<IconFileTypePdf size={15} />}
                onClick={handleOpenPDFPreview}
                className="rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white border-none"
              >
                PDF Preview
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
                  Sales: {fmt(report.summary.salesInflow)} · Other:{" "}
                  {fmt(report.summary.otherInflow)}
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
                  Expenses: {fmt(report.summary.expenseOutflow)} · Suppliers:{" "}
                  {fmt(report.summary.supplierOutflow)} · Refunds:{" "}
                  {fmt(report.summary.refundOutflow)}
                </div>
              </div>

              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between text-xs text-text-sub font-mono">
                  <span>Net Cash Flow</span>
                  <IconScale size={16} className="text-slate-700" />
                </div>
                <div
                  className={`text-lg sm:text-xl font-bold font-mono ${report.summary.netCashFlow >= 0 ? "text-slate-900" : "text-rose-600"}`}
                >
                  Rs. {fmt(report.summary.netCashFlow)}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  {report.period.from} to {report.period.to} ·{" "}
                  {report.daily.length} days
                </div>
              </div>
            </div>

            {report.byMethod.length > 0 && (
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-sub font-mono m-0">
                  Sales Inflow by Payment Method
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {report.byMethod.map((m) => (
                    <div
                      key={m.method}
                      className="p-3 rounded-xl bg-slate-50 border border-card-border"
                    >
                      <div className="text-xs font-semibold text-text-main truncate">
                        {m.method}
                      </div>
                      <div className="text-sm font-bold font-mono text-text-main mt-1">
                        Rs. {fmt(m.amount)}
                      </div>
                      <div className="text-[10px] text-text-sub font-mono">
                        {m.count} orders
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
              <Table
                columns={dailyColumns}
                dataSource={report.daily}
                rowKey="date"
                loading={loading}
                scroll={{ x: "max-content" }}
                pagination={false}
                summary={() => (
                  <Table.Summary.Row className="bg-slate-50 font-bold font-mono text-xs">
                    <Table.Summary.Cell index={0}>
                      TOTAL ({report.daily.length} days)
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <span className="text-emerald-700">
                        {fmt(report.summary.totalInflow)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <span className="text-rose-600">
                        {fmt(report.summary.totalOutflow)}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      {fmt(report.summary.netCashFlow)}
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />
            </div>
          </div>
        )}
      </div>

      <ReportPDFPreviewModal
        open={previewOpen}
        onClose={closePreview}
        title="Cash Flow Statement"
        subtitle={
          report ? `${report.period.from} to ${report.period.to}` : undefined
        }
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
      />
    </PageContainer>
  );
};

export default CashFlowPage;
