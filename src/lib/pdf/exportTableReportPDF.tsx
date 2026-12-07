import { pdf } from "@react-pdf/renderer";
import React from "react";
import {
  GenericReportPDFDocument,
  GenericReportPDFDocumentProps,
} from "./GenericReportPDFDocument";
import { fetchLogoBase64, formatGeneratedTimestamp } from "./pdfUtils";

export async function generateTableReportPDFPreview(
  options: Omit<
    GenericReportPDFDocumentProps,
    "logoBase64" | "generatedAt"
  > & {
    filename: string;
  },
): Promise<{ blobUrl: string; filename: string }> {
  const logoBase64 = await fetchLogoBase64();
  const doc = (
    <GenericReportPDFDocument
      {...options}
      logoBase64={logoBase64}
      generatedAt={formatGeneratedTimestamp()}
    />
  );

  const blob = await pdf(doc).toBlob();
  const blobUrl = URL.createObjectURL(blob);
  const filename = options.filename.endsWith(".pdf")
    ? options.filename
    : `${options.filename}.pdf`;
  return { blobUrl, filename };
}
