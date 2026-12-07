import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Input, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import dayjs from "dayjs";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconPrinter,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import { generateTableReportPDFPreview } from "@/lib/pdf/exportTableReportPDF";
import { exportReportWorkbook } from "@/lib/reports/exportReportExcel";
import { useReportPDFPreview } from "@/hooks/useReportPDFPreview";
import toast from "react-hot-toast";

interface ExpenseCategoryRow {
  category: string;
  amount: number;
  count: number;
  share: number;
}

interface ExpenseReportItem {
  ref: string;
  date: string;
  category: string;
  description: string;
  type: string;
  amount: number;
}

interface ExpenseReport {
  period: { from: string; to: string };
  summary: {
    totalExpenses: number;
    totalIncome: number;
    netExpense: number;
    count: number;
  };
  byCategory: ExpenseCategoryRow[];
  items: ExpenseReportItem[];
}

const fmt = (v: number) =>
  (v || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

const ExpenseReportPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ExpenseReport | null>(null);
  const {
    previewOpen,
    previewUrl,
    previewFilename,
    openPreview,
    closePreview,
  } = useReportPDFPreview("expenses_report.pdf");

  const handleGenerate = async (values?: {
    dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
    category?: string;
  }) => {
    const vals = values || form.getFieldsValue();
    const range = vals.dateRange;
    if (!range?.[0] || !range?.[1]) {
      toast.error("Please select a date range");
      return;
    }
    const from = range[0].format("YYYY-MM-DD");
    const to = range[1].format("YYYY-MM-DD");
    const category = vals.category ? String(vals.category).trim() : "";
    syncUrlParams(setSearchParams, {
      page: null,
      size: null,
      from,
      to,
      category,
    });

    setLoading(true);
    try {
      const res = await api.get<ExpenseReport>("/api/v1/erp/reports/expenses", {
        params: { from, to, category },
      });
      setReport(res.data);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { error?: string } };
      };
      toast.error(
        err?.response?.data?.error || "Failed to load expense report",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlRange = getUrlDateRange(searchParams, "from", "to");
    const urlCategory = getUrlString(searchParams, "category", "");
    form.setFieldsValue({
      dateRange: urlRange || [dayjs().startOf("month"), dayjs()],
      category: urlCategory,
    });
    if (urlRange || urlCategory) {
      handleGenerate({
        dateRange: urlRange || [dayjs().startOf("month"), dayjs()],
        category: urlCategory,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    exportReportWorkbook(
      [
        {
          name: "Summary & Categories",
          colWidths: [28, 18, 12, 12],
          rows: [
            ["neverbe. ERP — Expense Breakdown Report"],
            ["Period", `${report.period.from} to ${report.period.to}`],
            [],
            ["Summary", "Amount (LKR)", "", ""],
            ["Total Expenses", round2(report.summary.totalExpenses), "", ""],
            ["Other Income", round2(report.summary.totalIncome), "", ""],
            ["Net Expense", round2(report.summary.netExpense), "", ""],
            ["Total Entries", report.summary.count, "", ""],
            [],
            ["Category", "Amount (LKR)", "Entries", "Share %"],
            ...report.byCategory.map((c) => [
              c.category,
              round2(c.amount),
              c.count,
              c.share,
            ]),
          ],
        },
        {
          name: "Expense Ledger",
          colWidths: [14, 14, 22, 40, 12, 16],
          rows: [
            [
              "Expense Ledger",
              `${report.period.from} to ${report.period.to}`,
            ],
            [],
            ["Ref", "Date", "Category", "Description", "Type", "Amount (LKR)"],
            ...report.items.map((i) => [
              i.ref,
              i.date,
              i.category,
              i.description,
              i.type,
              round2(i.amount),
            ]),
            [
              "TOTAL NET",
              "",
              "",
              `${report.items.length} entries`,
              "",
              round2(report.summary.netExpense),
            ],
          ],
        },
      ],
      `expenses_${report.period.from}_${report.period.to}.xlsx`,
    );
  };

  const handleOpenPDFPreview = () => {
    if (!report) return;
    const periodLabel = `${report.period.from} to ${report.period.to}`;
    void openPreview("Expense Breakdown", () =>
      generateTableReportPDFPreview({
        title: "Expense Breakdown",
        subtitle: periodLabel,
        filename: `expenses_${report.period.from}_${report.period.to}.pdf`,
        metaItems: [
          { label: "Period", value: periodLabel },
          { label: "Entries", value: String(report.items.length) },
          { label: "Categories", value: String(report.byCategory.length) },
        ],
        kpis: [
          {
            label: "Total Expenses",
            value: `Rs ${fmt(report.summary.totalExpenses)}`,
            tone: "negative",
          },
          {
            label: "Other Income",
            value: `Rs ${fmt(report.summary.totalIncome)}`,
            tone: "positive",
          },
          {
            label: "Net Expense",
            value: `Rs ${fmt(report.summary.netExpense)}`,
          },
          {
            label: "Entries",
            value: String(report.summary.count),
          },
        ],
        summarySections:
          report.byCategory.length > 0
            ? [
                {
                  title: "Expenses by Category",
                  columns: [
                    { key: "category", label: "Category", width: "44%" },
                    {
                      key: "count",
                      label: "Entries",
                      width: "16%",
                      align: "right",
                    },
                    {
                      key: "share",
                      label: "Share %",
                      width: "16%",
                      align: "right",
                    },
                    {
                      key: "amount",
                      label: "Amount (LKR)",
                      width: "24%",
                      align: "right",
                    },
                  ],
                  rows: report.byCategory.map((c) => ({
                    category: { value: c.category, tone: "bold" },
                    count: String(c.count),
                    share: `${c.share}%`,
                    amount: { value: fmt(c.amount), tone: "bold" },
                  })),
                },
              ]
            : [],
        tableTitle: "Itemized Expense Ledger (LKR)",
        columns: [
          { key: "ref", label: "Ref", width: "12%" },
          { key: "date", label: "Date", width: "13%" },
          { key: "category", label: "Category", width: "18%" },
          { key: "description", label: "Description", width: "31%" },
          { key: "type", label: "Type", width: "10%" },
          { key: "amount", label: "Amount", width: "16%", align: "right" },
        ],
        rows: report.items.map((i) => ({
          ref: i.ref,
          date: i.date,
          category: { value: i.category, tone: "bold" },
          description: i.description || "—",
          type: i.type,
          amount: {
            value: fmt(i.amount),
            tone: i.type?.toLowerCase() === "income" ? "positive" : "negative",
          },
        })),
        totalsRow: {
          ref: "TOTAL",
          date: "",
          category: `${report.items.length} entries`,
          description: `Expenses: Rs ${fmt(report.summary.totalExpenses)} · Income: Rs ${fmt(report.summary.totalIncome)}`,
          type: "",
          amount: fmt(report.summary.netExpense),
        },
      }),
    );
  };

  const columns: ColumnsType<ExpenseReportItem> = [
    {
      title: "Ref",
      dataIndex: "ref",
      key: "ref",
      render: (v: string) => (
        <span className="font-mono text-xs text-text-sub">{v}</span>
      ),
    },
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (v: string) => <span className="font-mono text-xs">{v}</span>,
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      render: (v: string) => <span className="text-xs font-semibold">{v}</span>,
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      render: (v: string) => (
        <span className="text-xs text-text-sub">{v || "—"}</span>
      ),
    },
    {
      title: "Type",
      dataIndex: "type",
      key: "type",
      render: (v: string) => (
        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {v}
        </span>
      ),
    },
    {
      title: "Amount (LKR)",
      dataIndex: "amount",
      key: "amount",
      align: "right",
      render: (v: number, r) => (
        <span
          className={`font-mono text-xs font-bold ${
            r.type?.toLowerCase() === "income"
              ? "text-emerald-700"
              : "text-rose-600"
          }`}
        >
          {fmt(v)}
        </span>
      ),
    },
  ];

  return (
    <PageContainer title="Expense Breakdown">
      <div className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-slate-900 rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Expense Breakdown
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
            <Form.Item name="dateRange" className="!mb-0 sm:w-64">
              <DatePicker.RangePicker className="w-full h-10 rounded-xl" />
            </Form.Item>
            <Form.Item name="category" className="!mb-0 sm:w-52">
              <Input
                placeholder="Category (optional)"
                className="h-10 rounded-xl"
                allowClear
              />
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
            <Empty description="Select a date range and click Generate to view expenses." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Total Expenses
                </div>
                <div className="text-lg font-bold font-mono text-rose-600 mt-1">
                  Rs. {fmt(report.summary.totalExpenses)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Other Income
                </div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-1">
                  Rs. {fmt(report.summary.totalIncome)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Net Expense
                </div>
                <div className="text-lg font-bold font-mono mt-1">
                  Rs. {fmt(report.summary.netExpense)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Entries</div>
                <div className="text-lg font-bold font-mono mt-1">
                  {report.summary.count}
                </div>
              </div>
            </div>

            {report.byCategory.length > 0 && (
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-sub font-mono m-0">
                  By Category
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {report.byCategory.map((c) => (
                    <div
                      key={c.category}
                      className="p-3 rounded-xl bg-slate-50 border border-card-border"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">
                          {c.category}
                        </span>
                        <span className="text-[10px] font-mono text-text-sub">
                          {c.share}%
                        </span>
                      </div>
                      <div className="text-sm font-bold font-mono mt-1">
                        Rs. {fmt(c.amount)}
                      </div>
                      <div className="text-[10px] text-text-sub font-mono">
                        {c.count} entries
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
              <Table
                columns={columns}
                dataSource={report.items}
                rowKey="ref"
                loading={loading}
                scroll={{ x: "max-content" }}
                pagination={false}
                summary={() => (
                  <Table.Summary.Row className="bg-slate-50 font-bold font-mono text-xs">
                    <Table.Summary.Cell index={0} colSpan={5}>
                      TOTAL NET ({report.items.length} entries)
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      Rs. {fmt(report.summary.netExpense)}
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
        title="Expense Breakdown"
        subtitle={
          report ? `${report.period.from} to ${report.period.to}` : undefined
        }
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
      />
    </PageContainer>
  );
};

export default ExpenseReportPage;
