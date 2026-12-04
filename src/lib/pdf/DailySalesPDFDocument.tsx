import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
import { companyConfig } from "./companyConfig";

export interface DailySalesRow {
  date: string;
  orders: number;
  sales: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  grossProfitMargin: number;
  averageOrderValue: number;
  shipping: number;
  discount: number;
  transactionFee: number;
  itemsSold: number;
}

export interface DailySalesSummaryData {
  totalOrders: number;
  totalSales: number;
  totalNetSales: number;
  totalCOGS: number;
  totalGrossProfit: number;
  totalGrossProfitMargin: number;
  averageOrderValue: number;
  totalShipping: number;
  totalDiscount: number;
  totalTransactionFee: number;
  totalItemsSold: number;
  daily: DailySalesRow[];
}

export interface DailySalesPDFDocumentProps {
  logoBase64: string | null;
  periodLabel: string;
  statusFilter: string;
  generatedAt: string;
  summary: DailySalesSummaryData;
  charts?: { title: string; imageBase64: string }[];
}

const S = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 8.5,
    paddingTop: 0,
    paddingBottom: 42,
    paddingHorizontal: 0,
    backgroundColor: "#ffffff",
    color: "#0f172a",
  },
  headerBand: {
    backgroundColor: "#0f172a",
    paddingHorizontal: 32,
    paddingVertical: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 36,
    height: 36,
    objectFit: "contain",
  },
  companyName: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.6,
  },
  companyTagline: {
    color: "#94a3b8",
    fontSize: 7.5,
    marginTop: 2,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  docTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  periodText: {
    color: "#cbd5e1",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    marginTop: 3,
  },
  accentStripe: {
    backgroundColor: "#16a34a",
    height: 3,
  },
  content: {
    paddingHorizontal: 32,
    paddingTop: 18,
  },
  metaBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  metaLabel: {
    fontSize: 7.5,
    color: "#64748b",
    textTransform: "uppercase",
    fontFamily: "Helvetica-Bold",
  },
  metaValue: {
    fontSize: 8,
    color: "#0f172a",
    fontFamily: "Helvetica-Bold",
  },
  kpiGrid: {
    gap: 7,
    marginBottom: 14,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 7,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 5,
    padding: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiHighlightCard: {
    backgroundColor: "#f0fdf4",
    borderColor: "#bbf7d0",
  },
  kpiTitle: {
    fontSize: 6.5,
    color: "#64748b",
    textTransform: "uppercase",
    fontFamily: "Helvetica-Bold",
    marginBottom: 3,
  },
  kpiValue: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  kpiSub: {
    fontSize: 6.5,
    color: "#15803d",
    fontFamily: "Helvetica-Bold",
    marginTop: 2,
  },
  chartsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  chartBox: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 7,
  },
  chartTitle: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  chartImg: {
    width: "100%",
    height: 115,
    objectFit: "contain",
  },
  sectionHeading: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 4,
    overflow: "hidden",
  },
  thead: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  th: {
    color: "#ffffff",
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },
  tr: {
    flexDirection: "row",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  trAlt: {
    backgroundColor: "#f8fafc",
  },
  trTotal: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  td: {
    fontSize: 7.5,
    color: "#334155",
  },
  tdBold: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  tdGreen: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
  },
  tdRed: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#b91c1c",
  },
  tdTotal: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  cDate: { width: "14%" },
  cOrders: { width: "7%", textAlign: "center" },
  cItems: { width: "7%", textAlign: "center" },
  cRev: { width: "13%", textAlign: "right" },
  cNet: { width: "12%", textAlign: "right" },
  cCogs: { width: "12%", textAlign: "right" },
  cProfit: { width: "13%", textAlign: "right" },
  cMargin: { width: "8%", textAlign: "right" },
  cShip: { width: "7%", textAlign: "right" },
  cDisc: { width: "7%", textAlign: "right" },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 6,
  },
  footerText: {
    fontSize: 7,
    color: "#94a3b8",
  },
});

const fmt = (v: number) =>
  new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v || 0);

const fmtCompact = (v: number) =>
  new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(v || 0);

export const DailySalesPDFDocument: React.FC<DailySalesPDFDocumentProps> = ({
  logoBase64,
  periodLabel,
  statusFilter,
  generatedAt,
  summary,
  charts = [],
}) => {
  return (
    <Document>
      <Page size="A4" style={S.page} wrap>
        {/* Header */}
        <View style={S.headerBand} fixed>
          <View style={S.headerLeft}>
            {logoBase64 && <Image src={logoBase64} style={S.logo} />}
            <View>
              <Text style={S.companyName}>{companyConfig.name}</Text>
              <Text style={S.companyTagline}>{companyConfig.tagline}</Text>
            </View>
          </View>
          <View style={S.headerRight}>
            <Text style={S.docTitle}>Daily Sales Summary</Text>
            <Text style={S.periodText}>
              {periodLabel} • Status: {statusFilter}
            </Text>
          </View>
        </View>
        <View style={S.accentStripe} fixed />

        <View style={S.content}>
          {/* Meta bar */}
          <View style={S.metaBar}>
            <Text style={S.metaLabel}>
              Period: <Text style={S.metaValue}>{periodLabel}</Text>
            </Text>
            <Text style={S.metaLabel}>
              Order Status: <Text style={S.metaValue}>{statusFilter}</Text>
            </Text>
            <Text style={S.metaLabel}>
              Days: <Text style={S.metaValue}>{summary.daily.length}</Text>
            </Text>
            <Text style={S.metaLabel}>
              Generated: <Text style={S.metaValue}>{generatedAt}</Text>
            </Text>
          </View>

          {/* KPI Grid */}
          <View style={S.kpiGrid}>
            <View style={S.kpiRow}>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Total Orders</Text>
                <Text style={S.kpiValue}>{summary.totalOrders.toLocaleString()}</Text>
                <Text style={S.kpiSub}>{summary.totalItemsSold.toLocaleString()} items sold</Text>
              </View>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Gross Revenue</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.totalSales)}</Text>
              </View>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Net Sales</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.totalNetSales)}</Text>
              </View>
              <View style={[S.kpiCard, S.kpiHighlightCard]}>
                <Text style={S.kpiTitle}>Gross Profit</Text>
                <Text
                  style={[
                    S.kpiValue,
                    { color: summary.totalGrossProfit >= 0 ? "#15803d" : "#b91c1c" },
                  ]}
                >
                  Rs {fmt(summary.totalGrossProfit)}
                </Text>
                <Text style={S.kpiSub}>
                  {(summary.totalGrossProfitMargin || 0).toFixed(1)}% Margin
                </Text>
              </View>
            </View>

            <View style={S.kpiRow}>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Total COGS</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.totalCOGS)}</Text>
              </View>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Avg Order Value</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.averageOrderValue)}</Text>
              </View>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Total Discounts</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.totalDiscount)}</Text>
              </View>
              <View style={S.kpiCard}>
                <Text style={S.kpiTitle}>Shipping Total</Text>
                <Text style={S.kpiValue}>Rs {fmt(summary.totalShipping)}</Text>
              </View>
            </View>
          </View>

          {/* Charts (if captured) */}
          {charts.length > 0 && (
            <View style={S.chartsRow}>
              {charts.map((c) => (
                <View key={c.title} style={S.chartBox}>
                  <Text style={S.chartTitle}>{c.title}</Text>
                  <Image src={c.imageBase64} style={S.chartImg} />
                </View>
              ))}
            </View>
          )}

          {/* Daily Breakdown Table */}
          <Text style={S.sectionHeading}>Daily Sales Breakdown (LKR)</Text>
          <View style={S.table}>
            <View style={S.thead} fixed>
              <Text style={[S.th, S.cDate]}>Date</Text>
              <Text style={[S.th, S.cOrders]}>Ord</Text>
              <Text style={[S.th, S.cItems]}>Qty</Text>
              <Text style={[S.th, S.cRev]}>Revenue</Text>
              <Text style={[S.th, S.cNet]}>Net Sales</Text>
              <Text style={[S.th, S.cCogs]}>COGS</Text>
              <Text style={[S.th, S.cProfit]}>Profit</Text>
              <Text style={[S.th, S.cMargin]}>Mgn%</Text>
              <Text style={[S.th, S.cShip]}>Ship</Text>
              <Text style={[S.th, S.cDisc]}>Disc</Text>
            </View>

            {summary.daily.map((row, idx) => (
              <View
                key={row.date}
                style={[S.tr, idx % 2 === 1 ? S.trAlt : {}]}
                wrap={false}
              >
                <Text style={[S.tdBold, S.cDate]}>{row.date}</Text>
                <Text style={[S.td, S.cOrders]}>{row.orders}</Text>
                <Text style={[S.td, S.cItems]}>{row.itemsSold}</Text>
                <Text style={[S.tdBold, S.cRev]}>{fmt(row.sales)}</Text>
                <Text style={[S.td, S.cNet]}>{fmt(row.netSales)}</Text>
                <Text style={[S.td, S.cCogs]}>{fmt(row.cogs)}</Text>
                <Text
                  style={[
                    row.grossProfit >= 0 ? S.tdGreen : S.tdRed,
                    S.cProfit,
                  ]}
                >
                  {fmt(row.grossProfit)}
                </Text>
                <Text style={[S.td, S.cMargin]}>
                  {(row.grossProfitMargin || 0).toFixed(1)}%
                </Text>
                <Text style={[S.td, S.cShip]}>{fmtCompact(row.shipping)}</Text>
                <Text style={[S.td, S.cDisc]}>{fmtCompact(row.discount)}</Text>
              </View>
            ))}

            {/* Totals Row */}
            <View style={S.trTotal} wrap={false}>
              <Text style={[S.tdTotal, S.cDate]}>TOTAL</Text>
              <Text style={[S.tdTotal, S.cOrders]}>{summary.totalOrders}</Text>
              <Text style={[S.tdTotal, S.cItems]}>{summary.totalItemsSold}</Text>
              <Text style={[S.tdTotal, S.cRev]}>{fmt(summary.totalSales)}</Text>
              <Text style={[S.tdTotal, S.cNet]}>{fmt(summary.totalNetSales)}</Text>
              <Text style={[S.tdTotal, S.cCogs]}>{fmt(summary.totalCOGS)}</Text>
              <Text style={[S.tdTotal, S.cProfit]}>{fmt(summary.totalGrossProfit)}</Text>
              <Text style={[S.tdTotal, S.cMargin]}>
                {(summary.totalGrossProfitMargin || 0).toFixed(1)}%
              </Text>
              <Text style={[S.tdTotal, S.cShip]}>{fmtCompact(summary.totalShipping)}</Text>
              <Text style={[S.tdTotal, S.cDisc]}>{fmtCompact(summary.totalDiscount)}</Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={S.footer} fixed>
          <Text style={S.footerText}>
            {companyConfig.name} ERP • {companyConfig.addressLine1} • {companyConfig.email}
          </Text>
          <Text
            style={S.footerText}
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
};
