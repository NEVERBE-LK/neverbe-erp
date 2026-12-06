import api from "@/lib/api";
import React, { useEffect, useState } from "react";
import { Order } from "@/model/Order";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { Table, Timeline, Button as AntButton, Divider, Image, Steps, Tag } from "antd";
import Spinner from "@/pages/components/shared/Spinner";
import {
  IconEdit,
  IconPrinter,
  IconCoin,
  IconPackage,
  IconCreditCard,
  IconTruck,
  IconBuildingStore,
  IconShieldCheck,
  IconShieldX,
  IconLock,
  IconUser,
  IconMail,
  IconPhone,
  IconRotate,
  IconCircleX,
  IconCheck,
  IconArrowsExchange,
  IconReceiptRefund,
  IconHistory,
} from "@tabler/icons-react";

import { OrderExchangeHistory } from "../../components/OrderExchangeHistory";
import CommunicationHub from "../../components/CommunicationHub";
import { InvoicePreviewModal } from "../../components/InvoicePreviewModal";
import { formatSLDateTime } from "@/utils/dateUtils";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";
import { ProcessOrderModal } from "@/pages/orders/components/ProcessOrderModal";
import { ProcessPaymentModal } from "@/pages/orders/components/ProcessPaymentModal";
import { ProcessReturnModal } from "@/pages/orders/components/ProcessReturnModal";
import { ProcessCancelModal } from "@/pages/orders/components/ProcessCancelModal";
import { ProcessExchangeModal } from "@/pages/orders/components/ProcessExchangeModal";
import { EditCustomerModal } from "@/pages/orders/components/EditCustomerModal";
import { EditOrderItemsModal } from "@/pages/orders/components/EditOrderItemsModal";
import { confirmOrderAction, deliverOrderAction, completeOrderAction } from "@/actions/ordersActions";

const OrderView = ({ orderId }: { orderId: string }) => {
  const [order, setOrder] = useState<Order | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [trackingHistory, setTrackingHistory] = useState<any[]>([]);
  const [loadingTracking, setLoadingTracking] = useState(false);
  const [stocks, setStocks] = useState<Record<string, any>[]>([]);
  const [itemImages, setItemImages] = useState<Record<string, string>>({});
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isSpammerBlacklisted, setIsSpammerBlacklisted] = useState(false);

  // Workflow Modals State
  const [isProcessPaymentOpen, setIsProcessPaymentOpen] = useState(false);
  const [isProcessOrderOpen, setIsProcessOrderOpen] = useState(false);
  const [isProcessReturnOpen, setIsProcessReturnOpen] = useState(false);
  const [isProcessCancelOpen, setIsProcessCancelOpen] = useState(false);
  const [isProcessExchangeOpen, setIsProcessExchangeOpen] = useState(false);
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [isEditItemsOpen, setIsEditItemsOpen] = useState(false);

  const { currentUser } = useAppSelector((state: any) => state.authSlice);
  const { showConfirmation } = useConfirmationDialog();

  const fetchOrderAndStocks = async () => {
    try {
      setLoadingOrder(true);
      const [orderRes, stocksRes] = await Promise.all([
        api.get(`/api/v1/erp/orders/${orderId}`),
        api.get("/api/v1/erp/master/stocks/dropdown").catch(() => ({ data: [] })),
      ]);
      setOrder(orderRes.data || null);
      setStocks(stocksRes.data || []);
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast.error(err.message || "Failed to fetch order");
    } finally {
      setLoadingOrder(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchOrderAndStocks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, orderId]);

  useEffect(() => {
    if (order && (order.customer?.phone || order.customer?.email)) {
      const params = new URLSearchParams();
      if (order.customer?.phone) params.append("phone", order.customer.phone);
      if (order.customer?.email) params.append("email", order.customer.email);
      api
        .get(`/api/v1/erp/spammers/check?${params.toString()}`)
        .then((res) => setIsSpammerBlacklisted(!!res.data?.isBlacklisted))
        .catch(() => {});
    }
  }, [order]);

  useEffect(() => {
    if (order && order.trackingNumber) {
      setLoadingTracking(true);
      api
        .get(`/api/v1/erp/orders/${order.orderId}/tracking`)
        .then((res) => setTrackingHistory(res.data?.data?.history || []))
        .catch(() => {})
        .finally(() => setLoadingTracking(false));
    }
  }, [order]);

  useEffect(() => {
    if (!order?.items?.length) return;
    const uniqueProductIds = Array.from(
      new Set(order.items.map((item: any) => item.itemId).filter(Boolean))
    );
    const imageMap: Record<string, string> = {};
    Promise.all(
      uniqueProductIds.map(async (productId: any) => {
        try {
          const res = await api.get(`/api/v1/erp/master/products/${productId}`);
          const product = res.data;
          if (product?.variants) {
            product.variants.forEach((v: any) => {
              if (v.images?.length > 0) {
                imageMap[`${productId}_${v.variantId}`] = v.images[0].url;
              }
            });
            if (product.thumbnail?.url) {
              imageMap[`${productId}_fallback`] = product.thumbnail.url;
            }
          }
        } catch {
          // ignore missing product
        }
      })
    ).then(() => setItemImages(imageMap));
  }, [order]);

  const handleFlagAsSpammer = () => {
    if (!order?.customer?.phone && !order?.customer?.email) {
      toast.error("Customer contact info missing");
      return;
    }
    showConfirmation({
      title: "Flag Customer as Spammer?",
      message: `Add ${order.customer?.name || "this customer"} (${order.customer?.phone || order.customer?.email}) to the Spammer Blacklist? Future COD orders will require prepaid delivery fees.`,
      confirmText: "Blacklist Customer",
      cancelText: "Cancel",
      variant: "danger",
      onSuccess: async () => {
        try {
          await api.post("/api/v1/erp/spammers", {
            name: order.customer?.name || "",
            phone: order.customer?.phone || "",
            email: order.customer?.email || "",
            address: order.customer?.address || "",
            city: order.customer?.city || "",
            reason: "Refused COD Package at Door",
            severity: "HIGH",
          });
          setIsSpammerBlacklisted(true);
          toast.success("Customer added to Spammer Blacklist!");
        } catch (err: any) {
          toast.error(err?.response?.data?.message || "Failed to flag customer as spammer");
        }
      },
    });
  };

  const handleQuickConfirm = () => {
    if (!order) return;
    const isHighRiskUnpaid =
      order.riskStatus === "HIGH_RISK" &&
      !order.deliveryFeePrepaid &&
      ((order.paymentMethod || "").toLowerCase().includes("cod") ||
        (order.paymentMethod || "").toLowerCase().includes("cash on delivery"));
    showConfirmation({
      title: isHighRiskUnpaid ? "Override High-Risk & Confirm Order?" : "Confirm Order for Packing?",
      message: isHighRiskUnpaid
        ? `Order #${order.orderId} is flagged HIGH RISK without prepaid delivery fee. Confirming will override the risk hold.`
        : `Move order #${order.orderId} from Pending to Processing and notify customer?`,
      confirmText: "Confirm Order",
      cancelText: "Cancel",
      variant: isHighRiskUnpaid ? "danger" : "default",
      onSuccess: async () => {
        try {
          setActionBusy(true);
          await confirmOrderAction(order.orderId, {
            overrideHighRisk: isHighRiskUnpaid,
            reason: isHighRiskUnpaid ? "Manager approved high-risk COD confirmation" : "Confirmed in ERP",
            sendNotification: true,
          });
          toast.success(`Order #${order.orderId} confirmed for Processing!`);
          await fetchOrderAndStocks();
        } catch (err: any) {
          toast.error(err?.message || "Failed to confirm order");
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const handleMarkDelivered = () => {
    if (!order) return;
    const isPaid = (order.paymentStatus || "").toLowerCase() === "paid";
    showConfirmation({
      title: "Mark Order as Delivered?",
      message: isPaid
        ? `Order #${order.orderId} is already Paid. Marking Delivered will automatically finalize it to Completed.`
        : `Mark order #${order.orderId} as Delivered? COD payment can be settled separately before Completion.`,
      confirmText: "Mark Delivered",
      cancelText: "Cancel",
      variant: "default",
      onSuccess: async () => {
        try {
          setActionBusy(true);
          await deliverOrderAction(order.orderId, {
            autoCompleteIfPaid: true,
            sendNotification: true,
          });
          toast.success(`Order #${order.orderId} marked Delivered!`);
          await fetchOrderAndStocks();
        } catch (err: any) {
          toast.error(err?.message || "Failed to mark delivered");
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const handleMarkCompleted = () => {
    if (!order) return;
    showConfirmation({
      title: "Finalize Order as Completed?",
      message: `Confirm order #${order.orderId} is fully settled and closed as Completed?`,
      confirmText: "Complete Order",
      cancelText: "Cancel",
      variant: "default",
      onSuccess: async () => {
        try {
          setActionBusy(true);
          await completeOrderAction(order.orderId, { sendNotification: true });
          toast.success(`Order #${order.orderId} marked Completed!`);
          await fetchOrderAndStocks();
        } catch (err: any) {
          toast.error(err?.message || "Failed to complete order");
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  if (loadingOrder) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="large" tip="Loading Order Details..." />
      </div>
    );
  }

  const allowed = order?.allowedActions || [];
  const canDo = (act: string) => allowed.includes(act);
  const isStore = (order?.from || "").toLowerCase() === "store";

  const subtotal =
    order?.items?.reduce((acc, item) => acc + (item.price || 0) * (item.quantity || 1), 0) || 0;
  const itemDiscountTotal =
    order?.items?.reduce((acc, item) => acc + (item.discount || 0) * (item.quantity || 1), 0) || 0;
  const couponDiscount = order?.couponDiscount || 0;
  const promotionDiscount = order?.promotionDiscount || 0;
  const manualDiscount = Math.max(
    0,
    (order?.discount || 0) - couponDiscount - promotionDiscount - itemDiscountTotal
  );
  const fee = order?.fee || 0;
  const shippingFee = order?.shippingFee || 0;
  const paidAmount = order?.paidAmount ?? 0;
  const refundedAmount = order?.refundedAmount ?? 0;
  const balanceDue = order?.balanceDue ?? Math.max(0, (order?.total || 0) - paidAmount);
  const netTotal = order?.netTotal ?? order?.total ?? 0;
  const isCOD =
    (order?.paymentMethod || "").toLowerCase().includes("cod") ||
    (order?.paymentMethod || "").toLowerCase().includes("cash on delivery");

  const getPaymentStatusBadge = (status?: string) => {
    const st = (status || "").toLowerCase();
    const map: Record<string, string> = {
      paid: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/60",
      "partially paid": "bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border-cyan-200/60",
      pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/60",
      failed: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/60",
      "partially refunded": "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200/60",
      refunded: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200/60",
      voided: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300",
      cancelled: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300",
    };
    const cls = map[st] || "bg-slate-100 text-slate-600 border-slate-200";
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border font-mono ${cls}`}>
        {(status || "UNKNOWN").toUpperCase()}
      </span>
    );
  };

  const getOrderStatusBadge = (status?: string) => {
    const st = (status || "").toLowerCase();
    const map: Record<string, string> = {
      completed: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/60",
      delivered: "bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border-teal-200/60",
      shipped: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200/60",
      processing: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200/60",
      pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/60",
      cancelled: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300",
      returned: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200/60",
      "refused (rto)": "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/60",
    };
    const cls = map[st] || "bg-amber-50 text-amber-700 border-amber-200";
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border font-mono ${cls}`}>
        {(status || "PENDING").toUpperCase()}
      </span>
    );
  };

  const webStepIndex = (() => {
    switch ((order?.status || "").toLowerCase()) {
      case "pending":
        return 0;
      case "processing":
        return 1;
      case "shipped":
        return 2;
      case "delivered":
        return 3;
      case "completed":
        return 4;
      default:
        return -1;
    }
  })();

  const getInitials = (name?: string) => {
    if (!name) return "C";
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const columns = [
    {
      title: "Product Item",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: Record<string, any>) => {
        const key = `${record.itemId}_${record.variantId}`;
        const imageUrl = itemImages[key] || itemImages[`${record.itemId}_fallback`] || "";
        return (
          <div className="flex items-center gap-3">
            {imageUrl ? (
              <div className="w-11 h-11 rounded-lg overflow-hidden border border-card-border dark:border-card-border-dark flex-shrink-0 flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                <Image src={imageUrl} alt={text} width={44} height={44} className="object-cover rounded-lg" />
              </div>
            ) : (
              <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-text-sub flex-shrink-0 border border-card-border dark:border-card-border-dark">
                <IconPackage size={18} />
              </div>
            )}
            <div>
              <span className="font-bold text-xs text-text-main dark:text-text-main-dark block">{text}</span>
              {record.isComboItem && (
                <span className="inline-block text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-200/60 rounded px-1.5 py-0.5 mt-1 uppercase font-mono">
                  BIN: {record.comboName}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Variant",
      dataIndex: "variantName",
      key: "variantName",
      render: (text: string) =>
        text ? <span className="text-xs font-semibold text-text-sub">{text}</span> : <span>—</span>,
    },
    {
      title: "Size",
      dataIndex: "size",
      key: "size",
      align: "center" as const,
      render: (size: string) => (
        <span className="inline-block text-[10px] font-bold text-text-sub bg-slate-100 dark:bg-slate-800 border border-card-border rounded px-2 py-0.5 uppercase font-mono">
          {size || "—"}
        </span>
      ),
    },
    {
      title: "Qty",
      dataIndex: "quantity",
      key: "quantity",
      align: "center" as const,
      render: (qty: number) => <span className="font-bold text-xs font-mono">{qty}</span>,
    },
    {
      title: "Price",
      dataIndex: "price",
      key: "price",
      align: "right" as const,
      render: (price: number, record: Record<string, any>) => (
        <span className="font-mono text-xs font-bold">
          Rs {(price - (record.discount || 0)).toLocaleString()}
        </span>
      ),
    },
    {
      title: "Line Total",
      key: "total",
      align: "right" as const,
      render: (_: unknown, record: Record<string, any>) => (
        <span className="font-mono text-xs font-bold">
          Rs {((record.quantity || 0) * ((record.price || 0) - (record.discount || 0))).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 flex flex-col">
      {/* CARD 1: Lifecycle Stepper, Guided Actions & Order Metadata */}
      <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-6">
        {/* Visual Lifecycle Stepper */}
        {!isStore && webStepIndex >= 0 && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-card-border dark:border-card-border-dark">
            <Steps
              size="small"
              current={webStepIndex}
              items={[
                { title: "Pending" },
                { title: "Processing" },
                { title: "Shipped" },
                { title: "Delivered" },
                { title: "Completed" },
              ]}
            />
          </div>
        )}

        {/* High Risk Banner */}
        {(order?.riskStatus === "HIGH_RISK" || order?.ipqsFraudScore !== undefined) && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Fraud Risk Score: {order.ipqsFraudScore ?? 85} / 100 ({order.ipqsRiskLevel || "HIGH"})
              </div>
              {order.ipqsReasons && order.ipqsReasons.length > 0 && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{order.ipqsReasons.join(" • ")}</p>
              )}
            </div>
            {isCOD && (
              <Tag color={order.deliveryFeePrepaid ? "green" : "red"} className="font-mono font-bold">
                {order.deliveryFeePrepaid
                  ? `Delivery Fee Prepaid (Rs. ${shippingFee})`
                  : `Delivery Fee Pending (Rs. ${shippingFee})`}
              </Tag>
            )}
          </div>
        )}

        {/* Guided Lifecycle Action Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-card-border dark:border-card-border-dark">
          <div className="flex items-center gap-2">
            <IconShieldCheck size={18} className="text-brand dark:text-brand-dark" />
            <h3 className="text-sm font-bold text-text-main dark:text-text-main-dark uppercase tracking-wider font-mono">
              Order #{order?.orderId} ({order?.from})
            </h3>
            {order?.invoiceLocked && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold font-mono border border-slate-200 dark:border-slate-700">
                <IconLock size={12} /> Invoice Locked
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canDo("confirm") && (
              <AntButton
                type="primary"
                loading={actionBusy}
                icon={<IconCheck size={15} />}
                onClick={handleQuickConfirm}
                className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs border-none"
              >
                Confirm Order
              </AntButton>
            )}
            {canDo("ship") && (
              <AntButton
                type="primary"
                icon={<IconTruck size={15} />}
                onClick={() => setIsProcessOrderOpen(true)}
                className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs border-none"
              >
                Dispatch / Ship
              </AntButton>
            )}
            {canDo("deliver") && (
              <AntButton
                type="primary"
                loading={actionBusy}
                icon={<IconPackage size={15} />}
                onClick={handleMarkDelivered}
                className="h-9 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs border-none"
              >
                Mark Delivered
              </AntButton>
            )}
            {canDo("complete") && (
              <AntButton
                type="primary"
                loading={actionBusy}
                icon={<IconCheck size={15} />}
                onClick={handleMarkCompleted}
                className="h-9 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs border-none"
              >
                Complete Order
              </AntButton>
            )}
            {canDo("record_payment") && (
              <AntButton
                icon={<IconCreditCard size={15} />}
                onClick={() => setIsProcessPaymentOpen(true)}
                className="h-9 rounded-xl border-blue-300 bg-blue-50 text-blue-700 font-bold text-xs"
              >
                Record Payment
              </AntButton>
            )}
            {(canDo("return") || canDo("rto")) && (
              <AntButton
                icon={<IconRotate size={15} />}
                onClick={() => setIsProcessReturnOpen(true)}
                className="h-9 rounded-xl border-amber-300 bg-amber-50 text-amber-700 font-bold text-xs"
              >
                {canDo("rto") ? "Record RTO" : "Process Return"}
              </AntButton>
            )}
            {canDo("exchange") && (
              <AntButton
                icon={<IconArrowsExchange size={15} />}
                onClick={() => setIsProcessExchangeOpen(true)}
                className="h-9 rounded-xl border-indigo-300 bg-indigo-50 text-indigo-700 font-bold text-xs"
              >
                Process Exchange
              </AntButton>
            )}
            {(canDo("cancel") || canDo("void")) && (
              <AntButton
                danger
                icon={<IconCircleX size={15} />}
                onClick={() => setIsProcessCancelOpen(true)}
                className="h-9 rounded-xl font-bold text-xs"
              >
                {canDo("void") ? "Same-Day Void" : "Cancel Order"}
              </AntButton>
            )}
            {canDo("edit_customer") && (
              <AntButton
                icon={<IconUser size={15} />}
                onClick={() => setIsEditCustomerOpen(true)}
                className="h-9 rounded-xl font-bold text-xs"
              >
                Edit Customer
              </AntButton>
            )}
            {canDo("edit_items") && (
              <AntButton
                icon={<IconEdit size={15} />}
                onClick={() => setIsEditItemsOpen(true)}
                className="h-9 rounded-xl font-bold text-xs"
              >
                Edit Items
              </AntButton>
            )}
            <AntButton
              icon={<IconPrinter size={15} />}
              onClick={() => setIsInvoiceModalOpen(true)}
              className="h-9 rounded-xl font-bold text-xs"
            >
              Print PDF
            </AntButton>
            {isSpammerBlacklisted ? (
              <span className="px-3 py-1.5 rounded-xl bg-rose-100 text-rose-700 text-xs font-bold font-mono">
                ✓ Blacklisted Spammer
              </span>
            ) : (
              <AntButton danger icon={<IconShieldX size={15} />} onClick={handleFlagAsSpammer} className="h-9 rounded-xl font-bold text-xs">
                Flag Spammer
              </AntButton>
            )}
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 font-mono text-xs">
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Fulfillment Status</span>
            {getOrderStatusBadge(order?.status)}
          </div>
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Payment Status</span>
            {getPaymentStatusBadge(order?.paymentStatus)}
          </div>
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Placed At</span>
            <span className="font-bold">{formatSLDateTime(order?.createdAt) || "N/A"}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Source & Stock</span>
            <span className="font-bold uppercase">
              {order?.from || "Store"} • {stocks.find((s) => s.id === order?.stockId)?.label || order?.stockId || "Online Stock"}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Shipping Courier</span>
            <span className="font-bold">{order?.courier || "Not Dispatched"}</span>
          </div>
          <div>
            <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Waybill / Tracking #</span>
            <span className="font-bold">{order?.trackingNumber || "—"}</span>
          </div>
          {order?.shippedAt && (
            <div>
              <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Shipped At</span>
              <span className="font-bold">{formatSLDateTime(order.shippedAt)}</span>
            </div>
          )}
          {order?.deliveredAt && (
            <div>
              <span className="block text-[10px] font-bold text-text-sub uppercase mb-1">Delivered At</span>
              <span className="font-bold">{formatSLDateTime(order.deliveredAt)}</span>
            </div>
          )}
        </div>

        {/* Customer Info */}
        {order?.customer && (
          <div className="pt-6 border-t border-card-border dark:border-card-border-dark grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs font-mono">
                  {getInitials(order.customer.name)}
                </div>
                <div>
                  <span className="block font-bold">{order.customer.name}</span>
                  <span className="block text-[10px] text-text-sub font-mono">User: {order.userId || "GUEST"}</span>
                </div>
              </div>
              {order.customer.email && (
                <div className="flex items-center gap-2 text-text-sub">
                  <IconMail size={14} /> <span>{order.customer.email}</span>
                </div>
              )}
              {order.customer.phone && (
                <div className="flex items-center gap-2 text-text-sub font-mono">
                  <IconPhone size={14} /> <span>{order.customer.phone}</span>
                </div>
              )}
            </div>
            <div>
              <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">Billing Address</span>
              <p>
                {order.customer.address || "—"}
                {order.customer.city && `, ${order.customer.city}`}
              </p>
            </div>
            <div>
              <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">Shipping Destination</span>
              <p className="font-bold">{order.customer.shippingName || order.customer.name}</p>
              <p className="text-text-sub">
                {order.customer.shippingAddress || "Same as billing"}
                {order.customer.shippingCity && `, ${order.customer.shippingCity}`}
              </p>
              {order.deliveryInstructions && (
                <p className="mt-1 text-amber-700 font-semibold">Note: {order.deliveryInstructions}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CARD 2: Original Invoice Items */}
      <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-card-border dark:border-card-border-dark">
          <div className="flex items-center gap-2">
            <IconPackage size={18} className="text-brand" />
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
              Order Items ({order?.items?.length || 0})
            </h3>
          </div>
        </div>
        <Table
          scroll={{ x: 600 }}
          dataSource={order?.items || []}
          columns={columns}
          pagination={false}
          rowKey={(record, index) => `${record.itemId}_${index}`}
          size="small"
        />
      </div>

      {/* CARD 3: Finance Summary & Payments Ledger */}
      <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
          <IconCoin size={18} className="text-brand" />
          <h3 className="text-sm font-bold uppercase tracking-wider font-mono">Finance Summary & Payments Ledger</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-mono text-xs">
          <div className="space-y-2.5">
            <div className="flex justify-between">
              <span className="text-text-sub">Subtotal</span>
              <span className="font-bold">Rs {subtotal.toLocaleString()}</span>
            </div>
            {manualDiscount + itemDiscountTotal + couponDiscount + promotionDiscount > 0 && (
              <div className="flex justify-between text-rose-500">
                <span>Discounts</span>
                <span className="font-bold">-Rs {(order?.discount || 0).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-text-sub">Shipping Fee</span>
              <span>Rs {shippingFee.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-sub">Handling Fee</span>
              <span>Rs {fee.toLocaleString()}</span>
            </div>
            <Divider className="my-2" />
            <div className="flex justify-between font-bold text-sm">
              <span>Original Invoice Total</span>
              <span>Rs {(order?.total || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-blue-600 font-bold">
              <span>Paid Amount</span>
              <span>Rs {paidAmount.toLocaleString()}</span>
            </div>
            {refundedAmount > 0 && (
              <div className="flex justify-between text-purple-600 font-bold">
                <span>Refunded Amount</span>
                <span>-Rs {refundedAmount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-amber-700 font-bold">
              <span>Balance Due</span>
              <span>Rs {balanceDue.toLocaleString()}</span>
            </div>
            <div className="bg-slate-900 text-white p-3 rounded-xl flex justify-between items-center font-bold">
              <span>Net Adjusted Total</span>
              <span className="text-emerald-400">Rs {netTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-bold uppercase text-[11px] text-text-sub">Payment Ledger Entries</div>
            {order?.paymentReceived && order.paymentReceived.length > 0 ? (
              <div className="divide-y divide-card-border border border-card-border rounded-xl">
                {order.paymentReceived.map((p, idx) => (
                  <div key={idx} className="p-3 flex justify-between items-center">
                    <div>
                      <div className="font-bold">{p.paymentType || "SALE"} • {p.paymentMethod}</div>
                      <div className="text-[10px] text-text-sub">
                        {p.referenceId ? `Ref: ${p.referenceId} • ` : ""}
                        {p.createdAt ? formatSLDateTime(p.createdAt) : ""}
                      </div>
                    </div>
                    <span className="font-bold text-emerald-600">Rs {(p.amount || 0).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 border border-dashed border-card-border rounded-xl text-text-sub text-center">
                No payment ledger entries recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CARD 4: Returns & Credit Notes */}
      {((order?.returns && order.returns.length > 0) || (order?.creditNotes && order.creditNotes.length > 0)) && (
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
            <IconReceiptRefund size={18} className="text-purple-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono">Returns & Credit Notes</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 font-mono text-xs">
            {(order.returns || []).map((ret) => (
              <div key={ret.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
                <div className="flex justify-between font-bold">
                  <span>{ret.id} ({ret.returnType})</span>
                  <span>Rs {ret.returnTotal.toLocaleString()}</span>
                </div>
                <div className="text-[11px] text-text-sub">
                  Restocked: {ret.restockedQty} • Damaged: {ret.damagedQty} • Reason: {ret.reason || "—"}
                </div>
                <div className="space-y-1 pt-1 border-t border-amber-200/60">
                  {ret.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-[11px]">
                      <span>{it.name} ({it.size}) × {it.quantity} [{it.condition}]</span>
                      <span>Rs {it.lineTotal.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {(order.creditNotes || []).map((cn) => (
              <div key={cn.id} className="p-4 rounded-xl border border-purple-200 bg-purple-50/40 space-y-1.5">
                <div className="flex justify-between font-bold text-purple-800">
                  <span>{cn.id} ({cn.type})</span>
                  <span>Rs {cn.amount.toLocaleString()}</span>
                </div>
                <div className="text-[11px] text-text-sub">
                  Method: <strong>{cn.refundMethod}</strong> {cn.referenceNo ? `• Ref: ${cn.referenceNo}` : ""}
                </div>
                <div className="text-[11px] text-text-sub">
                  Status: {cn.status} • Issued: {formatSLDateTime(cn.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CARD 5: Order Audit Timeline */}
      {order?.statusHistory && order.statusHistory.length > 0 && (
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
            <IconHistory size={18} className="text-brand" />
            <h3 className="text-sm font-bold uppercase tracking-wider font-mono">Order Audit Timeline</h3>
          </div>
          <Timeline
            items={order.statusHistory.map((ev) => ({
              color: ev.status.toLowerCase().includes("cancel") || ev.status.toLowerCase().includes("rto") ? "red" : "blue",
              children: (
                <div className="font-mono text-xs space-y-0.5">
                  <div className="font-bold">
                    {ev.actionType || "UPDATE"}: {ev.fromStatus ? `${ev.fromStatus} → ` : ""}
                    {ev.status} {ev.paymentStatus ? `(${ev.paymentStatus})` : ""}
                  </div>
                  {(ev.reason || ev.notes) && (
                    <div className="text-[11px] text-text-sub">
                      {ev.reason ? `Reason: ${ev.reason}` : ""} {ev.notes ? `• ${ev.notes}` : ""}
                    </div>
                  )}
                  <div className="text-[10px] text-text-sub">
                    {ev.actorName || ev.actorRef || "System"} {ev.actorRole ? `(${ev.actorRole})` : ""} •{" "}
                    {formatSLDateTime(ev.date)}
                  </div>
                </div>
              ),
            }))}
          />
        </div>
      )}

      {/* Live Courier History + Comms + Exchange History */}
      {order?.trackingNumber && (
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-card-border dark:border-card-border-dark">
            <div className="flex items-center gap-2">
              <IconTruck size={18} className="text-brand" />
              <h3 className="text-sm font-bold uppercase tracking-wider font-mono">
                Live Courier Notifications ({order.courier || "Domex"})
              </h3>
            </div>
            <AntButton
              href={`https://domex.lk/Order-Details.php?wbno=${order.trackingNumber}`}
              target="_blank"
              size="small"
              className="text-[10px] uppercase font-bold rounded-lg h-7 px-3 font-mono"
            >
              Domex Site
            </AntButton>
          </div>
          <Spinner spinning={loadingTracking}>
            {trackingHistory.length > 0 ? (
              <Timeline
                items={[...trackingHistory].reverse().map((event) => ({
                  children: (
                    <div className="flex flex-col font-mono text-xs">
                      <span className="font-bold">{event.status}</span>
                      <span className="text-[10px] text-text-sub">{event.date}</span>
                    </div>
                  ),
                  color: event.status.toLowerCase().includes("delivered") ? "green" : "blue",
                }))}
              />
            ) : (
              <div className="text-center py-4 text-text-sub text-xs italic">
                No live tracking notifications available for waybill #{order.trackingNumber} yet.
              </div>
            )}
          </Spinner>
        </div>
      )}

      <CommunicationHub orderId={orderId} customerName={order?.customer?.name} />
      <OrderExchangeHistory orderId={orderId} />

      {/* Modals (no window.location.reload() — clean state re-fetch!) */}
      <InvoicePreviewModal open={isInvoiceModalOpen} onClose={() => setIsInvoiceModalOpen(false)} order={order} />
      <ProcessOrderModal
        open={isProcessOrderOpen}
        order={order}
        onClose={() => setIsProcessOrderOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <ProcessPaymentModal
        open={isProcessPaymentOpen}
        order={order}
        onClose={() => setIsProcessPaymentOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <ProcessReturnModal
        open={isProcessReturnOpen}
        order={order}
        onClose={() => setIsProcessReturnOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <ProcessCancelModal
        open={isProcessCancelOpen}
        order={order}
        onClose={() => setIsProcessCancelOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <ProcessExchangeModal
        open={isProcessExchangeOpen}
        order={order}
        onClose={() => setIsProcessExchangeOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <EditCustomerModal
        open={isEditCustomerOpen}
        order={order}
        onClose={() => setIsEditCustomerOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
      <EditOrderItemsModal
        open={isEditItemsOpen}
        order={order}
        onClose={() => setIsEditItemsOpen(false)}
        onSuccess={fetchOrderAndStocks}
      />
    </div>
  );
};

export default OrderView;
