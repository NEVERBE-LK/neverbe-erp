import type { Timestamp } from "./Timestamp";
import { OrderItem } from "./OrderItem";
import { Customer } from "./Customer";
import { Payment } from "./Payment";
import { ExchangeRecord } from "./ExchangeRecord";

export interface OrderStatusHistoryItem {
  fromStatus?: string;
  status: string;
  paymentStatus?: string;
  actionType?: string;
  actorRef?: string;
  actorName?: string;
  actorRole?: string;
  reason?: string;
  notes?: string;
  metadata?: Record<string, any>;
  date: Timestamp | string;
}

export interface OrderReturnItem {
  itemId: string;
  variantId: string;
  name: string;
  variantName?: string;
  size?: string;
  quantity: number;
  unitPrice: number;
  buyingPrice?: number;
  discount: number;
  lineTotal: number;
  condition: "RESTOCKABLE" | "DAMAGED" | string;
  restocked: boolean;
  stockId?: string;
}

export interface OrderReturn {
  id: string;
  orderId: string;
  returnType: "CUSTOMER_RETURN" | "RTO" | string;
  status: string;
  reason?: string;
  notes?: string;
  returnTotal: number;
  refundAmount: number;
  restockedQty: number;
  damagedQty: number;
  stockId?: string;
  creditNoteId?: string;
  processedBy?: string;
  processedByName?: string;
  items: OrderReturnItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreditNote {
  id: string;
  orderId: string;
  returnId?: string;
  exchangeId?: string;
  type: "RETURN_REFUND" | "CANCEL_REFUND" | "VOID_REFUND" | "EXCHANGE_CREDIT" | string;
  amount: number;
  refundMethod: "CASH" | "BANK_TRANSFER" | "CARD_IPG" | "STORE_CREDIT" | string;
  bankAccountId?: string;
  bankAccountName?: string;
  referenceNo?: string;
  reason?: string;
  notes?: string;
  status: string;
  issuedBy?: string;
  issuedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  userId: string | null;
  orderId: string;
  paymentId: string;
  items: OrderItem[];
  paymentStatus: string;
  paymentMethod: string;
  paymentMethodId: string;
  total: number;
  paidAmount?: number;
  refundedAmount?: number;
  netTotal?: number;
  balanceDue?: number;
  invoiceLocked?: boolean;
  status: string;
  shippingFee: number;
  transactionFeeCharge: number;
  fee: number;
  customer?: Customer;
  deliveryInstructions?: string;
  discount: number;
  from: string;
  sourceName?: string;
  storeName?: string;
  stockId?: string;
  paymentReceived?: Payment[];
  sendNotification?: boolean;

  // Promotion & Coupon tracking
  couponCode?: string;
  appliedCouponId?: string | null;
  appliedPromotionId?: string | null;
  appliedPromotionIds?: string[];
  couponDiscount?: number;
  promotionDiscount?: number;

  // Order Tracking & Lifecycle Timestamps
  trackingNumber?: string;
  courier?: string;
  estimatedDelivery?: Timestamp | string;
  shippedAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  cancellationNotes?: string;
  statusHistory?: OrderStatusHistoryItem[];

  restockedAt?: Timestamp | string;
  restocked?: boolean;
  cleanupProcessed?: boolean;
  returnReason?: string;
  returnNotes?: string;

  // Anti-Spam & Risk Protection
  riskStatus?: "NORMAL" | "HIGH_RISK";
  ipqsFraudScore?: number;
  ipqsRiskLevel?: string;
  ipqsLineType?: string;
  ipqsReasons?: string[];
  deliveryFeePrepaid?: boolean;
  deliveryFeeTxnId?: string;

  // Authoritative Backend Actions & Linked Documents
  allowedActions?: string[];
  returns?: OrderReturn[];
  creditNotes?: CreditNote[];
  exchanges?: ExchangeRecord[];

  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}
