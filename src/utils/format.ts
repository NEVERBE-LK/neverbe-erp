/**
 * Formats a product variant name for display in uppercase across the ERP.
 */
export const formatVariantName = (name?: string | null): string => {
  if (!name) return "";
  return name.trim().toUpperCase();
};
