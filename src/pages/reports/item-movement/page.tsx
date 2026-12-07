import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Input, Select, Empty } from "antd";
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
  IconSearch,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import toast from "react-hot-toast";

interface ItemMovementRow {
  productRef: string;
  productName: string;
  variantRef: string;
  variantName: string;
  size: string;
  soldQty: number;
  receivedQty: number;
  returnedQty: number;
  adjustedQty: number;
  netMovement: number;
  currentStock: number;
}

interface ItemMovementReport {
  period: { from: string; to: string };
  summary: {
    totalItems: number;
    totalSold: number;
    totalReceived: number;
    totalReturned: number;
    totalAdjusted: number;
    totalOnHand: number;
  };
  items: ItemMovementRow[];
}

interface StockOption {
  id: string;
  name: string;
}

const ItemMovementPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ItemMovementReport | null>(null);
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 25),
  });

  const handleGenerate = async (
    values?: {
      dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
      stockId?: string;
      search?: string;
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
        stockId: vals.stockId || "",
        search: vals.search ? String(vals.search).trim() : "",
      },
      { size: 25 },
    );
    if (!preservePage) {
      setPagination((prev) => ({ ...prev, current: 1 }));
    }

    setLoading(true);
    try {
      const res = await api.get<ItemMovementReport>("/api/v1/erp/reports/item-movement", {
        params: {
          from: range[0].format("YYYY-MM-DD"),
          to: range[1].format("YYYY-MM-DD"),
          stockId: vals.stockId || "",
          search: vals.search || "",
        },
      });
      setReport(res.data);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to load item movement report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlRange = getUrlDateRange(searchParams, "from", "to");
    const urlStockId = getUrlString(searchParams, "stockId", "");
    const urlSearch = getUrlString(searchParams, "search", "");
    form.setFieldsValue({
      dateRange: urlRange || [dayjs().subtract(30, "day"), dayjs()],
      stockId: urlStockId,
      search: urlSearch,
    });
    api
      .get("/api/v1/erp/master/stocks/dropdown")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setStocks(res.data);
        }
      })
      .catch(() => {});
    if (urlRange || urlStockId || urlSearch) {
      handleGenerate(
        {
          dateRange: urlRange || [dayjs().subtract(30, "day"), dayjs()],
          stockId: urlStockId,
          search: urlSearch,
        },
        true,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ["neverbe. ERP — Item Movement Report"],
      ["Period", `${report.period.from} to ${report.period.to}`],
      [],
      ["Product Ref", "Product", "Variant", "Size", "Sold", "Received (GRN)", "Returned", "Adjusted", "Net Movement", "On Hand"],
      ...report.items.map((i) => [
        i.productRef,
        i.productName,
        i.variantName,
        i.size,
        i.soldQty,
        i.receivedQty,
        i.returnedQty,
        i.adjustedQty,
        i.netMovement,
        i.currentStock,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Item Movement");
    XLSX.writeFile(wb, `item_movement_${report.period.from}_${report.period.to}.xlsx`);
  };

  const columns: ColumnsType<ItemMovementRow> = [
    {
      title: "Item",
      key: "item",
      render: (_, r) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-text-main">{r.productName || r.productRef}</div>
          <div className="text-[11px] text-text-sub font-mono">
            {r.variantName || r.variantRef} {r.size ? `· ${r.size}` : ""}
          </div>
        </div>
      ),
    },
    {
      title: "Sold",
      dataIndex: "soldQty",
      key: "soldQty",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs text-rose-600 font-semibold">{v}</span>,
    },
    {
      title: "Received",
      dataIndex: "receivedQty",
      key: "receivedQty",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs text-emerald-700 font-semibold">{v}</span>,
    },
    {
      title: "Returned",
      dataIndex: "returnedQty",
      key: "returnedQty",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs">{v}</span>,
    },
    {
      title: "Adjusted",
      dataIndex: "adjustedQty",
      key: "adjustedQty",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs">{v > 0 ? `+${v}` : v}</span>,
    },
    {
      title: "Net",
      dataIndex: "netMovement",
      key: "netMovement",
      align: "right",
      render: (v: number) => (
        <span className={`font-mono text-xs font-bold ${v >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
          {v > 0 ? `+${v}` : v}
        </span>
      ),
    },
    {
      title: "On Hand",
      dataIndex: "currentStock",
      key: "currentStock",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs font-bold text-text-main">{v}</span>,
    },
  ];

  return (
    <PageContainer title="Item Movement">
      <div className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-slate-900 rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Item Movement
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
            className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5"
          >
            <Form.Item name="dateRange" className="!mb-0 lg:w-64">
              <DatePicker.RangePicker className="w-full h-10 rounded-xl" />
            </Form.Item>
            <Form.Item name="stockId" className="!mb-0 lg:w-48">
              <Select
                placeholder="All Locations"
                className="w-full h-10"
                allowClear
                options={[
                  { label: "All Locations", value: "" },
                  ...stocks.map((s) => ({ label: s.name, value: s.id })),
                ]}
              />
            </Form.Item>
            <Form.Item name="search" className="!mb-0 lg:flex-1 lg:min-w-[200px]">
              <Input
                placeholder="Search product or SKU..."
                prefix={<IconSearch size={15} className="text-text-sub" />}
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
            <Empty description="Select filters and click Generate to view item movement." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">Items Moved</div>
                <div className="text-lg font-bold font-mono mt-0.5">{report.summary.totalItems}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">Total Sold</div>
                <div className="text-lg font-bold font-mono text-rose-600 mt-0.5">{report.summary.totalSold}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">Received (GRN)</div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">{report.summary.totalReceived}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">Returned</div>
                <div className="text-lg font-bold font-mono mt-0.5">{report.summary.totalReturned}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-text-sub font-mono">Adjusted</div>
                <div className="text-lg font-bold font-mono mt-0.5">
                  {report.summary.totalAdjusted > 0 ? `+${report.summary.totalAdjusted}` : report.summary.totalAdjusted}
                </div>
              </div>
            </div>

            <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
              <Table
                columns={columns}
                dataSource={report.items}
                rowKey={(r) => `${r.productRef}-${r.variantRef}-${r.size}`}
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

export default ItemMovementPage;
