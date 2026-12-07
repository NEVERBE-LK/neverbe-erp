import { useEffect, useState } from "react";
import toast from "react-hot-toast";

/** Manages generated PDF blob URLs and modal preview lifecycle cleanly. */
export function useReportPDFPreview(defaultFilename: string) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFilename, setPreviewFilename] = useState(defaultFilename);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const closePreview = () => {
    setPreviewOpen(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const openPreview = async (
    label: string,
    build: () => Promise<{ blobUrl: string; filename: string }>,
  ) => {
    const toastId = toast.loading(`Generating ${label} PDF preview...`);
    try {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const { blobUrl, filename } = await build();
      setPreviewUrl(blobUrl);
      setPreviewFilename(filename);
      setPreviewOpen(true);
      toast.dismiss(toastId);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF preview", { id: toastId });
    }
  };

  return {
    previewOpen,
    previewUrl,
    previewFilename,
    openPreview,
    closePreview,
  };
}
