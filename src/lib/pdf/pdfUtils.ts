import html2canvas from "html2canvas";
import { getLogoUrl } from "./companyConfig";

export async function fetchLogoBase64(): Promise<string | null> {
  try {
    const res = await fetch(getLogoUrl());
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function renderSvgToPngDataUrl(svgEl: SVGSVGElement): Promise<string | null> {
  try {
    const rect = svgEl.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), Number(svgEl.getAttribute("width")) || 600);
    const height = Math.max(Math.round(rect.height), Number(svgEl.getAttribute("height")) || 260);
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));

    const svgString = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
      });
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

export async function captureElementAsImage(
  elementId: string,
): Promise<string | null> {
  const el = document.getElementById(elementId);
  if (!el) return null;

  const svg =
    (el.querySelector("svg.recharts-surface") as SVGSVGElement | null) ||
    (el.querySelector("svg") as SVGSVGElement | null);
  if (svg) {
    const png = await renderSvgToPngDataUrl(svg);
    if (png) return png;
  }

  try {
    const canvas = await html2canvas(el, {
      backgroundColor: "#ffffff",
      scale: 2,
      useCORS: true,
      logging: false,
    });
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export function formatGeneratedTimestamp(): string {
  return new Date().toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
