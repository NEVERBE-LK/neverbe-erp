import { pdf } from "@react-pdf/renderer";
import React from "react";
import { PNLPDFDocument, PNLPDFDocumentProps } from "./PNLPDFDocument";
import { fetchLogoBase64, formatGeneratedTimestamp } from "./pdfUtils";

export async function generatePNLPDFPreview(
  options: Omit<PNLPDFDocumentProps, "logoBase64" | "generatedAt"> & {
    filename?: string;
  },
): Promise<{ blobUrl: string; filename: string }> {
  const logoBase64 = await fetchLogoBase64();
  const generatedAt = formatGeneratedTimestamp();

  const doc = (
    <PNLPDFDocument
      logoBase64={logoBase64}
      generatedAt={generatedAt}
      periodLabel={options.periodLabel}
      report={options.report}
    />
  );

  const blob = await pdf(doc).toBlob();
  const blobUrl = URL.createObjectURL(blob);
  const rawName = options.filename || "pnl_statement";
  const filename = rawName.endsWith(".pdf") ? rawName : `${rawName}.pdf`;
  return { blobUrl, filename };
}
