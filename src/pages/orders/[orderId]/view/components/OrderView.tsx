import api from "@/lib/api";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Order } from "@/model/Order";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { Table, Timeline, Button as AntButton, Divider, Image, Tag, Dropdown, MenuProps } from "antd";
import Spinner from "@/pages/components/shared/Spinner";
import {
  IconArrowLeft,
  IconEdit,
  IconPrinter,
  IconCoin,
  IconPackage,
  IconCreditCard,
  IconTruck,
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
  IconChevronDown,
  IconCopy,
  IconExternalLink,
  IconMapPin,
  IconAlertTriangle,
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

  const handleCopyTracking = async (waybill: string) => {
    try {
      await navigator.clipboard.writeText(waybill);
      toast.success("Tracking number copied");
    } catch {
      toast.error("Could not copy tracking number");
    }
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
    (order?.discount || 0) - couponDiscount - promotionDiscount - itemDiscountTotal,
  );
  const fee = order?.fee || 0;
  const shippingFee = order?.shippingFee || 0;
  const paidAmount = order?.paidAmount ?? 0;
  const refundedAmount = order?.refundedAmount ?? 0;
  const balanceDue = order?.balanceDue ?? Math.max(0, (order?.total || 0) - paidAmount);
  const netTotal = order?.netTotal ?? order?.total ?? 0;
  const isCOD = isCODOrder(order?.paymentMethod);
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
        className: "bg-blue-600 hover:bg-blue-700",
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
        className: "bg-blue-600 hover:bg-blue-700",
      };
    }
    return null;
  })();

  const secondaryMenuItems: MenuProps["items"] = [
    ...(canDo("record_payment") && primaryAction?.label !== "Record Payment"
      ? [
          {
            key: "record-payment",
            icon: <IconCreditCard size={14} className="text-blue-600" />,
            label: <span className="font-semibold text-blue-600">Record Payment</span>,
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
            icon: <IconArrowsExchange size={14} className="text-indigo-600" />,
            label: <span className="font-semibold text-indigo-600">Process Exchange</span>,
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
              <div className="w-11 h-11 rounded-lg overflow-hidden border border-card-border dark:border-card-border-dark shrink-0 flex items-center justify-center bg-slate-50 dark:bg-slate-800">
                <Image src={imageUrl} alt={text} width={44} height={44} className="object-cover rounded-lg" />
              </div>
            ) : (
              <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-text-sub shrink-0 border border-card-border dark:border-card-border-dark">
                <IconPackage size={18} />
              </div>
            )}
            <div className="min-w-0">
              <span className="font-bold text-xs text-text-main dark:text-text-main-dark block truncate">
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
      <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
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
              <h1 className="text-lg sm:text-2xl font-extrabold text-text-main dark:text-text-main-dark tracking-tight font-mono m-0 break-all">
                #{order?.orderId}
              </h1>
              <ChannelBadge source={order?.from} />
              {order?.invoiceLocked && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold font-mono border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  <IconLock size={11} /> Invoice Locked
                </span>
              )}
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
                      : "bg-slate-50 text-slate-600 border-slate-200"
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
                className="hidden lg:inline-flex h-9 px-3.5 rounded-xl border-blue-300 bg-blue-50 text-blue-700 font-bold text-xs"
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
                ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40"
                : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40"
            }`}
          >
            <div className="min-w-0 space-y-1">
              <div
                className={`flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider font-mono ${
                  riskTier === "HIGH"
                    ? "text-rose-700 dark:text-rose-400"
                    : "text-amber-700 dark:text-amber-400"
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
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-amber-700 dark:text-amber-300"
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
          <div className="p-3 sm:p-4 rounded-xl bg-slate-50/80 dark:bg-slate-900/40 border border-card-border dark:border-card-border-dark">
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
                              ? "bg-black text-white dark:bg-white dark:text-black"
                              : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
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
                              : "bg-slate-200 dark:bg-slate-700"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] font-mono uppercase tracking-wider ${
                        isCurrent
                          ? "font-extrabold text-text-main dark:text-text-main-dark"
                          : isDone
                            ? "font-bold text-emerald-700 dark:text-emerald-400"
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
                <span className="font-extrabold uppercase text-text-main dark:text-text-main-dark">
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
                          ? "bg-black dark:bg-white"
                          : "bg-slate-200 dark:bg-slate-700"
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
          <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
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
            <div className="md:hidden divide-y divide-card-border dark:divide-card-border-dark">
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
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-card-border shrink-0 bg-slate-50">
                        <Image
                          src={imageUrl}
                          alt={record.name}
                          width={48}
                          height={48}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-text-sub shrink-0 border border-card-border">
                        <IconPackage size={18} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-xs text-text-main dark:text-text-main-dark leading-snug break-words">
                          {record.name}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-text-main dark:text-text-main-dark shrink-0">
                          {formatLKR(lineTotal)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-text-sub font-mono">
                        {record.variantName && <span>{record.variantName}</span>}
                        {record.size && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-card-border text-[10px] font-bold uppercase">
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
          <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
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
                  className="rounded-lg font-bold text-[11px] font-mono border-blue-200 bg-blue-50 text-blue-700"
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
                <div className="flex justify-between gap-2 text-blue-600 font-bold">
                  <span>Paid Amount</span>
                  <span>{formatLKR(paidAmount)}</span>
                </div>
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
                <div className="bg-slate-900 text-white p-3 rounded-xl flex justify-between items-center gap-2 font-bold">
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
            <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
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
            <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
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
                <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs font-mono shrink-0">
                  {getInitials(order.customer.name)}
                </div>
                <div className="min-w-0">
                  <span className="block font-bold text-sm text-text-main dark:text-text-main-dark truncate">
                    {order.customer.name}
                  </span>
                  <span className="block text-[11px] text-text-sub font-mono truncate">
                    User: {order.userId || "GUEST"}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {order.customer.phone && (
                  <a
                    href={`tel:${order.customer.phone}`}
                    className="flex items-center gap-2 text-text-sub hover:text-text-main font-mono break-all"
                  >
                    <IconPhone size={14} className="shrink-0" />
                    <span>{order.customer.phone}</span>
                  </a>
                )}
                {order.customer.email && (
                  <a
                    href={`mailto:${order.customer.email}`}
                    className="flex items-center gap-2 text-text-sub hover:text-text-main break-all"
                  >
                    <IconMail size={14} className="shrink-0" />
                    <span>{order.customer.email}</span>
                  </a>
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
          <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
              <IconMapPin size={17} className="text-brand shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
                Shipping & Logistics
              </h3>
            </div>

            {order?.customer && (
              <div className="space-y-3">
                <div>
                  <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">
                    Shipping Destination
                  </span>
                  <p className="font-bold m-0 break-words">
                    {order.customer.shippingName || order.customer.name}
                  </p>
                  <p className="text-text-sub m-0 mt-0.5 break-words">
                    {order.customer.shippingAddress || "Same as billing"}
                    {order.customer.shippingCity && `, ${order.customer.shippingCity}`}
                  </p>
                  {order.deliveryInstructions && (
                    <p className="mt-1.5 mb-0 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-semibold break-words">
                      Note: {order.deliveryInstructions}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-[10px] font-bold text-text-sub uppercase font-mono mb-1">
                    Billing Address
                  </span>
                  <p className="text-text-sub m-0 break-words">
                    {order.customer.address || "—"}
                    {order.customer.city && `, ${order.customer.city}`}
                  </p>
                </div>
              </div>
            )}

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
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(order.trackingNumber!)}
                      className="p-1 rounded hover:bg-slate-100 text-text-sub border-none bg-transparent cursor-pointer shrink-0"
                      title="Copy waybill"
                    >
                      <IconCopy size={13} />
                    </button>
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
              <div className="pt-3 border-t border-card-border dark:border-card-border-dark space-y-3">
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
            <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-card-border dark:border-card-border-dark">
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
