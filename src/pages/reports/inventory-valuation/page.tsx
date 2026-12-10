import api from "@/lib/api";
import { Form, Table, Button, Input, Select, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlString, syncUrlParams } from "@/lib/urlFilters";
import {
  IconFilter,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconPrinter,
  IconSearch,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import { generateTableReportPDFPreview } from "@/lib/pdf/exportTableReportPDF";
import { exportReportWorkbook } from "@/lib/reports/exportReportExcel";
import { useReportPDFPreview } from "@/hooks/useReportPDFPreview";
import toast from "react-hot-toast";
import { formatVariantName } from "@/utils/format";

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

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

const InventoryValuationPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<InventoryValuationReport | null>(null);
  const [stocks, setStocks] = useState<StockOption[]>([]);
  const {
    previewOpen,
    previewUrl,
    previewFilename,
    openPreview,
    closePreview,
  } = useReportPDFPreview("inventory_valuation.pdf");

  const handleGenerate = async (values?: {
    stockId?: string;
    search?: string;
  }) => {
    const vals = values || form.getFieldsValue();
    const stockId = vals.stockId || "";
    const search = vals.search ? String(vals.search).trim() : "";
    syncUrlParams(setSearchParams, {
      page: null,
      size: null,
      stockId,
      search,
    });

    setLoading(true);
    try {
      const res = await api.get<InventoryValuationReport>(
        "/api/v1/erp/reports/inventory-valuation",
        {
          params: { stockId, search },
        },
      );
      setReport(res.data);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { error?: string } };
      };
      toast.error(
        err?.response?.data?.error || "Failed to load inventory valuation",
      );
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
      handleGenerate({ stockId: urlStockId, search: urlSearch });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedLocationLabel = () => {
    const stockId = form.getFieldValue("stockId");
    if (!stockId) return "All Locations";
    return stocks.find((s) => s.id === stockId)?.name || stockId;
  };

  const handleExportExcel = () => {
    if (!report) return;
    exportReportWorkbook(
      [
        {
          name: "Summary & Locations",
          colWidths: [28, 16, 20, 20],
          rows: [
            ["neverbe. ERP — Inventory Valuation Report"],
            ["Location Filter", selectedLocationLabel()],
            [],
            ["Total SKUs", report.summary.totalSKUs, "", ""],
            ["Total Units", report.summary.totalUnits, "", ""],
            ["Total Cost Value (LKR)", round2(report.summary.totalCostValue), "", ""],
            ["Total Retail Value (LKR)", round2(report.summary.totalRetailValue), "", ""],
            ["Potential Profit (LKR)", round2(report.summary.potentialProfit), "", ""],
            ["Margin (%)", round2(report.summary.marginPct), "", ""],
            [],
            ["Location", "Units", "Cost Value (LKR)", "Retail Value (LKR)"],
            ...report.byLocation.map((l) => [
              l.stockName,
              l.units,
              round2(l.costValue),
              round2(l.retailValue),
            ]),
          ],
        },
        {
          name: "Inventory Valuation",
          colWidths: [12, 26, 16, 14, 16, 10, 18, 8, 14, 14, 16, 16],
          rows: [
            ["Inventory Valuation Detail"],
            [],
            [
              "Product Ref",
              "Product",
              "Category",
              "Brand",
              "Variant",
              "Size",
              "Location",
              "Qty",
              "Unit Cost (LKR)",
              "Selling Price (LKR)",
              "Cost Value (LKR)",
              "Retail Value (LKR)",
            ],
            ...report.items.map((i) => [
              i.productRef,
              i.productName,
              i.category,
              i.brand,
              formatVariantName(i.variantName),
              i.size,
              i.stockName,
              i.quantity,
              round2(i.buyingPrice),
              round2(i.sellingPrice),
              round2(i.costValue),
              round2(i.retailValue),
            ]),
            [
              "TOTAL",
              `${report.items.length} SKUs`,
              "",
              "",
              "",
              "",
              "",
              report.summary.totalUnits,
              "",
              "",
              round2(report.summary.totalCostValue),
              round2(report.summary.totalRetailValue),
            ],
          ],
        },
      ],
      "inventory_valuation.xlsx",
    );
  };

  const handleOpenPDFPreview = () => {
    if (!report) return;
    const locLabel = selectedLocationLabel();
    void openPreview("Inventory Valuation", () =>
      generateTableReportPDFPreview({
        title: "Inventory Valuation",
        subtitle: locLabel,
        filename: "inventory_valuation.pdf",
        orientation: "landscape",
        metaItems: [
          { label: "Location", value: locLabel },
          { label: "SKUs", value: String(report.summary.totalSKUs) },
          { label: "Units", value: report.summary.totalUnits.toLocaleString() },
        ],
        kpis: [
          {
            label: "Total Units",
            value: report.summary.totalUnits.toLocaleString(),
            sub: `${report.summary.totalSKUs} SKUs`,
          },
          {
            label: "Total Cost Value",
            value: `Rs ${fmt(report.summary.totalCostValue)}`,
          },
          {
            label: "Total Retail Value",
            value: `Rs ${fmt(report.summary.totalRetailValue)}`,
            tone: "positive",
          },
          {
            label: "Potential Profit",
            value: `Rs ${fmt(report.summary.potentialProfit)}`,
            sub: `${report.summary.marginPct}% margin`,
            tone: "positive",
          },
        ],
        summarySections:
          report.byLocation.length > 0
            ? [
                {
                  title: "Valuation by Location",
                  columns: [
                    { key: "stockName", label: "Location", width: "40%" },
                    {
                      key: "units",
                      label: "Units",
                      width: "16%",
                      align: "right",
                    },
                    {
                      key: "costValue",
                      label: "Cost Value (LKR)",
                      width: "22%",
                      align: "right",
                    },
                    {
                      key: "retailValue",
                      label: "Retail Value (LKR)",
                      width: "22%",
                      align: "right",
                    },
                  ],
                  rows: report.byLocation.map((l) => ({
                    stockName: { value: l.stockName, tone: "bold" },
                    units: String(l.units),
                    costValue: fmt(l.costValue),
                    retailValue: { value: fmt(l.retailValue), tone: "positive" },
                  })),
                },
              ]
            : [],
        tableTitle: "SKU Valuation Details (LKR)",
        columns: [
          { key: "ref", label: "Ref", width: "8%" },
          { key: "product", label: "Product", width: "17%" },
          { key: "catBrand", label: "Cat / Brand", width: "13%" },
          { key: "variant", label: "Variant / Size", width: "14%" },
          { key: "location", label: "Location", width: "11%" },
          { key: "qty", label: "Qty", width: "6%", align: "right" },
          { key: "unitCost", label: "Cost", width: "7%", align: "right" },
          { key: "sellPrice", label: "Sell", width: "8%", align: "right" },
          { key: "costVal", label: "Cost Val", width: "8%", align: "right" },
          { key: "retailVal", label: "Retail Val", width: "8%", align: "right" },
        ],
        rows: report.items.map((i) => ({
          ref: i.productRef,
          product: { value: i.productName, tone: "bold" },
          catBrand: [i.category, i.brand].filter(Boolean).join(" · ") || "—",
          variant: `${formatVariantName(i.variantName) || "—"}${i.size ? ` · ${i.size}` : ""}`,
          location: i.stockName,
          qty: { value: String(i.quantity), tone: "bold" },
          unitCost: fmt(i.buyingPrice),
          sellPrice: fmt(i.sellingPrice),
          costVal: { value: fmt(i.costValue), tone: "bold" },
          retailVal: { value: fmt(i.retailValue), tone: "positive" },
        })),
        totalsRow: {
          ref: "TOTAL",
          product: `${report.items.length} SKUs`,
          catBrand: "",
          variant: "",
          location: "",
          qty: String(report.summary.totalUnits),
          unitCost: "",
          sellPrice: "",
          costVal: fmt(report.summary.totalCostValue),
          retailVal: fmt(report.summary.totalRetailValue),
        },
      }),
    );
  };

  const columns: ColumnsType<InventoryValuationItem> = [
    {
      title: "Ref",
      dataIndex: "productRef",
      key: "productRef",
      render: (v: string) => (
        <span className="font-mono text-xs text-text-sub">{v}</span>
      ),
    },
    {
      title: "Product",
      key: "product",
      render: (_, r) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-text-main">
            {r.productName}
          </div>
          <div className="text-[11px] text-text-sub font-mono uppercase">
            {formatVariantName(r.variantName)} {r.size ? `· ${r.size}` : ""}
          </div>
        </div>
      ),
    },
    {
      title: "Category / Brand",
      key: "categoryBrand",
      render: (_, r) => (
        <span className="text-xs text-text-sub">
          {[r.category, r.brand].filter(Boolean).join(" · ") || "—"}
        </span>
      ),
    },
    {
      title: "Location",
      dataIndex: "stockName",
      key: "stockName",
      render: (v: string) => <span className="font-mono text-xs">{v}</span>,
    },
    {
      title: "Qty",
      dataIndex: "quantity",
      key: "quantity",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs font-semibold">{v}</span>
      ),
    },
    {
      title: "Unit Cost",
      dataIndex: "buyingPrice",
      key: "buyingPrice",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs">{fmt(v)}</span>,
    },
    {
      title: "Selling Price",
      dataIndex: "sellingPrice",
      key: "sellingPrice",
      align: "right",
      render: (v: number) => <span className="font-mono text-xs">{fmt(v)}</span>,
    },
    {
      title: "Cost Value",
      dataIndex: "costValue",
      key: "costValue",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs font-bold">{fmt(v)}</span>
      ),
    },
    {
      title: "Retail Value",
      dataIndex: "retailValue",
      key: "retailValue",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs font-bold text-emerald-700">
          {fmt(v)}
        </span>
      ),
    },
  ];

  return (
    <PageContainer title="Inventory Valuation">
      <div className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-brand rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Inventory Valuation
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
                <div className="text-xs text-text-sub font-mono">
                  Total Units
                </div>
                <div className="text-lg font-bold font-mono mt-1">
                  {report.summary.totalUnits.toLocaleString()}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  {report.summary.totalSKUs} SKUs
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Total Cost Value
                </div>
                <div className="text-lg font-bold font-mono mt-1">
                  Rs. {fmt(report.summary.totalCostValue)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Total Retail Value
                </div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-1">
                  Rs. {fmt(report.summary.totalRetailValue)}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-4">
                <div className="text-xs text-text-sub font-mono">
                  Potential Profit
                </div>
                <div className="text-lg font-bold font-mono mt-1">
                  Rs. {fmt(report.summary.potentialProfit)}
                </div>
                <div className="text-[11px] text-text-sub font-mono">
                  {report.summary.marginPct}% margin
                </div>
              </div>
            </div>

            {report.byLocation.length > 0 && (
              <div className="bg-card border border-card-border rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-sub font-mono m-0">
                  By Location
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {report.byLocation.map((loc) => (
                    <div
                      key={loc.stockRef}
                      className="p-3 rounded-xl bg-surface border border-card-border"
                    >
                      <div className="text-xs font-semibold truncate">
                        {loc.stockName}
                      </div>
                      <div className="text-sm font-bold font-mono mt-1">
                        Cost: Rs. {fmt(loc.costValue)}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-mono">
                        Retail: Rs. {fmt(loc.retailValue)} · {loc.units} units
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
                rowKey={(r) =>
                  `${r.productRef}-${r.variantName}-${r.size}-${r.stockName}`
                }
                loading={loading}
                scroll={{ x: "max-content" }}
                pagination={false}
                summary={() => (
                  <Table.Summary.Row className="bg-surface font-bold font-mono text-xs">
                    <Table.Summary.Cell index={0} colSpan={4}>
                      TOTAL ({report.items.length} SKUs)
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      {report.summary.totalUnits.toLocaleString()}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} colSpan={2} />
                    <Table.Summary.Cell index={7} align="right">
                      Rs. {fmt(report.summary.totalCostValue)}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={8} align="right">
                      <span className="text-emerald-700">
                        Rs. {fmt(report.summary.totalRetailValue)}
                      </span>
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
        title="Inventory Valuation"
        subtitle={selectedLocationLabel()}
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
      />
    </PageContainer>
  );
};

export default InventoryValuationPage;
