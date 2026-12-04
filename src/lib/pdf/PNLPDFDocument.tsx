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

const S = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    paddingTop: 0,
    paddingBottom: 42,
    paddingHorizontal: 0,
    backgroundColor: "#ffffff",
    color: "#0f172a",
  },
  headerBand: {
    backgroundColor: "#0f172a",
    paddingHorizontal: 36,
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
    width: 38,
    height: 38,
    objectFit: "contain",
  },
  companyNameText: {
    color: "#ffffff",
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.6,
  },
  companyTagline: {
    color: "#94a3b8",
    fontSize: 8,
    marginTop: 2,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  docTitle: {
    color: "#ffffff",
    fontSize: 13.5,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  periodText: {
    color: "#cbd5e1",
    fontSize: 8,
    marginTop: 3,
    fontFamily: "Helvetica-Bold",
  },
  accentStripe: {
    backgroundColor: "#16a34a",
    height: 3,
  },
  content: {
    paddingHorizontal: 36,
    paddingTop: 18,
  },
  metaBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  metaLabel: {
    fontSize: 8,
    color: "#64748b",
    textTransform: "uppercase",
    fontFamily: "Helvetica-Bold",
  },
  metaValue: {
    fontSize: 8.5,
    color: "#0f172a",
    fontFamily: "Helvetica-Bold",
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 6,
    padding: 9,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiTitle: {
    fontSize: 6.8,
    color: "#64748b",
    textTransform: "uppercase",
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  kpiSub: {
    fontSize: 7,
    color: "#15803d",
    marginTop: 2,
    fontFamily: "Helvetica-Bold",
  },
  sectionBlock: {
    width: "100%",
    marginBottom: 10,
  },
  sectionTitleRow: {
    backgroundColor: "#0f172a",
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 4,
    marginBottom: 2,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitleText: {
    color: "#ffffff",
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  rowAlt: {
    backgroundColor: "#fafafa",
  },
  rowSubtotal: {
    backgroundColor: "#f1f5f9",
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
  },
  rowHighlight: {
    backgroundColor: "#f0fdf4",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#bbf7d0",
    paddingVertical: 6,
    marginBottom: 10,
  },
  rowTotal: {
    backgroundColor: "#0f172a",
    borderRadius: 4,
    paddingVertical: 7.5,
    marginTop: 4,
  },
  cellLabelCol: {
    width: "60%",
  },
  cellAmountCol: {
    width: "26%",
    textAlign: "right",
  },
  cellPctCol: {
    width: "14%",
    textAlign: "right",
  },
  cellLabel: {
    fontSize: 8.5,
    color: "#334155",
  },
  cellLabelIndent: {
    fontSize: 8.5,
    color: "#475569",
    paddingLeft: 10,
  },
  cellLabelBold: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  cellLabelTotal: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  cellValue: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  cellPct: {
    fontSize: 8,
    color: "#64748b",
  },
  cellValueTotal: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#34d399",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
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

export interface PNLPDFDocumentProps {
  logoBase64: string | null;
  periodLabel: string;
  generatedAt: string;
  report: {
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
  };
}

const fmt = (v: number) =>
  new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(v || 0);

const pctOf = (part: number, total: number) => {
  if (!total || total === 0) return "—";
  return `${((part / total) * 100).toFixed(1)}%`;
};

export const PNLPDFDocument: React.FC<PNLPDFDocumentProps> = ({
  logoBase64,
  periodLabel,
  generatedAt,
  report,
}) => {
  const totalRev = report.revenue.totalRevenue;

  return (
    <Document>
      <Page size="A4" style={S.page} wrap>
        {/* Header */}
        <View style={S.headerBand} fixed>
          <View style={S.headerLeft}>
            {logoBase64 && <Image src={logoBase64} style={S.logo} />}
            <View>
              <Text style={S.companyNameText}>{companyConfig.name}</Text>
              <Text style={S.companyTagline}>{companyConfig.tagline}</Text>
            </View>
          </View>
          <View style={S.headerRight}>
            <Text style={S.docTitle}>Profit & Loss Statement</Text>
            <Text style={S.periodText}>{periodLabel}</Text>
          </View>
        </View>
        <View style={S.accentStripe} fixed />

        <View style={S.content}>
          {/* Metadata bar */}
          <View style={S.metaBar}>
            <Text style={S.metaLabel}>
              Statement Period: <Text style={S.metaValue}>{periodLabel}</Text>
            </Text>
            <Text style={S.metaLabel}>
              Range:{" "}
              <Text style={S.metaValue}>
                {report.period.from} to {report.period.to}
              </Text>
            </Text>
            <Text style={S.metaLabel}>
              Generated On: <Text style={S.metaValue}>{generatedAt}</Text>
            </Text>
          </View>

          {/* KPI Summary Cards */}
          <View style={S.kpiRow}>
            <View style={S.kpiCard}>
              <Text style={S.kpiTitle}>Total Revenue</Text>
              <Text style={S.kpiValue}>Rs {fmt(totalRev)}</Text>
            </View>
            <View style={S.kpiCard}>
              <Text style={S.kpiTitle}>Total COGS</Text>
              <Text style={S.kpiValue}>Rs {fmt(report.costOfGoodsSold.totalCOGS)}</Text>
            </View>
            <View style={S.kpiCard}>
              <Text style={S.kpiTitle}>Gross Profit</Text>
              <Text style={S.kpiValue}>Rs {fmt(report.grossProfit)}</Text>
              <Text style={S.kpiSub}>{report.grossProfitMargin.toFixed(1)}% Margin</Text>
            </View>
            <View style={S.kpiCard}>
              <Text style={S.kpiTitle}>Operating Expenses</Text>
              <Text style={S.kpiValue}>Rs {fmt(report.operatingExpenses.totalExpenses)}</Text>
            </View>
            <View
              style={[
                S.kpiCard,
                {
                  backgroundColor: report.netProfit >= 0 ? "#f0fdf4" : "#fef2f2",
                  borderColor: report.netProfit >= 0 ? "#bbf7d0" : "#fecaca",
                },
              ]}
            >
              <Text style={S.kpiTitle}>Net Profit</Text>
              <Text
                style={[
                  S.kpiValue,
                  { color: report.netProfit >= 0 ? "#15803d" : "#b91c1c" },
                ]}
              >
                Rs {fmt(report.netProfit)}
              </Text>
              <Text
                style={[
                  S.kpiSub,
                  { color: report.netProfit >= 0 ? "#15803d" : "#b91c1c" },
                ]}
              >
                {report.netProfitMargin.toFixed(1)}% Margin
              </Text>
            </View>
          </View>

          {/* 1. Revenue */}
          <View style={S.sectionBlock} wrap={false}>
            <View style={S.sectionTitleRow}>
              <Text style={S.sectionTitleText}>1. Revenue & Income</Text>
              <Text style={[S.sectionTitleText, { fontSize: 7.5 }]}>Amount (LKR) / % Rev</Text>
            </View>
            <View style={S.row}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Gross Sales</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.revenue.grossSales)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.revenue.grossSales, totalRev)}</Text>
            </View>
            <View style={[S.row, S.rowAlt]}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Less: Promotional Discounts</Text>
              <Text style={[S.cellValue, S.cellAmountCol, { color: "#dc2626" }]}>
                - Rs {fmt(report.revenue.discounts)}
              </Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.revenue.discounts, totalRev)}</Text>
            </View>
            <View style={S.row}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Net Sales</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.revenue.netSales)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.revenue.netSales, totalRev)}</Text>
            </View>
            <View style={[S.row, S.rowAlt]}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Shipping Income (Collected)</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.revenue.shippingIncome)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.revenue.shippingIncome, totalRev)}</Text>
            </View>
            {report.revenue.otherIncome > 0 && (
              <View style={S.row}>
                <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Other Income</Text>
                <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.revenue.otherIncome)}</Text>
                <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.revenue.otherIncome, totalRev)}</Text>
              </View>
            )}
            <View style={[S.row, S.rowSubtotal]}>
              <Text style={[S.cellLabelBold, S.cellLabelCol]}>Total Operating Revenue</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(totalRev)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>100.0%</Text>
            </View>
          </View>

          {/* 2. Cost of Goods Sold */}
          <View style={S.sectionBlock} wrap={false}>
            <View style={S.sectionTitleRow}>
              <Text style={S.sectionTitleText}>2. Cost of Goods Sold (COGS)</Text>
            </View>
            <View style={S.row}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Direct Product Cost</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.costOfGoodsSold.productCost)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.costOfGoodsSold.productCost, totalRev)}</Text>
            </View>
            {report.costOfGoodsSold.shippingCost > 0 && (
              <View style={[S.row, S.rowAlt]}>
                <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Shipping & Logistics Cost</Text>
                <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.costOfGoodsSold.shippingCost)}</Text>
                <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.costOfGoodsSold.shippingCost, totalRev)}</Text>
              </View>
            )}
            <View style={[S.row, S.rowSubtotal]}>
              <Text style={[S.cellLabelBold, S.cellLabelCol]}>Total Cost of Goods Sold</Text>
              <Text style={[S.cellValue, S.cellAmountCol, { color: "#b91c1c" }]}>
                Rs {fmt(report.costOfGoodsSold.totalCOGS)}
              </Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.costOfGoodsSold.totalCOGS, totalRev)}</Text>
            </View>
          </View>

          {/* Gross Profit Summary */}
          <View style={[S.row, S.rowHighlight]} wrap={false}>
            <Text style={[S.cellLabelBold, S.cellLabelCol]}>
              GROSS PROFIT ({report.grossProfitMargin.toFixed(1)}% Margin)
            </Text>
            <Text
              style={[
                S.cellValue,
                S.cellAmountCol,
                { color: report.grossProfit >= 0 ? "#15803d" : "#b91c1c", fontSize: 9.5 },
              ]}
            >
              Rs {fmt(report.grossProfit)}
            </Text>
            <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.grossProfit, totalRev)}</Text>
          </View>

          {/* 3. Operating Expenses */}
          <View style={S.sectionBlock}>
            <View style={S.sectionTitleRow}>
              <Text style={S.sectionTitleText}>3. Operating Expenses</Text>
            </View>
            {report.operatingExpenses.byCategory.length > 0 ? (
              report.operatingExpenses.byCategory.map((cat, idx) => (
                <View key={cat.category} style={[S.row, idx % 2 === 1 ? S.rowAlt : {}]} wrap={false}>
                  <Text style={[S.cellLabelIndent, S.cellLabelCol]}>{cat.category}</Text>
                  <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(cat.amount)}</Text>
                  <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(cat.amount, totalRev)}</Text>
                </View>
              ))
            ) : (
              <View style={S.row}>
                <Text style={[S.cellLabelIndent, S.cellLabelCol]}>
                  No operating expenses recorded for period
                </Text>
                <Text style={[S.cellValue, S.cellAmountCol]}>Rs 0.00</Text>
                <Text style={[S.cellPct, S.cellPctCol]}>0.0%</Text>
              </View>
            )}
            <View style={[S.row, S.rowSubtotal]} wrap={false}>
              <Text style={[S.cellLabelBold, S.cellLabelCol]}>Total Operating Expenses</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>
                Rs {fmt(report.operatingExpenses.totalExpenses)}
              </Text>
              <Text style={[S.cellPct, S.cellPctCol]}>
                {pctOf(report.operatingExpenses.totalExpenses, totalRev)}
              </Text>
            </View>
          </View>

          {/* Operating Income (EBIT) */}
          <View style={[S.row, S.rowSubtotal, { marginBottom: 10, borderRadius: 4 }]} wrap={false}>
            <Text style={[S.cellLabelBold, S.cellLabelCol]}>Operating Income (EBIT)</Text>
            <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.operatingIncome)}</Text>
            <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.operatingIncome, totalRev)}</Text>
          </View>

          {/* 4. Non-Operating Expenses */}
          <View style={S.sectionBlock} wrap={false}>
            <View style={S.sectionTitleRow}>
              <Text style={S.sectionTitleText}>4. Non-Operating Expenses</Text>
            </View>
            <View style={S.row}>
              <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Transaction & Gateway Fees</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.otherExpenses.transactionFees)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.otherExpenses.transactionFees, totalRev)}</Text>
            </View>
            {report.otherExpenses.otherFees > 0 && (
              <View style={[S.row, S.rowAlt]}>
                <Text style={[S.cellLabelIndent, S.cellLabelCol]}>Other Miscellaneous Fees</Text>
                <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.otherExpenses.otherFees)}</Text>
                <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.otherExpenses.otherFees, totalRev)}</Text>
              </View>
            )}
            <View style={[S.row, S.rowSubtotal]}>
              <Text style={[S.cellLabelBold, S.cellLabelCol]}>Total Non-Operating Expenses</Text>
              <Text style={[S.cellValue, S.cellAmountCol]}>Rs {fmt(report.otherExpenses.totalOther)}</Text>
              <Text style={[S.cellPct, S.cellPctCol]}>{pctOf(report.otherExpenses.totalOther, totalRev)}</Text>
            </View>
          </View>

          {/* 5. Net Profit Final Section */}
          <View style={[S.row, S.rowTotal]} wrap={false}>
            <Text style={[S.cellLabelTotal, S.cellLabelCol]}>
              NET PROFIT / LOSS ({report.netProfitMargin.toFixed(1)}% Net Margin)
            </Text>
            <Text
              style={[
                S.cellValueTotal,
                S.cellAmountCol,
                { color: report.netProfit >= 0 ? "#34d399" : "#f87171" },
              ]}
            >
              Rs {fmt(report.netProfit)}
            </Text>
            <Text style={[S.cellPct, S.cellPctCol, { color: "#cbd5e1" }]}>
              {report.netProfitMargin.toFixed(1)}%
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={S.footer} fixed>
          <Text style={S.footerText}>
            {companyConfig.name} ERP • {companyConfig.addressLine1} • Confidential Financial Statement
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
