import { pdf } from "@react-pdf/renderer";
import React from "react";
import {
  DailySalesPDFDocument,
  DailySalesSummaryData,
} from "./DailySalesPDFDocument";
import {
  captureElementAsImage,
  fetchLogoBase64,
  formatGeneratedTimestamp,
} from "./pdfUtils";

export async function generateDailySalesPDFPreview(options: {
  from: string;
  to: string;
  statusFilter: string;
  summary: DailySalesSummaryData;
}): Promise<{ blobUrl: string; filename: string }> {
  const [logoBase64, revImg, volImg] = await Promise.all([
    fetchLogoBase64(),
    captureElementAsImage("daily-sales-trend-chart"),
    captureElementAsImage("daily-sales-volume-chart"),
  ]);

  const charts: { title: string; imageBase64: string }[] = [];
  if (revImg) charts.push({ title: "Daily Revenue Trend", imageBase64: revImg });
  if (volImg) charts.push({ title: "Daily Items Volume", imageBase64: volImg });

  const periodLabel = `${options.from} – ${options.to}`;
  const doc = (
    <DailySalesPDFDocument
      logoBase64={logoBase64}
      periodLabel={periodLabel}
      statusFilter={options.statusFilter}
      generatedAt={formatGeneratedTimestamp()}
      summary={options.summary}
      charts={charts}
    />
  );

  const blob = await pdf(doc).toBlob();
  const blobUrl = URL.createObjectURL(blob);
  const filename = `daily_sales_summary_${options.from}_to_${options.to}.pdf`;
  return { blobUrl, filename };
}
