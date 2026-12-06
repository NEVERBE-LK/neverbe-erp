import type { Timestamp } from "./Timestamp";

export type ItemAdjustmentType =
  | "add"
  | "remove"
  | "damage"
  | "return"
  | "transfer";

export type AdjustmentType = ItemAdjustmentType | "mixed";

export interface AdjustmentItem {
  type?: ItemAdjustmentType;
  productId: string;
  productName: string;
  variantId?: string;
  variantName?: string;
  size: string;
  quantity: number;
  stockId: string;
  stockName?: string;
  destinationStockId?: string; // For transfers
  destinationStockName?: string;
}

export interface InventoryAdjustment {
  id?: string;
  type: AdjustmentType;
  items: AdjustmentItem[];
  reason: string;
  notes?: string;
  adjustedBy?: string;
  adjustedByName?: string;
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: Timestamp | string;
  rejectedBy?: string;
  rejectedByName?: string;
  rejectedAt?: Timestamp | string;
  status: AdjustmentStatus;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, string> = {
  add: "Stock Addition",
  remove: "Stock Removal",
  damage: "Damaged Goods",
  return: "Customer Return",
  transfer: "Stock Transfer",
  mixed: "Mixed Types",
};

export const ADJUSTMENT_TYPE_COLORS: Record<AdjustmentType, string> = {
  add: "bg-emerald-50 text-emerald-700 border-emerald-200",
  remove: "bg-rose-50 text-rose-700 border-rose-200",
  damage: "bg-amber-50 text-amber-700 border-amber-200",
  return: "bg-blue-50 text-blue-700 border-blue-200",
  transfer: "bg-purple-50 text-purple-700 border-purple-200",
  mixed: "bg-slate-100 text-slate-800 border-slate-300",
};

export type AdjustmentStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED";

export const ADJUSTMENT_STATUS_LABELS: Record<AdjustmentStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const ADJUSTMENT_STATUS_COLORS: Record<AdjustmentStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  SUBMITTED: "bg-blue-100 text-blue-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};
