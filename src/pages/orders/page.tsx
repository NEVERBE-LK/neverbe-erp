import api from "@/lib/api";
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
  getUrlString,
  getUrlInt,
  getUrlDateRange,
  syncUrlParams,
} from "@/lib/urlFilters";
import {
  IconEye,
  IconSearch,
  IconX,
  IconCreditCard,
  IconPackageExport,
  IconDeviceFloppy,
  IconCalendar,
  IconUser,
  IconShieldCheck,
  IconCamera,
  IconDotsVertical,
  IconPrinter,
  IconPackage,
  IconTruck,
  IconRotate,
  IconCircleX,
  IconCheck,
  IconArrowsExchange,
} from "@tabler/icons-react";
import PageContainer from "../components/container/PageContainer";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { Order } from "@/model/Order";
import {
  Table,
  Button,
  Input,
  Select,
  DatePicker,
  Space,
  Tooltip,
  Form,
  Modal,
  Dropdown,
  MenuProps,
  Pagination,
  Checkbox,
} from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import { Html5Qrcode } from "html5-qrcode";
import Spinner from "@/pages/components/shared/Spinner";
import { InvoicePreviewModal } from "./[orderId]/components/InvoicePreviewModal";
import { ProcessOrderModal } from "./components/ProcessOrderModal";
import { ProcessPaymentModal } from "./components/ProcessPaymentModal";
import { ProcessReturnModal } from "./components/ProcessReturnModal";
import { ProcessCancelModal } from "./components/ProcessCancelModal";
import { ProcessExchangeModal } from "./components/ProcessExchangeModal";
import { EditCustomerModal } from "./components/EditCustomerModal";
import { EditOrderItemsModal } from "./components/EditOrderItemsModal";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  ChannelBadge,
  isCODOrder,
  getOrderFinancialSummary,
  formatLKR,
} from "./components/orderStatusUI";
import { COURIER_OPTIONS, orderStatusList, paymentStatusList } from "@/constant";
import { formatSLDateTime } from "@/utils/dateUtils";
import {
  confirmOrderAction,
  shipOrderAction,
  deliverOrderAction,
  completeOrderAction,
  recordOrderPaymentAction,
} from "@/actions/ordersActions";

const { Option } = Select;
const { RangePicker } = DatePicker;

const OrdersPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAppSelector((state) => state.authSlice);
  const [form] = Form.useForm();

  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = getUrlInt(searchParams, "page", 1);
  const initialPage = parsedPage;
  const initialSize = getUrlInt(searchParams, "size", 20);

  // --- View Detection ---
  const isProcessingView = location.pathname.includes("/processing");
  const isPaymentPendingView = location.pathname.includes("/payment-pending");

  // --- Pagination state ---
  const [pagination, setPagination] = useState({
    current: initialPage,
    pageSize: initialSize,
    total: 0,
  });
  const paginationRef = React.useRef(pagination);
  paginationRef.current = pagination;

  // --- Orders state ---
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // --- Active Filter Watchers ---
  const searchVal = Form.useWatch("search", form);
  const paymentVal = Form.useWatch("payment", form);
  const statusVal = Form.useWatch("status", form);
  const fromVal = Form.useWatch("from", form);
  const dateRangeVal = Form.useWatch("dateRange", form);

  const hasActiveFilters = Boolean(
    (searchVal && String(searchVal).trim()) ||
      (!isPaymentPendingView && paymentVal && paymentVal !== "all") ||
      (!isProcessingView && statusVal && statusVal !== "all") ||
      (fromVal && fromVal !== "all") ||
      (Array.isArray(dateRangeVal) && dateRangeVal.length === 2),
  );

  // --- Bulk Action State ---
  const [isBulkLoading, setIsBulkLoading] = useState(false);

  // --- Inline Edit State ---
  const [trackingEdits, setTrackingEdits] = useState<Record<string, string>>({});
  const [courierEdits, setCourierEdits] = useState<Record<string, string>>({});

  // --- Barcode Camera Scanner State ---
  const [scannerActive, setScannerActive] = useState(false);
  const [scanningOrderId, setScanningOrderId] = useState<string | null>(null);
  const scannerRef = React.useRef<any>(null);
  const isStoppingRef = React.useRef(false);

  // --- Invoice Preview Modal State ---
  const [previewOrderForInvoice, setPreviewOrderForInvoice] = useState<Order | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  // --- Workflow Action Modals State ---
  const [selectedOrderForAction, setSelectedOrderForAction] = useState<Order | null>(null);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<Order | null>(null);
  const [isProcessPaymentOpen, setIsProcessPaymentOpen] = useState(false);
  const [isProcessOrderOpen, setIsProcessOrderOpen] = useState(false);
  const [isProcessReturnOpen, setIsProcessReturnOpen] = useState(false);
  const [isProcessCancelOpen, setIsProcessCancelOpen] = useState(false);
  const [isProcessExchangeOpen, setIsProcessExchangeOpen] = useState(false);
  const [selectedOrderForEditCustomer, setSelectedOrderForEditCustomer] = useState<Order | null>(null);
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [selectedOrderForEditItems, setSelectedOrderForEditItems] = useState<Order | null>(null);
  const [isEditItemsOpen, setIsEditItemsOpen] = useState(false);

  const startScanner = (orderId: string) => {
    setScanningOrderId(orderId);
    setScannerActive(true);
  };

  const safeStopScanner = async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;
    try {
      const instance = scannerRef.current;
      if (instance) {
        const state = instance.getState?.();
        if (state === 2 || state === undefined) {
          await instance.stop().catch(() => {});
        }
        scannerRef.current = null;
      }
    } catch (err) {
      console.warn("Scanner stop error (safe):", err);
      scannerRef.current = null;
    } finally {
      isStoppingRef.current = false;
      setScannerActive(false);
      setScanningOrderId(null);
    }
  };

  useEffect(() => {
    if (!scannerActive || !scanningOrderId) return;
    let cancelled = false;

    const timer = setTimeout(async () => {
      if (cancelled) return;
      try {
        const html5Qrcode = new Html5Qrcode("scanner-container");
        scannerRef.current = html5Qrcode;

        await html5Qrcode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 300, height: 120 } },
          (decodedText) => {
            const cleanText = decodedText.trim().replace(/\s+/g, "");
            toast.success(`Scanned: ${cleanText}`);
            setTrackingEdits((prev) => ({ ...prev, [scanningOrderId!]: cleanText }));
            safeStopScanner();
          },
          () => {},
        );
      } catch (err) {
        if (!cancelled) {
          console.error("Camera scan failed to start", err);
          toast.error("Unable to access camera. Please check media permissions.");
          setScannerActive(false);
          setScanningOrderId(null);
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const instance = scannerRef.current;
      if (instance) {
        instance.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [scannerActive, scanningOrderId]);

  // --- Fetch orders from API ---
  const fetchOrders = useCallback(
    async (
      page?: number,
      pageSize?: number,
      overrideValues?: Record<string, unknown>,
    ) => {
      const targetPage = page ?? paginationRef.current.current;
      const targetPageSize = pageSize ?? paginationRef.current.pageSize;
      try {
        setIsLoading(true);
        const params = new URLSearchParams();
        params.append("page", String(targetPage));
        params.append("size", String(targetPageSize));

        const formValues = form.getFieldsValue();
        const filters = overrideValues
          ? { ...formValues, ...overrideValues }
          : formValues;

        const effectivePayment = isPaymentPendingView
          ? "Pending"
          : (filters.payment as string) || "all";
        const effectiveStatus = isProcessingView
          ? "Processing"
          : (filters.status as string) || "all";

        if (effectivePayment !== "all") params.append("payment", effectivePayment);
        if (effectiveStatus !== "all") params.append("status", effectiveStatus);

        const hasSearch = Boolean(filters.search && String(filters.search).trim());
        if (hasSearch) params.append("search", String(filters.search).trim());

        if (Array.isArray(filters.dateRange) && filters.dateRange.length === 2) {
          const range = filters.dateRange as [
            { format: (f: string) => string },
            { format: (f: string) => string },
          ];
          if (range[0]) params.append("startDate", range[0].format("YYYY-MM-DD"));
          if (range[1]) params.append("endDate", range[1].format("YYYY-MM-DD"));
        }
        if (filters.from && filters.from !== "all") {
          params.append("from", String(filters.from));
        }

        const { data } = await api.get(`/api/v1/erp/orders?${params.toString()}`);
        setOrders(Array.isArray(data?.dataList) ? data.dataList : []);
        setPagination((prev) => ({
          ...prev,
          current: targetPage,
          pageSize: targetPageSize,
          total: Number(data?.total || 0),
        }));
      } catch (err: unknown) {
        const e = err as { response?: { data?: { message?: string } } };
        toast.error(e?.response?.data?.message || "Failed to fetch orders");
      } finally {
        setIsLoading(false);
      }
    },
    [form, isPaymentPendingView, isProcessingView],
  );

  useEffect(() => {
    if (!currentUser) return;
    const urlFilters = {
      payment: isPaymentPendingView ? "Pending" : getUrlString(searchParams, "payment", "all"),
      status: isProcessingView ? "Processing" : getUrlString(searchParams, "status", "all"),
      from: getUrlString(searchParams, "from", "all"),
      dateRange: getUrlDateRange(searchParams, "startDate", "endDate"),
      search: getUrlString(searchParams, "search", "") || undefined,
    };
    form.setFieldsValue(urlFilters);
    const validPage = getUrlInt(searchParams, "page", 1);
    const validSize = getUrlInt(searchParams, "size", 20);
    fetchOrders(validPage, validSize, urlFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, currentUser]);

  const persistOrderFilters = (
    pageNum: number,
    pageSizeNum: number,
    filters: Record<string, unknown>,
  ) => {
    const range = Array.isArray(filters.dateRange) && filters.dateRange.length === 2
      ? (filters.dateRange as [{ format: (f: string) => string }, { format: (f: string) => string }])
      : undefined;
    syncUrlParams(
      setSearchParams,
      {
        page: pageNum,
        size: pageSizeNum,
        search: filters.search ? String(filters.search).trim() : "",
        payment: isPaymentPendingView ? "" : (filters.payment as string),
        status: isProcessingView ? "" : (filters.status as string),
        from: filters.from as string,
        startDate: range?.[0]?.format("YYYY-MM-DD"),
        endDate: range?.[1]?.format("YYYY-MM-DD"),
      },
      { page: 1, size: 20, payment: "all", status: "all", from: "all" },
    );
  };

  const handleTableChange = (newPagination: TablePaginationConfig) => {
    const nextSize = newPagination.pageSize || pagination.pageSize;
    const sizeChanged = nextSize !== pagination.pageSize;
    const nextPage = sizeChanged ? 1 : newPagination.current || 1;
    persistOrderFilters(nextPage, nextSize, form.getFieldsValue());
    fetchOrders(nextPage, nextSize);
  };

  const handleFilterSubmit = (overrideValues?: Record<string, unknown>) => {
    const merged = { ...form.getFieldsValue(), ...(overrideValues || {}) };
    persistOrderFilters(1, pagination.pageSize, merged);
    fetchOrders(1, pagination.pageSize, overrideValues);
  };

  const handleClearFilters = () => {
    const cleared = {
      payment: isPaymentPendingView ? "Pending" : "all",
      status: isProcessingView ? "Processing" : "all",
      from: "all",
      dateRange: undefined,
      search: undefined,
    };
    form.setFieldsValue(cleared);
    handleFilterSubmit(cleared);
  };

  const handleSingleRowUpdate = async (orderId: string) => {
    try {
      setIsBulkLoading(true);
      const trackingNumber = trackingEdits[orderId]?.trim();
      const courier = courierEdits[orderId] || "Domex";

      if (!trackingNumber) {
        toast.error("Please enter a tracking number");
        return;
      }

      await shipOrderAction(orderId, {
        courier,
        trackingNumber,
        sendNotification: true,
      });

      toast.success(`Order #${orderId} dispatched & marked Shipped`);

      const newTracking = { ...trackingEdits };
      delete newTracking[orderId];
      setTrackingEdits(newTracking);

      const newCourier = { ...courierEdits };
      delete newCourier[orderId];
      setCourierEdits(newCourier);

      fetchOrders();
    } catch (error: any) {
      toast.error(error?.message || "Failed to ship order");
    } finally {
      setIsBulkLoading(false);
    }
  };

  const handleBulkUpdate = async (type: "STATUS" | "PAYMENT") => {
    try {
      setIsBulkLoading(true);
      const ordersToUpdate = orders.filter((o) => selectedRowKeys.includes(o.orderId));

      for (const o of ordersToUpdate) {
        if (type === "STATUS") {
          const track = (trackingEdits[o.orderId] || o.trackingNumber || "").trim();
          if (!track) {
            toast.error(`Please enter tracking number for order #${o.orderId}`);
            setIsBulkLoading(false);
            return;
          }
          await shipOrderAction(o.orderId, {
            courier: courierEdits[o.orderId] || o.courier || "Domex",
            trackingNumber: track,
            sendNotification: true,
          });
        } else {
          const { balanceDue: balance } = getOrderFinancialSummary(o);
          await recordOrderPaymentAction(o.orderId, {
            amount: balance > 0 ? balance : o.total || 0,
            paymentMethod: o.paymentMethod || "COD",
            paymentType: "COD_SETTLEMENT",
            autoAdvanceStatus: true,
            sendNotification: false,
          });
        }
      }

      toast.success(
        type === "STATUS"
          ? `Successfully shipped ${selectedRowKeys.length} orders`
          : `Successfully settled payment for ${selectedRowKeys.length} orders`,
      );
      setSelectedRowKeys([]);
      fetchOrders();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update some orders");
    } finally {
      setIsBulkLoading(false);
    }
  };

  const getOrderActionMenu = (order: Order): MenuProps["items"] => {
    const allowed = order.allowedActions || [];
    const canDo = (act: string) => allowed.includes(act);

    return [
      {
        key: "view",
        icon: <IconEye size={14} />,
        label: "View Details",
        onClick: () => navigate(`/orders/${order.orderId}/view`),
      },
      {
        key: "invoice",
        icon: <IconPrinter size={14} />,
        label: "Print PDF",
        onClick: () => {
          setPreviewOrderForInvoice(order);
          setIsInvoiceModalOpen(true);
        },
      },
      ...(order.riskStatus === "HIGH_RISK" &&
      !order.deliveryFeePrepaid &&
      isCODOrder(order.paymentMethod)
        ? [
            {
              key: "mark-fee-paid",
              icon: <IconShieldCheck size={14} className="text-blue-600" />,
              label: <span className="font-bold text-blue-600">Mark Prepaid Fee Paid</span>,
              onClick: async () => {
                try {
                  await recordOrderPaymentAction(order.orderId, {
                    amount: order.shippingFee || 450,
                    paymentMethod: "PayHere",
                    paymentType: "DELIVERY_FEE",
                    markDeliveryPrepaid: true,
                    autoAdvanceStatus: true,
                    sendNotification: true,
                  });
                  toast.success(`Prepaid Delivery Fee recorded for #${order.orderId}`);
                  fetchOrders();
                } catch (e: any) {
                  toast.error(e?.message || "Failed to record prepaid fee");
                }
              },
            },
          ]
        : []),
      ...(canDo("confirm")
        ? [
            {
              key: "confirm-order",
              icon: <IconCheck size={14} className="text-blue-600" />,
              label: <span className="font-bold text-blue-600">Confirm Order</span>,
              onClick: async () => {
                try {
                  await confirmOrderAction(order.orderId, {
                    overrideHighRisk: order.riskStatus === "HIGH_RISK" && !order.deliveryFeePrepaid,
                    reason: "Confirmed from orders list",
                    sendNotification: true,
                  });
                  toast.success(`Order #${order.orderId} confirmed!`);
                  fetchOrders();
                } catch (e: any) {
                  toast.error(e?.message || "Failed to confirm order");
                }
              },
            },
          ]
        : []),
      ...(canDo("ship")
        ? [
            {
              key: "ship-order",
              icon: <IconTruck size={14} className="text-emerald-600" />,
              label: <span className="font-bold text-emerald-600">Dispatch / Ship</span>,
              onClick: () => {
                setSelectedOrderForAction(order);
                setIsProcessOrderOpen(true);
              },
            },
          ]
        : []),
      ...(canDo("deliver")
        ? [
            {
              key: "deliver-order",
              icon: <IconPackage size={14} className="text-teal-600" />,
              label: <span className="font-bold text-teal-600">Mark Delivered</span>,
              onClick: async () => {
                try {
                  await deliverOrderAction(order.orderId, {
                    autoCompleteIfPaid: true,
                    sendNotification: true,
                  });
                  toast.success(`Order #${order.orderId} marked Delivered!`);
                  fetchOrders();
                } catch (e: any) {
                  toast.error(e?.message || "Failed to mark delivered");
                }
              },
            },
          ]
        : []),
      ...(canDo("complete")
        ? [
            {
              key: "complete-order",
              icon: <IconCheck size={14} className="text-emerald-700" />,
              label: <span className="font-bold text-emerald-700">Complete Order</span>,
              onClick: async () => {
                try {
                  await completeOrderAction(order.orderId, { sendNotification: true });
                  toast.success(`Order #${order.orderId} marked Completed!`);
                  fetchOrders();
                } catch (e: any) {
                  toast.error(e?.message || "Failed to complete order");
                }
              },
            },
          ]
        : []),
      ...(canDo("record_payment")
        ? [
            {
              key: "process-payment",
              icon: <IconCreditCard size={14} className="text-blue-600" />,
              label: <span className="font-bold text-blue-600">Record Payment</span>,
              onClick: () => {
                setSelectedOrderForPayment(order);
                setIsProcessPaymentOpen(true);
              },
            },
          ]
        : []),
      ...(canDo("return") || canDo("rto")
        ? [
            {
              key: "process-return",
              icon: <IconRotate size={14} className="text-amber-600" />,
              label: (
                <span className="font-bold text-amber-600">
                  {canDo("rto") ? "Record RTO" : "Process Return"}
                </span>
              ),
              onClick: () => {
                setSelectedOrderForAction(order);
                setIsProcessReturnOpen(true);
              },
            },
          ]
        : []),
      ...(canDo("exchange")
        ? [
            {
              key: "process-exchange",
              icon: <IconArrowsExchange size={14} className="text-indigo-600" />,
              label: <span className="font-bold text-indigo-600">Process Exchange</span>,
              onClick: () => {
                setSelectedOrderForAction(order);
                setIsProcessExchangeOpen(true);
              },
            },
          ]
        : []),
      ...(canDo("cancel") || canDo("void")
        ? [
            {
              key: "process-cancel",
              icon: <IconCircleX size={14} className="text-rose-600" />,
              label: (
                <span className="font-bold text-rose-600">
                  {canDo("void") ? "Same-Day Void" : "Cancel Order"}
                </span>
              ),
              onClick: () => {
                setSelectedOrderForAction(order);
                setIsProcessCancelOpen(true);
              },
            },
          ]
        : []),
      ...(canDo("edit_customer") || canDo("edit_items")
        ? [
            { type: "divider" as const },
            ...(canDo("edit_customer")
              ? [
                  {
                    key: "edit-customer",
                    icon: <IconUser size={14} className="text-blue-600" />,
                    label: <span className="font-semibold">Edit Customer</span>,
                    onClick: () => {
                      setSelectedOrderForEditCustomer(order);
                      setIsEditCustomerOpen(true);
                    },
                  },
                ]
              : []),
            ...(canDo("edit_items")
              ? [
                  {
                    key: "edit-items",
                    icon: <IconPackage size={14} className="text-indigo-600" />,
                    label: <span className="font-semibold">Edit Items</span>,
                    onClick: () => {
                      setSelectedOrderForEditItems(order);
                      setIsEditItemsOpen(true);
                    },
                  },
                ]
              : []),
          ]
        : []),
    ];
  };

  const columns: ColumnsType<Order> = [
    ...(isProcessingView
      ? [
          {
            title: "Delivery Info",
            key: "delivery",
            width: 340,
            render: (_: any, order: Order) => (
              <Space.Compact className="w-full">
                <Select
                  defaultValue={order.courier || "Domex"}
                  style={{ width: 115, height: 38 }}
                  onChange={(val) =>
                    setCourierEdits((prev) => ({ ...prev, [order.orderId]: val }))
                  }
                  options={COURIER_OPTIONS}
                />
                <Input
                  placeholder="Tracking #"
                  value={
                    trackingEdits[order.orderId] !== undefined
                      ? trackingEdits[order.orderId]
                      : order.trackingNumber || ""
                  }
                  style={{ height: 38 }}
                  className="flex-1"
                  onChange={(e) =>
                    setTrackingEdits((prev) => ({ ...prev, [order.orderId]: e.target.value }))
                  }
                />
                <Tooltip title="Scan Code via Camera">
                  <Button
                    icon={<IconCamera size={16} />}
                    style={{ height: 38, width: 42 }}
                    className="bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-600 flex items-center justify-center md:!hidden"
                    onClick={() => startScanner(order.orderId)}
                  />
                </Tooltip>
                <Tooltip title="Dispatch & Mark Shipped">
                  <Button
                    icon={<IconDeviceFloppy size={16} />}
                    type="primary"
                    style={{ height: 38, width: 42 }}
                    className="bg-emerald-600 border-none flex items-center justify-center"
                    onClick={() => handleSingleRowUpdate(order.orderId)}
                  />
                </Tooltip>
              </Space.Compact>
            ),
          },
        ]
      : []),
    {
      title: "Order Details",
      key: "details",
      render: (_, order) => {
        const isCOD = isCODOrder(order.paymentMethod);
        const shippingFee = order.shippingFee || 450;
        return (
          <div className="flex flex-col gap-1 py-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigate(`/orders/${order.orderId}/view`)}
                className="font-mono font-bold text-gray-900 dark:text-white hover:text-blue-600 text-xs bg-transparent border-none p-0 cursor-pointer text-left"
              >
                #{order.orderId}
              </button>
              {isCOD && order.riskStatus === "HIGH_RISK" && (
                <span
                  className={`inline-flex items-center gap-1 text-[9px] font-black rounded-full px-2 py-0.5 uppercase tracking-wider border ${
                    order.deliveryFeePrepaid
                      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                      : "text-rose-700 bg-rose-50 border-rose-200/80"
                  }`}
                >
                  HIGH RISK{" "}
                  {order.deliveryFeePrepaid
                    ? `• FEE PAID (${formatLKR(shippingFee)})`
                    : `• FEE PENDING (${formatLKR(shippingFee)})`}
                </span>
              )}
            </div>
            <span className="text-[10px] text-gray-400 font-bold flex items-center gap-1 font-mono">
              <IconCalendar size={12} /> {formatSLDateTime(order.createdAt) || "-"}
            </span>
            <div>
              <ChannelBadge source={order.from} />
            </div>
          </div>
        );
      },
    },
    {
      title: "Customer",
      key: "customer",
      render: (_, order) => (
        <div className="flex flex-col py-1">
          <span className="font-bold text-xs text-gray-800 dark:text-slate-200">
            {order.customer?.name || "N/A"}
          </span>
          <span className="text-[10px] text-gray-400 font-bold font-mono">
            {order.items?.length || 0} items ordered
          </span>
        </div>
      ),
    },
    {
      title: "Payment",
      key: "payment",
      align: "center" as const,
      render: (_: any, order: Order) => (
        <div className="flex flex-col items-center gap-1.5 py-1">
          <PaymentStatusBadge status={order.paymentStatus} />
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">
            {order.paymentMethod || "—"}
          </span>
        </div>
      ),
    },
    {
      title: "Order Total",
      key: "total",
      align: "right" as const,
      render: (_: any, order: Order) => {
        const { isFeePrepaid, balanceDue } = getOrderFinancialSummary(order);
        return (
          <div className="flex flex-col items-end py-1">
            <span className="font-black text-xs text-emerald-700 font-mono">
              {formatLKR(order.total)}
            </span>
            {isFeePrepaid && balanceDue > 0 && (
              <span className="text-[10px] font-extrabold text-amber-700 font-mono">
                COD Due: {formatLKR(balanceDue)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Fulfillment",
      key: "status",
      align: "center" as const,
      render: (_: any, order: Order) => <OrderStatusBadge status={order.status} />,
    },
    {
      title: "Actions",
      key: "actions",
      width: 80,
      align: "right",
      render: (_, order) => (
        <div className="flex justify-end">
          <Dropdown menu={{ items: getOrderActionMenu(order) }} trigger={["click"]} placement="bottomRight">
            <button
              type="button"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer border-none bg-transparent"
            >
              <IconDotsVertical size={16} />
            </button>
          </Dropdown>
        </div>
      ),
    },
  ];

  const viewTitle = isProcessingView
    ? "Processing Orders"
    : isPaymentPendingView
      ? "Pending Payments"
      : "Order List";

  return (
    <PageContainer title="Order List" description={`Manage ${viewTitle}`}>
      <div className="w-full space-y-4 sm:space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-card-border dark:border-card-border-dark">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-brand dark:bg-brand-dark rounded-full shrink-0" />
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-bold text-text-main dark:text-text-main-dark tracking-tight leading-none font-mono m-0">
                {viewTitle}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-card-border dark:border-card-border-dark font-mono">
                {pagination.total} Orders
              </span>
            </div>
          </div>
        </div>

        {/* Responsive Filter Panel */}
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-3 sm:p-4 shadow-xs">
          <Form
            form={form}
            onFinish={(vals) => handleFilterSubmit(vals)}
            className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 sm:gap-3 w-full"
          >
            <Form.Item name="search" className="!mb-0 sm:col-span-2 lg:flex-1 lg:min-w-[220px]">
              <Input
                prefix={<IconSearch size={16} className="text-text-sub shrink-0" />}
                placeholder="Search order #, tracking #, or customer..."
                allowClear
                onPressEnter={() => handleFilterSubmit(form.getFieldsValue())}
                onChange={(e) => {
                  if (!e.target.value) {
                    handleFilterSubmit({ ...form.getFieldsValue(), search: "" });
                  }
                }}
                className="rounded-xl h-10 border-card-border bg-background text-xs w-full"
              />
            </Form.Item>

            {!isPaymentPendingView && (
              <Form.Item name="payment" className="!mb-0 w-full lg:w-auto">
                <Select
                  className="h-10 w-full lg:min-w-[145px] rounded-xl text-xs"
                  onChange={(value) =>
                    handleFilterSubmit({ ...form.getFieldsValue(), payment: value })
                  }
                  popupMatchSelectWidth={false}
                >
                  <Option value="all">Payment: All</Option>
                  {paymentStatusList.map((ps) => (
                    <Option key={ps.id} value={ps.value}>
                      Payment: {ps.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            )}

            {!isProcessingView && (
              <Form.Item name="status" className="!mb-0 w-full lg:w-auto">
                <Select
                  className="h-10 w-full lg:min-w-[145px] rounded-xl text-xs"
                  onChange={(value) =>
                    handleFilterSubmit({ ...form.getFieldsValue(), status: value })
                  }
                  popupMatchSelectWidth={false}
                >
                  <Option value="all">Status: All</Option>
                  {orderStatusList.map((st) => (
                    <Option key={st.id} value={st.value}>
                      Status: {st.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            )}

            <Form.Item name="from" className="!mb-0 w-full lg:w-auto">
              <Select
                className="h-10 w-full lg:min-w-[135px] rounded-xl text-xs"
                onChange={(value) =>
                  handleFilterSubmit({ ...form.getFieldsValue(), from: value })
                }
                popupMatchSelectWidth={false}
              >
                <Option value="all">Channel: All</Option>
                <Option value="website">Channel: Website</Option>
                <Option value="store">Channel: Store</Option>
                <Option value="admin">Channel: Admin</Option>
              </Select>
            </Form.Item>

            <Form.Item name="dateRange" className="!mb-0 w-full lg:w-auto">
              <RangePicker
                allowClear
                placeholder={["Start Date", "End Date"]}
                onChange={(val) =>
                  handleFilterSubmit({ ...form.getFieldsValue(), dateRange: val || undefined })
                }
                className="h-10 w-full lg:w-60 rounded-xl border-card-border text-xs"
              />
            </Form.Item>

            {hasActiveFilters && (
              <Button
                icon={<IconX size={14} />}
                onClick={handleClearFilters}
                className="border border-card-border text-text-sub hover:text-rose-600 text-xs font-semibold h-10 px-3.5 rounded-xl cursor-pointer inline-flex items-center justify-center gap-1 bg-transparent w-full sm:w-auto"
              >
                Reset
              </Button>
            )}
          </Form>
        </div>

        {/* Bulk Action Alert Panel */}
        {selectedRowKeys.length > 0 && (
          <div className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 p-3.5 sm:px-5 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider">
                {selectedRowKeys.length} Order{selectedRowKeys.length > 1 ? "s" : ""} Selected
              </span>
              {isProcessingView && (
                <Button
                  type="primary"
                  size="middle"
                  icon={<IconPackageExport size={16} />}
                  className="bg-emerald-600 hover:bg-emerald-700 border-none font-bold rounded-xl h-9 text-xs flex items-center cursor-pointer"
                  onClick={() => handleBulkUpdate("STATUS")}
                  loading={isBulkLoading}
                >
                  Mark as Completed & Notify
                </Button>
              )}
              {isPaymentPendingView && (
                <Button
                  type="primary"
                  size="middle"
                  icon={<IconCreditCard size={16} />}
                  className="bg-emerald-600 hover:bg-emerald-700 border-none font-bold rounded-xl h-9 text-xs flex items-center cursor-pointer"
                  onClick={() => handleBulkUpdate("PAYMENT")}
                  loading={isBulkLoading}
                >
                  Mark as Paid
                </Button>
              )}
            </div>
            <Button
              type="text"
              icon={<IconX size={18} />}
              className="text-slate-400 hover:text-white dark:hover:text-slate-900 cursor-pointer self-end sm:self-auto"
              onClick={() => setSelectedRowKeys([])}
            />
          </div>
        )}

        {/* Dual-Mode Order List: Desktop Table (lg+) + Mobile Cards (< lg) */}
        <Spinner spinning={isLoading || isBulkLoading}>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl shadow-xs overflow-hidden [&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-slate-50/80 [&_.ant-table-thead>tr>th]:dark:!bg-slate-800/60 [&_.ant-table-thead>tr>th]:!text-text-sub [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:dark:!border-card-border-dark [&_.ant-table-tbody>tr]:hover:!bg-slate-50/60 [&_.ant-table-tbody>tr]:dark:hover:!bg-slate-800/40 [&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:dark:!border-card-border-dark [&_.ant-table-tbody>tr>td]:!py-3.5">
            <Table
              rowSelection={
                isProcessingView || isPaymentPendingView
                  ? {
                      selectedRowKeys,
                      onChange: (keys) => setSelectedRowKeys(keys),
                    }
                  : undefined
              }
              columns={columns}
              dataSource={orders}
              rowKey="orderId"
              pagination={{
                ...pagination,
                position: ["bottomRight"],
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50", "100"],
                showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} orders`,
              }}
              onChange={handleTableChange}
              scroll={{ x: 960 }}
              className="ant-table-fluid"
            />
          </div>

          {/* Mobile / Tablet Order Cards */}
          <div className="lg:hidden space-y-3">
            {orders.length === 0 ? (
              <div className="bg-card dark:bg-card-dark border border-card-border rounded-2xl p-8 text-center text-xs text-text-sub font-mono">
                No orders found matching your filters.
              </div>
            ) : (
              orders.map((order) => {
                const { isCOD, isFeePrepaid, balanceDue } = getOrderFinancialSummary(order);
                const isSelected = selectedRowKeys.includes(order.orderId);

                return (
                  <div
                    key={order.orderId}
                    className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {(isProcessingView || isPaymentPendingView) && (
                          <Checkbox
                            checked={isSelected}
                            onChange={(e) => {
                              setSelectedRowKeys((prev) =>
                                e.target.checked
                                  ? [...prev, order.orderId]
                                  : prev.filter((k) => k !== order.orderId),
                              );
                            }}
                            className="mt-0.5"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/orders/${order.orderId}/view`)}
                              className="font-mono font-extrabold text-sm text-text-main dark:text-white hover:text-blue-600 bg-transparent border-none p-0 cursor-pointer"
                            >
                              #{order.orderId}
                            </button>
                            <ChannelBadge source={order.from} />
                          </div>
                          <div className="text-[11px] text-text-sub font-mono flex items-center gap-1">
                            <IconCalendar size={12} />
                            <span>{formatSLDateTime(order.createdAt) || "-"}</span>
                          </div>
                        </div>
                      </div>

                      <Dropdown
                        menu={{ items: getOrderActionMenu(order) }}
                        trigger={["click"]}
                        placement="bottomRight"
                      >
                        <button
                          type="button"
                          aria-label="Order actions"
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 border border-card-border bg-transparent cursor-pointer shrink-0"
                        >
                          <IconDotsVertical size={16} />
                        </button>
                      </Dropdown>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-text-main dark:text-white block truncate">
                          {order.customer?.name || "N/A"}
                        </span>
                        <span className="text-[11px] text-text-sub font-mono">
                          {order.items?.length || 0} item{(order.items?.length || 0) === 1 ? "" : "s"} •{" "}
                          {order.paymentMethod || "—"}
                        </span>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <span className="font-extrabold text-sm text-emerald-700 block">
                          {formatLKR(order.total)}
                        </span>
                        {isFeePrepaid && balanceDue > 0 && (
                          <span className="text-[10px] font-bold text-amber-700 block">
                            COD Due: {formatLKR(balanceDue)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      {isCOD && order.riskStatus === "HIGH_RISK" && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-black rounded-full px-2 py-0.5 uppercase tracking-wider border text-rose-700 bg-rose-50 border-rose-200">
                          HIGH RISK
                        </span>
                      )}
                    </div>

                    {isProcessingView && (
                      <div className="pt-2 border-t border-card-border space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <Select
                            defaultValue={order.courier || "Domex"}
                            className="w-full"
                            onChange={(val) =>
                              setCourierEdits((prev) => ({ ...prev, [order.orderId]: val }))
                            }
                            options={COURIER_OPTIONS}
                          />
                          <Input
                            placeholder="Tracking #"
                            value={
                              trackingEdits[order.orderId] !== undefined
                                ? trackingEdits[order.orderId]
                                : order.trackingNumber || ""
                            }
                            onChange={(e) =>
                              setTrackingEdits((prev) => ({
                                ...prev,
                                [order.orderId]: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            icon={<IconCamera size={15} />}
                            onClick={() => startScanner(order.orderId)}
                            className="flex-1 rounded-xl h-9 text-xs font-bold"
                          >
                            Scan
                          </Button>
                          <Button
                            type="primary"
                            icon={<IconDeviceFloppy size={15} />}
                            onClick={() => handleSingleRowUpdate(order.orderId)}
                            className="flex-1 bg-emerald-600 border-none rounded-xl h-9 text-xs font-bold"
                          >
                            Dispatch
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t border-card-border flex items-center justify-between gap-2">
                      <Button
                        size="small"
                        icon={<IconEye size={14} />}
                        onClick={() => navigate(`/orders/${order.orderId}/view`)}
                        className="flex-1 rounded-xl h-9 text-xs font-bold"
                      >
                        View Details
                      </Button>
                      <Button
                        size="small"
                        icon={<IconPrinter size={14} />}
                        onClick={() => {
                          setPreviewOrderForInvoice(order);
                          setIsInvoiceModalOpen(true);
                        }}
                        className="rounded-xl h-9 px-3 text-xs font-bold"
                      >
                        PDF
                      </Button>
                    </div>
                  </div>
                );
              })
            )}

            {pagination.total > 0 && (
              <div className="flex justify-center pt-2">
                <Pagination
                  size="small"
                  current={pagination.current}
                  pageSize={pagination.pageSize}
                  total={pagination.total}
                  showSizeChanger={false}
                  onChange={(page, pageSize) =>
                    handleTableChange({ current: page, pageSize })
                  }
                />
              </div>
            )}
          </div>
        </Spinner>
      </div>

      {/* Barcode Camera Scanner Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2">
            <IconCamera className="text-emerald-600" size={20} />
            <span className="font-black text-xs text-gray-800 uppercase tracking-wider">
              Scan Tracking Barcode
            </span>
          </div>
        }
        open={scannerActive}
        onCancel={() => safeStopScanner()}
        footer={null}
        width={450}
        style={{ maxWidth: "calc(100vw - 24px)" }}
        styles={{ body: { padding: "20px" } }}
        className="rounded-2xl"
        maskClosable={false}
      >
        <div className="flex flex-col gap-4 items-center">
          <div className="text-xs text-gray-500 font-semibold text-center mb-1">
            Position the shipping label barcode within the viewfinder below.
          </div>

          <div className="relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden border border-gray-100 shadow-inner flex items-center justify-center">
            <div id="scanner-container" className="w-full h-full object-cover" />
            <div className="absolute inset-x-8 top-1/2 h-0.5 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse pointer-events-none" />
            <div className="absolute inset-x-12 inset-y-16 border-2 border-dashed border-emerald-500 rounded pointer-events-none" />
          </div>

          <div className="text-[10px] font-bold text-gray-400 text-center uppercase tracking-wide">
            Supports standard 1D Barcodes (Code 128, Code 39) & QR Codes.
          </div>

          <Button onClick={() => safeStopScanner()} block className="mt-2 h-10 font-bold rounded-xl">
            Cancel Scan
          </Button>
        </div>
      </Modal>

      <InvoicePreviewModal
        open={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        order={previewOrderForInvoice}
      />

      <ProcessOrderModal
        open={isProcessOrderOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessOrderOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <ProcessPaymentModal
        open={isProcessPaymentOpen}
        order={selectedOrderForPayment}
        onClose={() => {
          setIsProcessPaymentOpen(false);
          setSelectedOrderForPayment(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <ProcessReturnModal
        open={isProcessReturnOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessReturnOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <ProcessCancelModal
        open={isProcessCancelOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessCancelOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <ProcessExchangeModal
        open={isProcessExchangeOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessExchangeOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <EditCustomerModal
        open={isEditCustomerOpen}
        order={selectedOrderForEditCustomer}
        onClose={() => {
          setIsEditCustomerOpen(false);
          setSelectedOrderForEditCustomer(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />

      <EditOrderItemsModal
        open={isEditItemsOpen}
        order={selectedOrderForEditItems}
        onClose={() => {
          setIsEditItemsOpen(false);
          setSelectedOrderForEditItems(null);
        }}
        onSuccess={() => {
          fetchOrders(pagination.current, pagination.pageSize);
        }}
      />
    </PageContainer>
  );
};

export default OrdersPage;
