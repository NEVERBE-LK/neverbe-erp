import * as XLSX from "xlsx";
import toast from "react-hot-toast";

export interface ExcelSheetSpec {
  name: string;
  rows: (string | number)[][];
  colWidths?: number[];
}

/** Exports a multi-sheet Excel workbook with consistent column sizing. */
export function exportReportWorkbook(
  sheets: ExcelSheetSpec[],
  filename: string,
): void {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows);
    if (sheet.colWidths?.length) {
      ws["!cols"] = sheet.colWidths.map((wch) => ({ wch }));
    }
    XLSX.utils.book_append_sheet(wb, ws, sheet.name.slice(0, 31));
  }
  const safeName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, safeName);
  toast.success("Excel exported!");
}
