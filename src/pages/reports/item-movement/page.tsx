import api from "@/lib/api";
import { DatePicker, Form, Table, Button, Input, Select, Empty } from "antd";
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
  IconSearch,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import ReportPDFPreviewModal from "@/lib/pdf/ReportPDFPreviewModal";
import { generateTableReportPDFPreview } from "@/lib/pdf/exportTableReportPDF";
import { exportReportWorkbook } from "@/lib/reports/exportReportExcel";
import { useReportPDFPreview } from "@/hooks/useReportPDFPreview";
import toast from "react-hot-toast";
import { formatVariantName } from "@/utils/format";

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
  const {
    previewOpen,
    previewUrl,
    previewFilename,
    openPreview,
    closePreview,
  } = useReportPDFPreview("item_movement.pdf");

  const handleGenerate = async (values?: {
    dateRange?: [dayjs.Dayjs, dayjs.Dayjs];
    stockId?: string;
    search?: string;
  }) => {
    const vals = values || form.getFieldsValue();
    const range = vals.dateRange;
    if (!range?.[0] || !range?.[1]) {
      toast.error("Please select a date range");
      return;
    }
    const from = range[0].format("YYYY-MM-DD");
    const to = range[1].format("YYYY-MM-DD");
    const stockId = vals.stockId || "";
    const search = vals.search ? String(vals.search).trim() : "";
    syncUrlParams(setSearchParams, {
      page: null,
      size: null,
      from,
      to,
      stockId,
      search,
    });

    setLoading(true);
    try {
      const res = await api.get<ItemMovementReport>(
        "/api/v1/erp/reports/item-movement",
        {
          params: { from, to, stockId, search },
        },
      );
      setReport(res.data);
    } catch (error: unknown) {
      const err = error as {
        response?: { data?: { error?: string } };
      };
      toast.error(
        err?.response?.data?.error || "Failed to load item movement report",
      );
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
      handleGenerate({
        dateRange: urlRange || [dayjs().subtract(30, "day"), dayjs()],
        stockId: urlStockId,
        search: urlSearch,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalNet = report
    ? report.items.reduce((sum, r) => sum + (r.netMovement || 0), 0)
    : 0;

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
          name: "Summary",
          colWidths: [28, 18],
          rows: [
            ["neverbe. ERP — Item Movement Report"],
            ["Period", `${report.period.from} to ${report.period.to}`],
            ["Location", selectedLocationLabel()],
            [],
            ["Metric", "Units"],
            ["Items Moved", report.summary.totalItems],
            ["Total Sold", report.summary.totalSold],
            ["Total Received (GRN)", report.summary.totalReceived],
            ["Total Returned", report.summary.totalReturned],
            ["Total Adjusted", report.summary.totalAdjusted],
            ["Net Movement", totalNet],
            ["Current On Hand", report.summary.totalOnHand],
          ],
        },
        {
          name: "Item Movement",
          colWidths: [12, 26, 12, 18, 8, 9, 14, 10, 10, 14, 10],
          rows: [
            [
              "Item Movement Details",
              `${report.period.from} to ${report.period.to}`,
            ],
            [],
            [
              "Product Ref",
              "Product",
              "Variant Ref",
              "Variant",
              "Size",
              "Sold",
              "Received (GRN)",
              "Returned",
              "Adjusted",
              "Net Movement",
              "On Hand",
            ],
            ...report.items.map((i) => [
              i.productRef,
              i.productName,
              i.variantRef,
              formatVariantName(i.variantName),
              i.size,
              i.soldQty,
              i.receivedQty,
              i.returnedQty,
              i.adjustedQty,
              i.netMovement,
              i.currentStock,
            ]),
            [
              "TOTAL",
              `${report.items.length} items`,
              "",
              "",
              "",
              report.summary.totalSold,
              report.summary.totalReceived,
              report.summary.totalReturned,
              report.summary.totalAdjusted,
              totalNet,
              report.summary.totalOnHand,
            ],
          ],
        },
      ],
      `item_movement_${report.period.from}_${report.period.to}.xlsx`,
    );
  };

  const handleOpenPDFPreview = () => {
    if (!report) return;
    const periodLabel = `${report.period.from} to ${report.period.to}`;
    void openPreview("Item Movement", () =>
      generateTableReportPDFPreview({
        title: "Item Movement Report",
        subtitle: periodLabel,
        filename: `item_movement_${report.period.from}_${report.period.to}.pdf`,
        orientation: "landscape",
        metaItems: [
          { label: "Period", value: periodLabel },
          { label: "Location", value: selectedLocationLabel() },
          { label: "Items", value: String(report.items.length) },
        ],
        kpis: [
          {
            label: "Total Sold",
            value: String(report.summary.totalSold),
            tone: "negative",
          },
          {
            label: "Received (GRN)",
            value: String(report.summary.totalReceived),
            tone: "positive",
          },
          {
            label: "Returned / Adj",
            value: `${report.summary.totalReturned} / ${report.summary.totalAdjusted > 0 ? `+${report.summary.totalAdjusted}` : report.summary.totalAdjusted}`,
          },
          {
            label: "Total On Hand",
            value: String(report.summary.totalOnHand),
            sub: `${report.summary.totalItems} SKUs moved`,
          },
        ],
        tableTitle: "SKU Movement Details",
        columns: [
          { key: "ref", label: "Ref", width: "9%" },
          { key: "product", label: "Product", width: "22%" },
          { key: "variant", label: "Variant", width: "15%" },
          { key: "size", label: "Size", width: "7%", align: "center" },
          { key: "sold", label: "Sold", width: "8%", align: "right" },
          { key: "received", label: "GRN", width: "8%", align: "right" },
          { key: "returned", label: "Ret", width: "7%", align: "right" },
          { key: "adjusted", label: "Adj", width: "8%", align: "right" },
          { key: "net", label: "Net", width: "8%", align: "right" },
          { key: "onHand", label: "On Hand", width: "8%", align: "right" },
        ],
        rows: report.items.map((i) => ({
          ref: i.productRef || "—",
          product: { value: i.productName || i.productRef, tone: "bold" },
          variant: formatVariantName(i.variantName) || i.variantRef || "—",
          size: i.size || "—",
          sold: { value: String(i.soldQty), tone: "negative" },
          received: { value: String(i.receivedQty), tone: "positive" },
          returned: String(i.returnedQty),
          adjusted:
            i.adjustedQty > 0 ? `+${i.adjustedQty}` : String(i.adjustedQty),
          net: {
            value:
              i.netMovement > 0 ? `+${i.netMovement}` : String(i.netMovement),
            tone: i.netMovement >= 0 ? "positive" : "negative",
          },
          onHand: { value: String(i.currentStock), tone: "bold" },
        })),
        totalsRow: {
          ref: "TOTAL",
          product: `${report.items.length} items`,
          variant: "",
          size: "",
          sold: String(report.summary.totalSold),
          received: String(report.summary.totalReceived),
          returned: String(report.summary.totalReturned),
          adjusted:
            report.summary.totalAdjusted > 0
              ? `+${report.summary.totalAdjusted}`
              : String(report.summary.totalAdjusted),
          net: totalNet > 0 ? `+${totalNet}` : String(totalNet),
          onHand: String(report.summary.totalOnHand),
        },
      }),
    );
  };

  const columns: ColumnsType<ItemMovementRow> = [
    {
      title: "Ref",
      dataIndex: "productRef",
      key: "productRef",
      render: (v: string) => (
        <span className="font-mono text-xs text-text-sub">{v || "—"}</span>
      ),
    },
    {
      title: "Item",
      key: "item",
      render: (_, r) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-text-main">
            {r.productName || r.productRef}
          </div>
          <div className="text-[11px] text-text-sub font-mono uppercase">
            {formatVariantName(r.variantName) || r.variantRef}
            {r.variantRef ? ` (${r.variantRef})` : ""}
            {r.size ? ` · ${r.size}` : ""}
          </div>
        </div>
      ),
    },
    {
      title: "Sold",
      dataIndex: "soldQty",
      key: "soldQty",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs text-rose-600 font-semibold">
          {v}
        </span>
      ),
    },
    {
      title: "Received",
      dataIndex: "receivedQty",
      key: "receivedQty",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs text-emerald-700 font-semibold">
          {v}
        </span>
      ),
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
      render: (v: number) => (
        <span className="font-mono text-xs">{v > 0 ? `+${v}` : v}</span>
      ),
    },
    {
      title: "Net",
      dataIndex: "netMovement",
      key: "netMovement",
      align: "right",
      render: (v: number) => (
        <span
          className={`font-mono text-xs font-bold ${v >= 0 ? "text-emerald-700" : "text-rose-600"}`}
        >
          {v > 0 ? `+${v}` : v}
        </span>
      ),
    },
    {
      title: "On Hand",
      dataIndex: "currentStock",
      key: "currentStock",
      align: "right",
      render: (v: number) => (
        <span className="font-mono text-xs font-bold text-text-main">{v}</span>
      ),
    },
  ];

  return (
    <PageContainer title="Item Movement">
      <div className="w-full space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-brand rounded-full shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight font-mono m-0">
              Item Movement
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
            <Form.Item
              name="search"
              className="!mb-0 lg:flex-1 lg:min-w-[200px]"
            >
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
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Items Moved
                </div>
                <div className="text-lg font-bold font-mono mt-0.5">
                  {report.summary.totalItems}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Total Sold
                </div>
                <div className="text-lg font-bold font-mono text-rose-600 mt-0.5">
                  {report.summary.totalSold}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Received (GRN)
                </div>
                <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">
                  {report.summary.totalReceived}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Returned
                </div>
                <div className="text-lg font-bold font-mono mt-0.5">
                  {report.summary.totalReturned}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Adjusted
                </div>
                <div className="text-lg font-bold font-mono mt-0.5">
                  {report.summary.totalAdjusted > 0
                    ? `+${report.summary.totalAdjusted}`
                    : report.summary.totalAdjusted}
                </div>
              </div>
              <div className="bg-card border border-card-border rounded-2xl p-3.5">
                <div className="text-[11px] text-text-sub font-mono">
                  Total On Hand
                </div>
                <div className="text-lg font-bold font-mono mt-0.5">
                  {report.summary.totalOnHand}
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
                pagination={false}
                summary={() => (
                  <Table.Summary.Row className="bg-surface font-bold font-mono text-xs">
                    <Table.Summary.Cell index={0} colSpan={2}>
                      TOTAL ({report.items.length} items)
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <span className="text-rose-600">
                        {report.summary.totalSold}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <span className="text-emerald-700">
                        {report.summary.totalReceived}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      {report.summary.totalReturned}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      {report.summary.totalAdjusted > 0
                        ? `+${report.summary.totalAdjusted}`
                        : report.summary.totalAdjusted}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={6} align="right">
                      {totalNet > 0 ? `+${totalNet}` : totalNet}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={7} align="right">
                      {report.summary.totalOnHand}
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
        title="Item Movement Report"
        subtitle={
          report ? `${report.period.from} to ${report.period.to}` : undefined
        }
        pdfUrl={previewUrl}
        downloadFilename={previewFilename}
      />
    </PageContainer>
  );
};

export default ItemMovementPage;
