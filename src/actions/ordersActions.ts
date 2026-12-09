import api from "@/lib/api";
import { Order } from "@/model/Order";

const extractErr = (e: unknown): Error => {
  const err = e as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return new Error(err.response?.data?.message ?? err.message ?? "Request failed");
};

export const fetchOrdersAction = async (page: number, size: number) => {
  try {
    const response = await api.get(`/api/v1/erp/orders?size=${size}&page=${page}`);
    return response.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const updateAOrderAction = async (order: Order) => {
  try {
    const formData = new FormData();
    formData.append("data", JSON.stringify(order));
    const response = await api.put(`/api/v1/erp/orders/${order.orderId}`, formData);
    return response.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const confirmOrderAction = async (
  orderId: string,
  payload: { overrideHighRisk?: boolean; reason?: string; notes?: string; sendNotification?: boolean }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/confirm`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const shipOrderAction = async (
  orderId: string,
  payload: {
    courier: string;
    trackingNumber: string;
    estimatedDelivery?: string;
    notes?: string;
    sendNotification?: boolean;
  }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/ship`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const deliverOrderAction = async (
  orderId: string,
  payload: { markPaid?: boolean; autoCompleteIfPaid?: boolean; notes?: string; sendNotification?: boolean }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/deliver`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const completeOrderAction = async (
  orderId: string,
  payload: { notes?: string; sendNotification?: boolean }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/complete`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const recordOrderPaymentAction = async (
  orderId: string,
  payload: {
    amount?: number;
    paymentMethod?: string;
    paymentMethodId?: string;
    paymentType?: string;
    referenceId?: string;
    cardNumber?: string;
    bankAccountId?: string;
    notes?: string;
    markDeliveryPrepaid?: boolean;
    markPaymentFailed?: boolean;
    autoAdvanceStatus?: boolean;
    sendNotification?: boolean;
  }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/payments`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const cancelOrderAction = async (
  orderId: string,
  payload: {
    reason: string;
    notes?: string;
    restock?: boolean;
    refundMethod?: string;
    bankAccountId?: string;
    referenceNo?: string;
    isVoid?: boolean;
    sendNotification?: boolean;
  }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/cancel`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const getOrderReturnableAction = async (orderId: string) => {
  try {
    const res = await api.get(`/api/v1/erp/orders/${orderId}/returnable`);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const processOrderReturnAction = async (
  orderId: string,
  payload: {
    returnType: "CUSTOMER_RETURN" | "RTO";
    reason: string;
    notes?: string;
    stockId?: string;
    items: Array<{
      itemId: string;
      variantId: string;
      size: string;
      quantity: number;
      condition: "RESTOCKABLE" | "DAMAGED";
    }>;
    refundAmount?: number;
    refundMethod?: string;
    bankAccountId?: string;
    referenceNo?: string;
    sendNotification?: boolean;
  }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/returns`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const processOrderExchangeAction = async (
  orderId: string,
  payload: {
    stockId?: string;
    returnedItems: Array<{
      itemId: string;
      variantId: string;
      name: string;
      variantName?: string;
      size: string;
      quantity: number;
      price: number;
      discount: number;
      condition: "RESTOCKABLE" | "DAMAGED";
    }>;
    replacementItems: Array<{
      itemId: string;
      variantId: string;
      name: string;
      variantName?: string;
      size: string;
      quantity: number;
      price: number;
      discount: number;
    }>;
    paymentMethod?: string;
    paymentReceived?: number;
    refundMethod?: string;
    bankAccountId?: string;
    referenceNo?: string;
    notes?: string;
    overrideWindow?: boolean;
    overrideReason?: string;
    sendNotification?: boolean;
  }
) => {
  try {
    const res = await api.post(`/api/v1/erp/orders/${orderId}/exchanges`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const updateOrderCustomerAction = async (
  orderId: string,
  payload: { customer?: Order["customer"]; deliveryInstructions?: string }
) => {
  try {
    const res = await api.patch(`/api/v1/erp/orders/${orderId}/customer`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};

export const updateOrderItemsAction = async (
  orderId: string,
  payload: { items: Order["items"]; shippingFee?: number; discount?: number }
) => {
  try {
    const res = await api.patch(`/api/v1/erp/orders/${orderId}/items`, payload);
    return res.data;
  } catch (e: unknown) {
    throw extractErr(e);
  }
};
