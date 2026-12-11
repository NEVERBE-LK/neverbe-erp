import api from "@/lib/api";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Order } from "@/model/Order";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { Table, Timeline, Button as AntButton, Divider, Image, Tag, Dropdown, MenuProps } from "antd";
import Spinner, { PageLoader } from "@/pages/components/shared/Spinner";
import { formatVariantName } from "@/utils/format";
import {
  IconArrowLeft,
  IconEdit,
  IconPrinter,
  IconCoin,
  IconPackage,
  IconCreditCard,
  IconTruck,
  IconShieldX,
  IconUser,
  IconMail,
  IconPhone,
  IconRotate,
  IconCircleX,
  IconCheck,
  IconArrowsExchange,
  IconReceiptRefund,
  IconHistory,
  IconChevronDown,
  IconExternalLink,
  IconMapPin,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { CopyButton } from "@/components/CopyButton";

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
import {
  confirmOrderAction,
  deliverOrderAction,
  completeOrderAction,
} from "@/actions/ordersActions";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ChannelBadge,
  OrderRiskBadge,
  getOrderRiskTier,
  getOrderFinancialSummary,
  isCODOrder,
  formatLKR,
} from "@/pages/orders/components/orderStatusUI";

const WEB_LIFECYCLE_STAGES = [
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "completed", label: "Completed" },
] as const;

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
      new Set(order.items.map((item: any) => item.itemId).filter(Boolean)),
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
      }),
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
      isCODOrder(order.paymentMethod);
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
        : `Mark order #${order.orderId} as Delivered? Payment will be marked as Paid and the order finalized to Completed.`,
      confirmText: "Mark Delivered",
      cancelText: "Cancel",
      variant: "default",
      onSuccess: async () => {
        try {
          setActionBusy(true);
          await deliverOrderAction(order.orderId, {
            markPaid: true,
            autoCompleteIfPaid: true,
            sendNotification: true,
          });
          toast.success(`Order #${order.orderId} marked Delivered & Paid!`);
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
    return <PageLoader tip="Loading Order Details..." />;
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
    (order?.discount || 0) - couponDiscount - promotionDiscount - itemDiscountTotal,
  );
  const fee = order?.fee || 0;
  const refundedAmount = order?.refundedAmount ?? 0;
  const {
    shippingFee,
    paidAmount,
    balanceDue,
    isCOD,
    isFeePrepaid,
    prepaidShippingAmount,
  } = getOrderFinancialSummary(order);
  const netTotal = order?.netTotal ?? order?.total ?? 0;
  const riskTier = getOrderRiskTier(order, isSpammerBlacklisted);
  const stockLabel =
    stocks.find((s) => s.id === order?.stockId)?.label || order?.stockId || "Online Stock";

  const webStepIndex = WEB_LIFECYCLE_STAGES.findIndex(
    (s) => s.key === (order?.status || "").toLowerCase(),
  );

  const getInitials = (name?: string) => {
    if (!name) return "C";
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // Primary CTA resolution (1 clear primary lifecycle button)
  const primaryAction = (() => {
    if (canDo("confirm")) {
      return {
        label: "Confirm Order",
        icon: <IconCheck size={15} />,
        onClick: handleQuickConfirm,
        loading: actionBusy,
        className: "bg-brand hover:bg-brand-hover",
      };
    }
    if (canDo("ship")) {
      return {
        label: "Dispatch / Ship",
        icon: <IconTruck size={15} />,
        onClick: () => setIsProcessOrderOpen(true),
        loading: false,
        className: "bg-emerald-600 hover:bg-emerald-700",
      };
    }
    if (canDo("deliver")) {
      return {
        label: "Mark Delivered",
        icon: <IconPackage size={15} />,
        onClick: handleMarkDelivered,
        loading: actionBusy,
        className: "bg-teal-600 hover:bg-teal-700",
      };
    }
    if (canDo("complete")) {
      return {
        label: "Complete Order",
        icon: <IconCheck size={15} />,
        onClick: handleMarkCompleted,
        loading: actionBusy,
        className: "bg-emerald-700 hover:bg-emerald-800",
      };
    }
    if (canDo("record_payment")) {
      return {
        label: "Record Payment",
        icon: <IconCreditCard size={15} />,
        onClick: () => setIsProcessPaymentOpen(true),
        loading: false,
        className: "bg-brand hover:bg-brand-hover",
      };
    }
    return null;
  })();

  const secondaryMenuItems: MenuProps["items"] = [
    ...(canDo("record_payment") && primaryAction?.label !== "Record Payment"
      ? [
          {
            key: "record-payment",
            icon: <IconCreditCard size={14} className="text-brand" />,
            label: <span className="font-semibold text-brand">Record Payment</span>,
            onClick: () => setIsProcessPaymentOpen(true),
          },
        ]
      : []),
    ...(canDo("return") || canDo("rto")
      ? [
          {
            key: "return",
            icon: <IconRotate size={14} className="text-amber-600" />,
            label: (
              <span className="font-semibold text-amber-600">
                {canDo("rto") ? "Record RTO" : "Process Return"}
              </span>
            ),
            onClick: () => setIsProcessReturnOpen(true),
          },
        ]
      : []),
    ...(canDo("exchange")
      ? [
          {
            key: "exchange",
            icon: <IconArrowsExchange size={14} className="text-brand" />,
            label: <span className="font-semibold text-brand">Process Exchange</span>,
            onClick: () => setIsProcessExchangeOpen(true),
          },
        ]
      : []),
    ...(canDo("edit_customer")
      ? [
          {
            key: "edit-customer",
            icon: <IconUser size={14} />,
            label: "Edit Customer",
            onClick: () => setIsEditCustomerOpen(true),
          },
        ]
      : []),
    ...(canDo("edit_items")
      ? [
          {
            key: "edit-items",
            icon: <IconEdit size={14} />,
            label: "Edit Items",
            onClick: () => setIsEditItemsOpen(true),
          },
        ]
      : []),
    ...((canDo("cancel") || canDo("void") || !isSpammerBlacklisted)
      ? [{ type: "divider" as const }]
      : []),
    ...(canDo("cancel") || canDo("void")
      ? [
          {
            key: "cancel",
            icon: <IconCircleX size={14} className="text-rose-600" />,
            label: (
              <span className="font-semibold text-rose-600">
                {canDo("void") ? "Same-Day Void" : "Cancel Order"}
              </span>
            ),
            onClick: () => setIsProcessCancelOpen(true),
          },
        ]
      : []),
    ...(!isSpammerBlacklisted
      ? [
          {
            key: "flag-spammer",
            icon: <IconShieldX size={14} className="text-rose-600" />,
            label: <span className="font-semibold text-rose-600">Flag as Spammer</span>,
            onClick: handleFlagAsSpammer,
          },
        ]
      : []),
  ];

  const columns = [
    {
      title: "Product",
      dataIndex: "name",
      key: "name",
      render: (text: string, record: Record<string, any>) => {
        const key = `${record.itemId}_${record.variantId}`;
        const imageUrl = itemImages[key] || itemImages[`${record.itemId}_fallback`] || "";
        return (
          <div className="flex items-center gap-3 min-w-0">
            {imageUrl ? (
              <div className="w-11 h-11 rounded-lg overflow-hidden border border-card-border shrink-0 flex items-center justify-center bg-surface">
                <Image src={imageUrl} alt={text} width={44} height={44} className="object-cover rounded-lg" />
              </div>
            ) : (
              <div className="w-11 h-11 rounded-lg bg-panel flex items-center justify-center text-text-sub shrink-0 border border-card-border">
                <IconPackage size={18} />
              </div>
            )}
            <div className="min-w-0">
              <span className="font-bold text-xs text-text-main block truncate">
                {text}
              </span>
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
        text ? <span className="text-xs font-semibold text-text-sub uppercase">{formatVariantName(text)}</span> : <span>—</span>,
    },
    {
      title: "Size",
      dataIndex: "size",
      key: "size",
      align: "center" as const,
      render: (size: string) => (
        <span className="inline-block text-[10px] font-bold text-text-sub bg-panel border border-card-border rounded px-2 py-0.5 uppercase font-mono">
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
      title: "Unit Price",
      dataIndex: "price",
      key: "price",
      align: "right" as const,
      render: (price: number, record: Record<string, any>) => (
        <span className="font-mono text-xs font-bold">
          {formatLKR((price || 0) - (record.discount || 0))}
        </span>
      ),
    },
    {
      title: "Line Total",
      key: "total",
      align: "right" as const,
      render: (_: unknown, record: Record<string, any>) => (
        <span className="font-mono text-xs font-bold">
          {formatLKR((record.quantity || 0) * ((record.price || 0) - (record.discount || 0)))}
        </span>
      ),
    },
  ];

  return (
    <div className="w-full space-y-4 sm:space-y-6 flex flex-col min-w-0">
      {/* HEADER CARD: Order Identity, Status Pills, Guided Actions & Lifecycle Stepper */}
      <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          {/* Identity & Badges */}
          <div className="space-y-2 min-w-0">
            <Link
              to="/orders/order-list"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-sub hover:text-text-main transition-colors font-mono"
            >
              <IconArrowLeft size={14} /> Back to Orders
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 min-w-0">
                <h1 className="text-lg sm:text-2xl font-extrabold text-text-main tracking-tight font-mono m-0 break-all">
                  #{order?.orderId}
                </h1>
                <CopyButton value={order?.orderId} label="Order ID" />
              </div>
              <ChannelBadge source={order?.from} />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <OrderStatusBadge status={order?.status} />
              <PaymentStatusBadge status={order?.paymentStatus} />
              {riskTier === "LOW" && (
                <OrderRiskBadge order={order} isSpammerBlacklisted={isSpammerBlacklisted} />
              )}
              {isCOD && riskTier === "LOW" && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border whitespace-nowrap font-mono ${
                    order?.deliveryFeePrepaid
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-surface text-text-sub border-card-border"
                  }`}
                >
                  {order?.deliveryFeePrepaid
                    ? `COD Fee Prepaid (${formatLKR(shippingFee)})`
                    : `COD Shipping (${formatLKR(shippingFee)})`}
                </span>
              )}
            </div>

            <p className="text-[11px] sm:text-xs text-text-sub font-mono m-0">
              Placed {formatSLDateTime(order?.createdAt) || "N/A"} • {stockLabel}
            </p>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 shrink-0">
            {primaryAction && (
              <AntButton
                type="primary"
                loading={primaryAction.loading}
                icon={primaryAction.icon}
                onClick={primaryAction.onClick}
                className={`h-10 sm:h-9 px-4 rounded-xl text-white font-bold text-xs border-none w-full sm:w-auto ${primaryAction.className}`}
              >
                {primaryAction.label}
              </AntButton>
            )}

            {canDo("record_payment") && primaryAction?.label !== "Record Payment" && (
              <AntButton
                icon={<IconCreditCard size={15} />}
                onClick={() => setIsProcessPaymentOpen(true)}
                className="hidden lg:inline-flex h-9 px-3.5 rounded-xl border-brand/30 bg-brand/10 text-brand font-bold text-xs"
              >
                Record Payment
              </AntButton>
            )}

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <AntButton
                icon={<IconPrinter size={15} />}
                onClick={() => setIsInvoiceModalOpen(true)}
                className="h-10 sm:h-9 px-3.5 rounded-xl font-bold text-xs w-full sm:w-auto"
              >
                Print PDF
              </AntButton>

              {secondaryMenuItems.length > 0 && (
                <Dropdown menu={{ items: secondaryMenuItems }} trigger={["click"]} placement="bottomRight">
                  <AntButton className="h-10 sm:h-9 px-3.5 rounded-xl font-bold text-xs w-full sm:w-auto inline-flex items-center justify-center gap-1.5">
                    <span>Actions</span>
                    <IconChevronDown size={14} />
                  </AntButton>
                </Dropdown>
              )}
            </div>
          </div>
        </div>

        {/* Conditional High/Medium Risk Alert Banner (Hidden for LOW risk!) */}
        {(riskTier === "HIGH" || riskTier === "MEDIUM") && (
          <div
            className={`rounded-xl p-3.5 sm:p-4 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              riskTier === "HIGH"
                ? "bg-rose-50 border-rose-200"
                : "bg-amber-50 border-amber-200"
            }`}
          >
            <div className="min-w-0 space-y-1">
              <div
                className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider font-mono ${
                  riskTier === "HIGH"
                    ? "text-rose-700"
                    : "text-amber-700"
                }`}
              >
                <IconAlertTriangle size={15} className="shrink-0" />
                <span>
                  {isSpammerBlacklisted
                    ? "Blacklisted Spammer Detected"
                    : `Fraud Risk Score: ${order?.ipqsFraudScore ?? 85} / 100 (${order?.ipqsRiskLevel || riskTier})`}
                </span>
              </div>
              {order?.ipqsReasons && order.ipqsReasons.length > 0 && (
                <p
                  className={`text-xs m-0 break-words ${
                    riskTier === "HIGH"
                      ? "text-rose-600"
                      : "text-amber-700"
                  }`}
                >
                  {order.ipqsReasons.join(" • ")}
                </p>
              )}
            </div>
            {isCOD && (
              <Tag
                color={order?.deliveryFeePrepaid ? "green" : "red"}
                className="m-0 font-mono font-bold whitespace-nowrap"
              >
                {order?.deliveryFeePrepaid
                  ? `Delivery Fee Prepaid (${formatLKR(shippingFee)})`
                  : `Delivery Fee Pending (${formatLKR(shippingFee)})`}
              </Tag>
            )}
          </div>
        )}

        {/* Responsive Lifecycle Progress Tracker (Website Orders) */}
        {!isStore && webStepIndex >= 0 && (
          <div className="p-3 sm:p-4 rounded-xl bg-surface/80 border border-card-border">
            {/* Desktop / Tablet Horizontal Stepper */}
            <div className="hidden sm:grid grid-cols-5 gap-2">
              {WEB_LIFECYCLE_STAGES.map((stage, idx) => {
                const isDone = idx < webStepIndex;
                const isCurrent = idx === webStepIndex;
                return (
                  <div key={stage.key} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-bold font-mono flex items-center justify-center shrink-0 transition-colors ${
                          isDone
                            ? "bg-emerald-600 text-white"
                            : isCurrent
                              ? "bg-brand text-white"
                              : "bg-panel text-text-muted"
                        }`}
                      >
                        {isDone ? <IconCheck size={13} /> : idx + 1}
                      </span>
                      <div
                        className={`h-0.5 flex-1 rounded-full ${
                          idx === WEB_LIFECYCLE_STAGES.length - 1
                            ? "bg-transparent"
                            : isDone
                              ? "bg-emerald-500"
                              : "bg-panel"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-mono uppercase tracking-wider ${
                        isCurrent
                          ? "font-extrabold text-text-main"
                          : isDone
                            ? "font-bold text-emerald-700"
                            : "font-medium text-text-sub"
                      }`}
                    >
                      {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Mobile Compact Progress Bar (< 640px) */}
            <div className="sm:hidden space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold uppercase tracking-wider text-text-sub">
                  Stage {webStepIndex + 1} of {WEB_LIFECYCLE_STAGES.length}
                </span>
                <span className="font-extrabold uppercase text-text-main">
                  {WEB_LIFECYCLE_STAGES[webStepIndex]?.label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {WEB_LIFECYCLE_STAGES.map((stage, idx) => (
                  <div
                    key={stage.key}
                    className={`h-1.5 rounded-full ${
                      idx < webStepIndex
                        ? "bg-emerald-600"
                        : idx === webStepIndex
                          ? "bg-brand"
                          : "bg-panel"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MAIN 2-COLUMN WORKSPACE (8/4 on xl+, stacked cleanly on mobile/tablet) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* LEFT / MAIN COLUMN */}
        <div className="xl:col-span-8 space-y-4 sm:space-y-6 min-w-0">
          {/* Order Items Card */}
          <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border">
              <div className="flex items-center gap-2 min-w-0">
                <IconPackage size={18} className="text-brand shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                  Order Items ({order?.items?.length || 0})
                </h3>
              </div>
              {canDo("edit_items") && (
                <AntButton
                  size="small"
                  icon={<IconEdit size={13} />}
                  onClick={() => setIsEditItemsOpen(true)}
                  className="rounded-lg font-bold text-[11px] font-mono"
                >
                  Edit Items
                </AntButton>
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table
                scroll={{ x: 560 }}
                dataSource={order?.items || []}
                columns={columns}
                pagination={false}
                rowKey={(record, index) => `${record.itemId}_${index}`}
                size="small"
              />
            </div>

            {/* Mobile Item Cards (< md) */}
            <div className="md:hidden divide-y divide-card-border">
              {(order?.items || []).map((record: Record<string, any>, index: number) => {
                const key = `${record.itemId}_${record.variantId}`;
                const imageUrl = itemImages[key] || itemImages[`${record.itemId}_fallback`] || "";
                const unitPrice = (record.price || 0) - (record.discount || 0);
                const lineTotal = (record.quantity || 0) * unitPrice;

                return (
                  <div
                    key={`${record.itemId}_${index}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-start gap-3"
                  >
                    {imageUrl ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-card-border shrink-0 bg-surface">
                        <Image
                          src={imageUrl}
                          alt={record.name}
                          width={48}
                          height={48}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-panel flex items-center justify-center text-text-sub shrink-0 border border-card-border">
                        <IconPackage size={18} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-xs text-text-main leading-snug break-words">
                          {record.name}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-text-main shrink-0">
                          {formatLKR(lineTotal)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-text-sub font-mono">
                        {record.variantName && <span className="uppercase">{formatVariantName(record.variantName)}</span>}
                        {record.size && (
                          <span className="px-1.5 py-0.5 rounded bg-panel border border-card-border text-[10px] font-bold uppercase">
                            {record.size}
                          </span>
                        )}
                        <span>
                          {record.quantity} × {formatLKR(unitPrice)}
                        </span>
                      </div>

                      {record.isComboItem && (
                        <span className="inline-block text-[9px] font-bold text-purple-700 bg-purple-50 border border-purple-200/60 rounded px-1.5 py-0.5 uppercase font-mono">
                          BIN: {record.comboName}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Finance Summary & Payments Ledger Card */}
          <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border">
              <div className="flex items-center gap-2">
                <IconCoin size={18} className="text-brand shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                  Finance & Payment Ledger
                </h3>
              </div>
              {canDo("record_payment") && (
                <AntButton
                  size="small"
                  icon={<IconCreditCard size={13} />}
                  onClick={() => setIsProcessPaymentOpen(true)}
                  className="rounded-lg font-bold text-[11px] font-mono border-brand/25 bg-brand/10 text-brand"
                >
                  Record Payment
                </AntButton>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6 font-mono text-xs">
              <div className="space-y-2.5">
                <div className="flex justify-between gap-2">
                  <span className="text-text-sub">Subtotal</span>
                  <span className="font-bold">{formatLKR(subtotal)}</span>
                </div>
                {manualDiscount + itemDiscountTotal + couponDiscount + promotionDiscount > 0 && (
                  <div className="flex justify-between gap-2 text-rose-500">
                    <span>Discounts</span>
                    <span className="font-bold">-{formatLKR(order?.discount || 0)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-text-sub">Shipping Fee</span>
                  <span>{formatLKR(shippingFee)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-text-sub">Handling Fee</span>
                  <span>{formatLKR(fee)}</span>
                </div>
                <Divider className="my-2" />
                <div className="flex justify-between gap-2 font-bold text-sm">
                  <span>Original Invoice Total</span>
                  <span>{formatLKR(order?.total || 0)}</span>
                </div>
                <div className="flex justify-between gap-2 text-brand font-bold">
                  <span>Paid Amount</span>
                  <span>{formatLKR(paidAmount)}</span>
                </div>
                {isFeePrepaid && prepaidShippingAmount > 0 && (
                  <div className="flex justify-between gap-2 text-emerald-600 text-xs font-semibold">
                    <span>Includes Prepaid Delivery Fee</span>
                    <span>{formatLKR(prepaidShippingAmount)}</span>
                  </div>
                )}
                {refundedAmount > 0 && (
                  <div className="flex justify-between gap-2 text-purple-600 font-bold">
                    <span>Refunded Amount</span>
                    <span>-{formatLKR(refundedAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-amber-700 font-bold">
                  <span>Balance Due</span>
                  <span>{formatLKR(balanceDue)}</span>
                </div>
                <div className="bg-brand text-white p-3 rounded-xl flex justify-between items-center gap-2 font-bold">
                  <span>Net Adjusted Total</span>
                  <span className="text-emerald-400">{formatLKR(netTotal)}</span>
                </div>
              </div>

              <div className="space-y-2 min-w-0">
                <div className="font-bold uppercase text-[11px] text-text-sub">
                  Payment Ledger Entries
                </div>
                {order?.paymentReceived && order.paymentReceived.length > 0 ? (
                  <div className="divide-y divide-card-border border border-card-border rounded-xl overflow-hidden">
                    {order.paymentReceived.map((p, idx) => (
                      <div
                        key={idx}
                        className="p-3 flex flex-wrap justify-between items-center gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold break-words">
                            {p.paymentType || "SALE"} • {p.paymentMethod}
                          </div>
                          <div className="text-[10px] text-text-sub break-all">
                            {p.referenceId ? `Ref: ${p.referenceId} • ` : ""}
                            {p.createdAt ? formatSLDateTime(p.createdAt) : ""}
                          </div>
                        </div>
                        <span className="font-bold text-emerald-600 shrink-0">
                          {formatLKR(p.amount || 0)}
                        </span>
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

          {/* Returns & Credit Notes Card */}
          {((order?.returns && order.returns.length > 0) ||
            (order?.creditNotes && order.creditNotes.length > 0)) && (
            <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-card-border">
                <IconReceiptRefund size={18} className="text-purple-600 shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                  Returns & Credit Notes
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                {(order.returns || []).map((ret) => (
                  <div
                    key={ret.id}
                    className="p-3.5 sm:p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2 min-w-0"
                  >
                    <div className="flex justify-between gap-2 font-bold">
                      <span className="break-all">
                        {ret.id} ({ret.returnType})
                      </span>
                      <span className="shrink-0">{formatLKR(ret.returnTotal)}</span>
                    </div>
                    <div className="text-[11px] text-text-sub break-words">
                      Restocked: {ret.restockedQty} • Damaged: {ret.damagedQty} • Reason:{" "}
                      {ret.reason || "—"}
                    </div>
                    <div className="space-y-1 pt-1 border-t border-amber-200/60">
                      {ret.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between gap-2 text-[11px]">
                          <span className="break-words">
                            {it.name} ({it.size}) × {it.quantity} [{it.condition}]
                          </span>
                          <span className="shrink-0">{formatLKR(it.lineTotal)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {(order.creditNotes || []).map((cn) => (
                  <div
                    key={cn.id}
                    className="p-3.5 sm:p-4 rounded-xl border border-purple-200 bg-purple-50/40 space-y-1.5 min-w-0"
                  >
                    <div className="flex justify-between gap-2 font-bold text-purple-800">
                      <span className="break-all">
                        {cn.id} ({cn.type})
                      </span>
                      <span className="shrink-0">{formatLKR(cn.amount)}</span>
                    </div>
                    <div className="text-[11px] text-text-sub break-words">
                      Method: <strong>{cn.refundMethod}</strong>{" "}
                      {cn.referenceNo ? `• Ref: ${cn.referenceNo}` : ""}
                    </div>
                    <div className="text-[11px] text-text-sub">
                      Status: {cn.status} • Issued: {formatSLDateTime(cn.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <OrderExchangeHistory orderId={orderId} />
          <CommunicationHub orderId={orderId} customerName={order?.customer?.name} />
        </div>

        {/* RIGHT / SIDEBAR COLUMN */}
        <div className="xl:col-span-4 space-y-4 sm:space-y-6 min-w-0">
          {/* Customer Card */}
          {order?.customer && (
            <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border">
                <div className="flex items-center gap-2">
                  <IconUser size={17} className="text-brand shrink-0" />
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                    Customer
                  </h3>
                </div>
                {canDo("edit_customer") && (
                  <AntButton
                    size="small"
                    icon={<IconEdit size={13} />}
                    onClick={() => setIsEditCustomerOpen(true)}
                    className="rounded-lg font-bold text-[11px] font-mono"
                  >
                    Edit
                  </AntButton>
                )}
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-brand text-white font-bold flex items-center justify-center text-xs font-mono shrink-0">
                  {getInitials(order.customer.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="block font-bold text-sm text-text-main truncate">
                      {order.customer.name}
                    </span>
                    <CopyButton value={order.customer.name} label="Customer name" />
                  </div>
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="block text-[11px] text-text-sub font-mono truncate">
                      User: {order.userId || "GUEST"}
                    </span>
                    {order.userId && <CopyButton value={order.userId} label="User ID" />}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {order.customer.phone && (
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <a
                      href={`tel:${order.customer.phone}`}
                      className="flex items-center gap-2 text-text-sub hover:text-text-main font-mono break-all min-w-0"
                    >
                      <IconPhone size={14} className="shrink-0" />
                      <span>{order.customer.phone}</span>
                    </a>
                    <CopyButton value={order.customer.phone} label="Phone number" />
                  </div>
                )}
                {order.customer.email && (
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <a
                      href={`mailto:${order.customer.email}`}
                      className="flex items-center gap-2 text-text-sub hover:text-text-main break-all min-w-0"
                    >
                      <IconMail size={14} className="shrink-0" />
                      <span>{order.customer.email}</span>
                    </a>
                    <CopyButton value={order.customer.email} label="Email" />
                  </div>
                )}
              </div>

              {isSpammerBlacklisted && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold font-mono flex items-center gap-1.5">
                  <IconShieldX size={14} className="shrink-0" />
                  <span>Blacklisted Spammer</span>
                </div>
              )}
            </div>
          )}

          {/* Shipping & Logistics Card */}
          <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-card-border">
              <IconMapPin size={17} className="text-brand shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                Shipping & Logistics
              </h3>
            </div>

            {order?.customer &&
              (() => {
                const shippingName = order.customer.shippingName || order.customer.name || "";
                const shippingPhone = order.customer.shippingPhone || order.customer.phone || "";
                const shippingFullAddress = [
                  order.customer.shippingAddress || order.customer.address,
                  order.customer.shippingCity || order.customer.city,
                  order.customer.shippingZip || order.customer.zip,
                ]
                  .filter(Boolean)
                  .join(", ");
                const billingFullAddress = [
                  order.customer.address,
                  order.customer.city,
                  order.customer.zip,
                ]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <div className="space-y-3">
                    <div>
                      <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">
                        Shipping Destination
                      </span>
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <p className="font-bold m-0 break-words">
                          {shippingName}
                        </p>
                        <CopyButton value={shippingName} label="Recipient name" />
                      </div>
                      {shippingPhone && (
                        <div className="flex items-center justify-between gap-2 mt-0.5 min-w-0">
                          <span className="text-text-sub font-mono break-all">
                            {shippingPhone}
                          </span>
                          <CopyButton value={shippingPhone} label="Shipping phone" />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2 mt-0.5 min-w-0">
                        <p className="text-text-sub m-0 break-words">
                          {shippingFullAddress || "Same as billing"}
                        </p>
                        <CopyButton value={shippingFullAddress} label="Shipping address" />
                      </div>
                      {order.deliveryInstructions && (
                        <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold flex items-start justify-between gap-2">
                          <p className="m-0 break-words">
                            Note: {order.deliveryInstructions}
                          </p>
                          <CopyButton
                            value={order.deliveryInstructions}
                            label="Delivery instructions"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">
                        Billing Address
                      </span>
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <p className="text-text-sub m-0 break-words">
                          {billingFullAddress || "—"}
                        </p>
                        <CopyButton value={billingFullAddress} label="Billing address" />
                      </div>
                    </div>
                  </div>
                );
              })()}

            <Divider className="my-2" />

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div>
                <span className="block text-[10px] font-bold text-text-sub uppercase mb-0.5">
                  Courier
                </span>
                <span className="font-bold">{order?.courier || "Not Dispatched"}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold text-text-sub uppercase mb-0.5">
                  Waybill #
                </span>
                {order?.trackingNumber ? (
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-bold truncate">{order.trackingNumber}</span>
                    <CopyButton value={order.trackingNumber} label="Tracking number" />
                  </div>
                ) : (
                  <span className="font-bold">—</span>
                )}
              </div>
              {order?.shippedAt && (
                <div>
                  <span className="block text-[10px] font-bold text-text-sub uppercase mb-0.5">
                    Shipped At
                  </span>
                  <span className="font-bold text-[11px]">{formatSLDateTime(order.shippedAt)}</span>
                </div>
              )}
              {order?.deliveredAt && (
                <div>
                  <span className="block text-[10px] font-bold text-text-sub uppercase mb-0.5">
                    Delivered At
                  </span>
                  <span className="font-bold text-[11px]">
                    {formatSLDateTime(order.deliveredAt)}
                  </span>
                </div>
              )}
            </div>

            {order?.trackingNumber && (
              <div className="pt-3 border-t border-card-border space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider font-mono text-text-sub">
                    Live Tracking ({order.courier || "Domex"})
                  </span>
                  <AntButton
                    href={`https://domex.lk/Order-Details.php?wbno=${order.trackingNumber}`}
                    target="_blank"
                    size="small"
                    icon={<IconExternalLink size={12} />}
                    className="text-[10px] uppercase font-bold rounded-lg h-7 px-2.5 font-mono"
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
                    <div className="text-center py-3 text-text-sub text-[11px] italic">
                      No live tracking updates for #{order.trackingNumber} yet.
                    </div>
                  )}
                </Spinner>
              </div>
            )}
          </div>

          {/* Order Audit Timeline Card */}
          {order?.statusHistory && order.statusHistory.length > 0 && (
            <div className="bg-card border border-card-border rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-card-border">
                <IconHistory size={17} className="text-brand shrink-0" />
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                  Audit Timeline
                </h3>
              </div>
              <Timeline
                items={order.statusHistory.map((ev) => ({
                  color:
                    ev.status.toLowerCase().includes("cancel") ||
                    ev.status.toLowerCase().includes("rto")
                      ? "red"
                      : "blue",
                  children: (
                    <div className="font-mono text-xs space-y-0.5 break-words">
                      <div className="font-bold">
                        {ev.actionType || "UPDATE"}: {ev.fromStatus ? `${ev.fromStatus} → ` : ""}
                        {ev.status} {ev.paymentStatus ? `(${ev.paymentStatus})` : ""}
                      </div>
                      {(ev.reason || ev.notes) && (
                        <div className="text-[11px] text-text-sub">
                          {ev.reason ? `Reason: ${ev.reason}` : ""}{" "}
                          {ev.notes ? `• ${ev.notes}` : ""}
                        </div>
                      )}
                      <div className="text-[10px] text-text-sub">
                        {ev.actorName || ev.actorRef || "System"}{" "}
                        {ev.actorRole ? `(${ev.actorRole})` : ""} • {formatSLDateTime(ev.date)}
                      </div>
                    </div>
                  ),
                }))}
              />
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <InvoicePreviewModal
        open={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        order={order}
      />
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
