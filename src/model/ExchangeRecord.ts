import type { Timestamp } from "./Timestamp";

export interface ExchangeItem {
  itemId: string;
  variantId: string;
  name: string;
  variantName: string;
  size: string;
  quantity: number;
  price: number;
  discount: number;
  bPrice?: number; // Buying price for profit tracking
  condition?: "RESTOCKABLE" | "DAMAGED" | string;
  restocked?: boolean;
}

export interface ExchangeRecord {
  id: string;
  originalOrderId: string;
  originalOrderDocId?: string;
  stockId: string;
  returnedItems: ExchangeItem[];
  replacementItems: ExchangeItem[];
  returnTotal: number;
  replacementTotal: number;
  priceDifference: number; // + = customer pays more, - = credit/refund issued
  creditIssued?: number;
  creditNoteId?: string;
  paymentMethod?: string;
  paymentReceived?: number;
  refundGiven?: number;
  refundMethod?: string;
  status: "pending" | "completed" | "cancelled" | string;
  processedBy: string;
  processedByName?: string;
  notes?: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface ExchangeRequest {
  originalOrderId: string;
  stockId: string;
  returnedItems: ExchangeItem[];
  replacementItems: ExchangeItem[];
  paymentMethod?: string;
  notes?: string;
}
