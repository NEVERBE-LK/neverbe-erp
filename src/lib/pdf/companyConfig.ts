// ─────────────────────────────────────────────────────────────
// Company Configuration — single source of truth for PDF branding
// Update this file to change company details across ALL reports.
// ─────────────────────────────────────────────────────────────

export interface CompanyConfig {
  name: string;
  tagline: string;
  addressLine1: string;
  addressLine2?: string;
  phone: string;
  email: string;
  website: string;
  /** Primary brand color (hex) used in PDF headers and accents */
  primaryColor: string;
  /** Secondary/accent color (hex) */
  accentColor: string;
}

export const companyConfig: CompanyConfig = {
  name: "neverbe.",
  tagline: "Shoes & Clothing ERP",
  addressLine1: "330/4/10, New Kandy Road, Delgoda",
  addressLine2: "Gampaha, Sri Lanka",
  phone: "+94 70 520 8999",
  email: "info@neverbe.lk",
  website: "www.neverbe.lk",
  primaryColor: "#183d2b", // Botanical Pine
  accentColor: "#183d2b", // Botanical Pine
};

/**
 * Returns the absolute URL for the company logo.
 * The logo is expected at /public/logo.png
 */
export const getLogoUrl = (): string => `${window.location.origin}/logo.png`;
