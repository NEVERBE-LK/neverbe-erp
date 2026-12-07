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

export interface ReportPDFKpi {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "positive" | "negative";
}

export interface ReportPDFColumn {
  key: string;
  label: string;
  width: string;
  align?: "left" | "center" | "right";
}

export interface ReportPDFCell {
  value: string;
  tone?: "default" | "bold" | "positive" | "negative";
}

export type ReportPDFRow = Record<string, string | ReportPDFCell>;

export interface ReportPDFSummarySection {
  title: string;
  columns: ReportPDFColumn[];
  rows: ReportPDFRow[];
}

export interface GenericReportPDFDocumentProps {
  logoBase64: string | null;
  title: string;
  subtitle: string;
  metaItems: { label: string; value: string }[];
  generatedAt: string;
  kpis: ReportPDFKpi[];
  summarySections?: ReportPDFSummarySection[];
  tableTitle: string;
  columns: ReportPDFColumn[];
  rows: ReportPDFRow[];
  totalsRow?: ReportPDFRow;
  orientation?: "portrait" | "landscape";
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
    paddingHorizontal: 28,
    paddingVertical: 16,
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
    width: 34,
    height: 34,
    objectFit: "contain",
  },
  companyName: {
    color: "#ffffff",
    fontSize: 14,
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
    fontSize: 12.5,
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
    paddingHorizontal: 28,
    paddingTop: 14,
  },
  metaBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    backgroundColor: "#f8fafc",
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 12,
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
    gap: 6,
    marginBottom: 12,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 6,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 5,
    padding: 7,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiTitle: {
    fontSize: 6.8,
    color: "#64748b",
    textTransform: "uppercase",
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  kpiValue: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  kpiSub: {
    fontSize: 6.8,
    color: "#64748b",
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    color: "#0f172a",
    letterSpacing: 0.4,
    marginBottom: 5,
    marginTop: 4,
  },
  table: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 12,
  },
  thead: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    paddingVertical: 5.5,
    paddingHorizontal: 7,
  },
  th: {
    color: "#ffffff",
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    paddingRight: 4,
  },
  tr: {
    flexDirection: "row",
    paddingVertical: 4.5,
    paddingHorizontal: 7,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  trAlt: {
    backgroundColor: "#f8fafc",
  },
  trTotal: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    paddingVertical: 5.5,
    paddingHorizontal: 7,
  },
  td: {
    fontSize: 7.2,
    color: "#334155",
    paddingRight: 4,
  },
  tdBold: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    paddingRight: 4,
  },
  tdGreen: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
    paddingRight: 4,
  },
  tdRed: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#b91c1c",
    paddingRight: 4,
  },
  tdTotal: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    paddingRight: 4,
  },
  emptyRow: {
    paddingVertical: 14,
    textAlign: "center",
    fontSize: 8,
    color: "#64748b",
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 5,
  },
  footerText: {
    fontSize: 7,
    color: "#94a3b8",
  },
});

function chunkArray<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function resolveCell(raw: string | ReportPDFCell | undefined): ReportPDFCell {
  if (!raw) return { value: "—", tone: "default" };
  if (typeof raw === "string") return { value: raw, tone: "default" };
  return raw;
}

function renderDataTable(
  title: string,
  columns: ReportPDFColumn[],
  rows: ReportPDFRow[],
  totalsRow?: ReportPDFRow,
) {
  return (
    <View key={title}>
      <Text style={S.sectionHeading}>{title}</Text>
      <View style={S.table}>
        <View style={S.thead} fixed>
          {columns.map((col) => (
            <Text
              key={col.key}
              style={[
                S.th,
                { width: col.width, textAlign: col.align || "left" },
              ]}
            >
              {col.label}
            </Text>
          ))}
        </View>

        {rows.length === 0 ? (
          <Text style={S.emptyRow}>No records found.</Text>
        ) : (
          rows.map((row, idx) => (
            <View
              key={idx}
              style={[S.tr, idx % 2 === 1 ? S.trAlt : {}]}
              wrap={false}
            >
              {columns.map((col) => {
                const cell = resolveCell(row[col.key]);
                const baseStyle =
                  cell.tone === "positive"
                    ? S.tdGreen
                    : cell.tone === "negative"
                      ? S.tdRed
                      : cell.tone === "bold"
                        ? S.tdBold
                        : S.td;
                return (
                  <Text
                    key={col.key}
                    style={[
                      baseStyle,
                      { width: col.width, textAlign: col.align || "left" },
                    ]}
                  >
                    {cell.value}
                  </Text>
                );
              })}
            </View>
          ))
        )}

        {totalsRow && (
          <View style={S.trTotal} wrap={false}>
            {columns.map((col) => {
              const cell = resolveCell(totalsRow[col.key]);
              return (
                <Text
                  key={col.key}
                  style={[
                    S.tdTotal,
                    { width: col.width, textAlign: col.align || "left" },
                  ]}
                >
                  {cell.value}
                </Text>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

export const GenericReportPDFDocument: React.FC<
  GenericReportPDFDocumentProps
> = ({
  logoBase64,
  title,
  subtitle,
  metaItems,
  generatedAt,
  kpis,
  summarySections = [],
  tableTitle,
  columns,
  rows,
  totalsRow,
  orientation = "portrait",
}) => {
  const kpiRows = chunkArray(kpis, 4);

  return (
    <Document>
      <Page size="A4" orientation={orientation} style={S.page} wrap>
        <View style={S.headerBand} fixed>
          <View style={S.headerLeft}>
            {logoBase64 && <Image src={logoBase64} style={S.logo} />}
            <View>
              <Text style={S.companyName}>{companyConfig.name}</Text>
              <Text style={S.companyTagline}>{companyConfig.tagline}</Text>
            </View>
          </View>
          <View style={S.headerRight}>
            <Text style={S.docTitle}>{title}</Text>
            <Text style={S.periodText}>{subtitle}</Text>
          </View>
        </View>
        <View style={S.accentStripe} fixed />

        <View style={S.content}>
          <View style={S.metaBar}>
            {metaItems.map((m) => (
              <Text key={m.label} style={S.metaLabel}>
                {m.label}: <Text style={S.metaValue}>{m.value}</Text>
              </Text>
            ))}
            <Text style={S.metaLabel}>
              Generated: <Text style={S.metaValue}>{generatedAt}</Text>
            </Text>
          </View>

          {kpiRows.length > 0 && (
            <View style={S.kpiGrid}>
              {kpiRows.map((rowCards, rIdx) => (
                <View key={rIdx} style={S.kpiRow}>
                  {rowCards.map((card) => (
                    <View key={card.label} style={S.kpiCard}>
                      <Text style={S.kpiTitle}>{card.label}</Text>
                      <Text
                        style={[
                          S.kpiValue,
                          card.tone === "positive"
                            ? { color: "#15803d" }
                            : card.tone === "negative"
                              ? { color: "#b91c1c" }
                              : {},
                        ]}
                      >
                        {card.value}
                      </Text>
                      {card.sub && <Text style={S.kpiSub}>{card.sub}</Text>}
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}

          {summarySections.map((sec) =>
            renderDataTable(sec.title, sec.columns, sec.rows),
          )}

          {renderDataTable(tableTitle, columns, rows, totalsRow)}
        </View>

        <View style={S.footer} fixed>
          <Text style={S.footerText}>
            {companyConfig.name} ERP • {companyConfig.addressLine1} •{" "}
            {companyConfig.email}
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
