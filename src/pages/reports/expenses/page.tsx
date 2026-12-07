import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Input, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlDateRange, getUrlInt, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import * as XLSX from "xlsx";
import dayjs from "dayjs";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconPrinter,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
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

const ExpenseReportPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ExpenseReport | null>(null);
  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 25),
  });

  const handleGenerate = async (
    values?: {
      dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
      category?: string;
    },
    preservePage = false,
  ) => {
    const vals = values || form.getFieldsValue();
    const range = vals.dateRange;
    if (!range?.[0] || !range?.[1]) {
      toast.error("Please select a date range");
      return;
    }
    const from = range[0].format("YYYY-MM-DD");
    const to = range[1].format("YYYY-MM-DD");
    const nextPage = preservePage ? pagination.current : 1;
    syncUrlParams(
      setSearchParams,
      {
        page: nextPage,
        size: pagination.pageSize,
        from,
        to,
        category: vals.category ? String(vals.category).trim() : "",
      },
      { size: 25 },
    );
    if (!preservePage) {
      setPagination((prev) => ({ ...prev, current: 1 }));
    }

    setLoading(true);
    try {
      const res = await api.get<ExpenseReport>("/api/v1/erp/reports/expenses", {
        params: {
          from: range[0].format("YYYY-MM-DD"),
          to: range[1].format("YYYY-MM-DD"),
          category: vals.category || "",
        },
      });
      setReport(res.data);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to load expense report");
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
      handleGenerate(
        {
          dateRange: urlRange || [dayjs().startOf("month"), dayjs()],
          category: urlCategory,
        },
        true,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ["neverbe. ERP — Expense Breakdown Report"],
      ["Period", `${report.period.from} to ${report.period.to}`],
      [],
      ["Ref", "Date", "Category", "Description", "Type", "Amount (LKR)"],
      ...report.items.map((i) => [i.ref, i.date, i.category, i.description, i.type, i.amount]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    XLSX.writeFile(wb, `expenses_${report.period.from}_${report.period.to}.xlsx`);
  };

  const columns: ColumnsType<ExpenseReportItem> = [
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
      render: (v: string) => <span className="text-xs text-text-sub">{v || "—"}</span>,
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
      render: (v: number) => <span className="font-mono text-xs font-bold">{fmt(v)}</span>,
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
              <Button icon={<IconFileSpreadsheet size={15} />} onClick={handleExportExcel} className="rounded-xl text-xs font-semibold">
                Excel
              </Button>
              <Button icon={<IconPrinter size={15} />} onClick={() => window.print()} className="rounded-xl text-xs font-semibold">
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
              <Input placeholder="Category (optional)" className="h-10 rounded-xl" allowClear />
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Total Expenses</div>
                <div className="text-lg font-bold font-mono text-rose-600 mt-1">
                  Rs. {fmt(report.summary.totalExpenses)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Other Income</div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-1">
                  Rs. {fmt(report.summary.totalIncome)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Entries</div>
                <div className="text-lg font-bold font-mono mt-1">{report.summary.count}</div>
              </div>
            </div>

            {report.byCategory.length > 0 && (
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-sub font-mono m-0">
                  By Category
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {report.byCategory.map((c) => (
                    <div key={c.category} className="p-3 rounded-xl bg-slate-50 border border-card-border">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{c.category}</span>
                        <span className="text-[10px] font-mono text-text-sub">{c.share}%</span>
                      </div>
                      <div className="text-sm font-bold font-mono mt-1">Rs. {fmt(c.amount)}</div>
                      <div className="text-[10px] text-text-sub font-mono">{c.count} entries</div>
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
                pagination={{
                  current: pagination.current,
                  pageSize: pagination.pageSize,
                  showSizeChanger: true,
                  onChange: (page, size) => {
                    const nextSize = size || pagination.pageSize;
                    setPagination({ current: page, pageSize: nextSize });
                    syncUrlParams(setSearchParams, { page, size: nextSize }, { size: 25 });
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

export default ExpenseReportPage;
