import api from "@/lib/api";
import { Form, Table, Button, Input, Select, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlInt, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import * as XLSX from "xlsx";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconPrinter,
  IconSearch,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import toast from "react-hot-toast";

interface InventoryValuationItem {
  productRef: string;
  productName: string;
  category: string;
  brand: string;
  variantName: string;
  size: string;
  stockName: string;
  quantity: number;
  buyingPrice: number;
  sellingPrice: number;
  costValue: number;
  retailValue: number;
}

interface InventoryValuationReport {
  summary: {
    totalSKUs: number;
    totalUnits: number;
    totalCostValue: number;
    totalRetailValue: number;
    potentialProfit: number;
    marginPct: number;
  };
  byLocation: {
    stockRef: string;
    stockName: string;
    units: number;
    costValue: number;
    retailValue: number;
  }[];
  items: InventoryValuationItem[];
}

interface StockOption {
  id: string;
  name: string;
}

const fmt = (v: number) =>
  (v || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const InventoryValuationPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<InventoryValuationReport | null>(null);
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 25),
  });

  const handleGenerate = async (
    values?: { stockId?: string; search?: string },
    preservePage = false,
  ) => {
    const vals = values || form.getFieldsValue();
    const nextPage = preservePage ? pagination.current : 1;
    syncUrlParams(
      setSearchParams,
      {
        page: nextPage,
        size: pagination.pageSize,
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
      const res = await api.get<InventoryValuationReport>(
        "/api/v1/erp/reports/inventory-valuation",
        {
          params: {
            stockId: vals.stockId || "",
            search: vals.search || "",
          },
        },
      );
      setReport(res.data);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to load inventory valuation");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlStockId = getUrlString(searchParams, "stockId", "");
    const urlSearch = getUrlString(searchParams, "search", "");
    form.setFieldsValue({ stockId: urlStockId, search: urlSearch });
    api
      .get("/api/v1/erp/master/stocks/dropdown")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setStocks(res.data);
        }
      })
      .catch(() => {});
    if (urlStockId || urlSearch) {
      handleGenerate({ stockId: urlStockId, search: urlSearch }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExportExcel = () => {
    if (!report) return;
    const rows: (string | number)[][] = [
      ["neverbe. ERP — Inventory Valuation Report"],
      [],
      ["Product Ref", "Product", "Variant", "Size", "Location", "Qty", "Buying Price", "Selling Price", "Cost Value", "Retail Value"],
      ...report.items.map((i) => [
        i.productRef,
        i.productName,
        i.variantName,
        i.size,
        i.stockName,
        i.quantity,
        i.buyingPrice,
        i.sellingPrice,
        i.costValue,
        i.retailValue,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory Valuation");
    XLSX.writeFile(wb, `inventory_valuation.xlsx`);
  };

  const columns: ColumnsType<InventoryValuationItem> = [
    {
      title: "Product",
      key: "product",
      render: (_, r) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-text-main">{r.productName}</div>
          <div className="text-[11px] text-text-sub font-mono">
            {r.variantName} {r.size ? `· ${r.size}` : ""} · {r.stockName}
          </div>
        </div>
      ),
    },
    {
      title: "Qty",
      dataIndex: "quantity",
      key: "quantity",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs font-semibold">{v}</span>,
    },
    {
      title: "Unit Cost",
      dataIndex: "buyingPrice",
      key: "buyingPrice",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs">{fmt(v)}</span>,
    },
    {
      title: "Cost Value",
      dataIndex: "costValue",
      key: "costValue",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs font-bold">{fmt(v)}</span>,
    },
    {
      title: "Retail Value",
      dataIndex: "retailValue",
      key: "retailValue",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs font-bold text-emerald-700">{fmt(v)}</span>,
    },
  ];

  return (
    <PageContainer title="Inventory Valuation">
      <div className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-slate-900 rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Inventory Valuation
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
            <Form.Item name="stockId" className="!mb-0 sm:w-52">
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
            <Form.Item name="search" className="!mb-0 flex-1">
              <Input
                placeholder="Search product, SKU, brand, category..."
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
            <Empty description="Select filters and click Generate to calculate inventory valuation." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Total Units</div>
                <div className="text-lg font-bold font-mono mt-1">{report.summary.totalUnits.toLocaleString()}</div>
                <div className="text-[11px] text-text-sub font-mono">{report.summary.totalSKUs} SKUs</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Total Cost Value</div>
                <div className="text-lg font-bold font-mono mt-1">Rs. {fmt(report.summary.totalCostValue)}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Total Retail Value</div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-1">Rs. {fmt(report.summary.totalRetailValue)}</div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">Potential Profit</div>
                <div className="text-lg font-bold font-mono mt-1">Rs. {fmt(report.summary.potentialProfit)}</div>
                <div className="text-[11px] text-text-sub font-mono">{report.summary.marginPct}% margin</div>
              </div>
            </div>

            <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
              <Table
                columns={columns}
                dataSource={report.items}
                rowKey={(r) => `${r.productRef}-${r.variantName}-${r.size}-${r.stockName}`}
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

export default InventoryValuationPage;
