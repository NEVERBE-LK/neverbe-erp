import React from "react";
import { Modal, Button } from "antd";
import { IconDownload, IconPrinter, IconX } from "@tabler/icons-react";

interface ReportPDFPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  pdfUrl: string | null;
  downloadFilename: string;
  onNativePrint?: () => void;
}

export const ReportPDFPreviewModal: React.FC<ReportPDFPreviewModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  pdfUrl,
  downloadFilename,
  onNativePrint,
}) => {
  const handleDownload = () => {
    if (!pdfUrl) return;
    const anchor = document.createElement("a");
    anchor.href = pdfUrl;
    anchor.download = downloadFilename.endsWith(".pdf")
      ? downloadFilename
      : `${downloadFilename}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handlePrint = () => {
    if (onNativePrint) {
      onNativePrint();
      return;
    }
    window.print();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width="85vw"
      style={{ maxWidth: 1080 }}
      centered
      closable={false}
      destroyOnHidden
      styles={{ body: { padding: 0 } }}
      wrapClassName="no-print"
    >
      {/* Modal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-brand text-white rounded-t-lg">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/70 block">
            PDF Report Preview
          </span>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white m-0 font-mono">
              {title}
            </h3>
            {subtitle && (
              <span className="text-[11px] font-mono text-white/90 px-2 py-0.5 rounded bg-white/15">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            icon={<IconPrinter size={15} />}
            onClick={handlePrint}
            className="bg-white/12 hover:bg-white/20 text-white border-white/20 font-bold text-xs rounded-lg h-9 px-3.5 flex items-center gap-1.5"
          >
            Print
          </Button>
          <Button
            type="primary"
            icon={<IconDownload size={15} />}
            onClick={handleDownload}
            disabled={!pdfUrl}
            className="bg-card hover:bg-surface !text-brand border-none font-bold text-xs rounded-lg h-9 px-4 flex items-center gap-1.5"
          >
            Download PDF
          </Button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors cursor-pointer border-none bg-transparent ml-1"
          >
            <IconX size={18} />
          </button>
        </div>
      </div>

      {/* PDF Iframe Container */}
      <div className="w-full h-[76vh] bg-panel overflow-hidden rounded-b-lg">
        {pdfUrl ? (
          <iframe
            src={pdfUrl}
            title={`${title} Preview`}
            className="w-full h-full border-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-text-muted">
            Generating PDF preview...
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ReportPDFPreviewModal;
