export interface Payment {
  amount: number;
  paymentMethod: string;
  paymentMethodId?: string;
  paymentType?: string; // SALE, DELIVERY_FEE, COD_SETTLEMENT, EXCHANGE_TOPUP
  id: string;
  cardNumber: string;
  referenceId?: string;
  bankAccountId?: string;
  notes?: string;
  recordedBy?: string;
  recordedByName?: string;
  createdAt?: string;
}
