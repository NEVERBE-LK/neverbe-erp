import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  IconTruck,
  IconEye,
  IconPrinter,
  IconSearch,
  IconCircleX,
  IconDotsVertical,
} from "@tabler/icons-react";
import PageContainer from "@/pages/components/container/PageContainer";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
import { Table, Input, Button, Dropdown, MenuProps, Pagination, Checkbox } from "antd";
import type { ColumnsType } from "antd/es/table";
import { formatSLDateTime } from "@/utils/dateUtils";
import Spinner from "@/pages/components/shared/Spinner";
import { InvoicePreviewModal } from "../[orderId]/components/InvoicePreviewModal";
import { ProcessOrderModal } from "../components/ProcessOrderModal";
import { ProcessReturnModal } from "../components/ProcessReturnModal";
import { ProcessCancelModal } from "../components/ProcessCancelModal";
import { BulkProcessOrdersModal } from "../components/BulkProcessOrdersModal";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
  OrderQueueNav,
  formatLKR,
} from "../components/orderStatusUI";

export const ProcessOrdersPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });

  // Bulk Selection State
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isBulkProcessOpen, setIsBulkProcessOpen] = useState(false);

  // Action Modals State
  const [selectedOrderForAction, setSelectedOrderForAction] = useState<Order | null>(null);
  const [isProcessOrderOpen, setIsProcessOrderOpen] = useState(false);
  const [isProcessReturnOpen, setIsProcessReturnOpen] = useState(false);
  const [isProcessCancelOpen, setIsProcessCancelOpen] = useState(false);

  // Invoice Preview State
  const [previewOrderForInvoice, setPreviewOrderForInvoice] = useState<Order | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  useEffect(() => {
    fetchProcessingOrders(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProcessingOrders = async (
    page = 1,
    pageSize = pagination.pageSize,
    search = searchQuery,
  ) => {
    try {
      setIsLoading(true);
      const params: any = {
        page,
        size: pageSize,
        status: "Processing",
      };
      if (search.trim()) params.search = search.trim();

      const res = await api.get("/api/v1/erp/orders", { params });
      const list = res.data?.data || res.data?.dataList || res.data || [];
      const totalCount = Number(res.data?.total ?? (Array.isArray(list) ? list.length : 0));

      setOrders(Array.isArray(list) ? list : []);
      setPagination((prev) => ({
        ...prev,
        current: page,
        pageSize,
        total: totalCount,
      }));
    } catch (err: any) {
      console.error("Fetch process orders error:", err);
      toast.error(err.message || "Failed to fetch orders requiring processing");
    } finally {
      setIsLoading(false);
    }
  };

  const getMenuItems = (order: Order): MenuProps["items"] => [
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
    { type: "divider" as const },
    {
      key: "process-order",
      icon: <IconTruck size={14} className="text-emerald-600 dark:text-emerald-400" />,
      label: <span className="font-bold text-emerald-600 dark:text-emerald-400">Process Order</span>,
      onClick: () => {
        setSelectedOrderForAction(order);
        setIsProcessOrderOpen(true);
      },
    },
    {
      key: "process-cancel",
      icon: <IconCircleX size={14} className="text-rose-600 dark:text-rose-400" />,
      label: <span className="font-bold text-rose-600 dark:text-rose-400">Process Cancel</span>,
      onClick: () => {
        setSelectedOrderForAction(order);
        setIsProcessCancelOpen(true);
      },
    },
  ];

  const columns: ColumnsType<Order> = [
    {
      title: "Order ID",
      dataIndex: "orderId",
      key: "orderId",
      width: 140,
      render: (id, record) => (
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => navigate(`/orders/${id}/view`)}
            className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400 hover:underline text-left cursor-pointer border-none bg-transparent p-0"
          >
            #{id}
          </button>
          <span className="text-[10px] text-text-sub font-mono">
            {formatSLDateTime(record.createdAt)}
          </span>
        </div>
      ),
    },
    {
      title: "Customer",
      key: "customer",
      width: 180,
      render: (_, record) => (
        <div className="flex flex-col">
          <span className="font-bold text-xs text-text-main dark:text-text-main-dark truncate">
            {record.customer?.name || "Anonymous Customer"}
          </span>
          <span className="text-[10px] text-text-sub font-mono truncate">
            {record.customer?.phone || "No Phone"}
          </span>
          <span className="text-[10px] text-slate-400 truncate">
            {record.customer?.city || ""}
          </span>
        </div>
      ),
    },
    {
      title: "Logistics",
      key: "logistics",
      width: 160,
      render: (_, record) => (
        <div className="flex flex-col font-mono text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {record.courier || "Domex"}
          </span>
          <span className="text-[10px] text-text-sub">
            {record.trackingNumber || "No Waybill"}
          </span>
        </div>
      ),
    },
    {
      title: "Payment",
      key: "payment",
      width: 150,
      render: (_, record) => (
        <div className="flex flex-col gap-1 font-mono text-xs">
          <span className="font-bold text-text-main dark:text-text-main-dark">
            {formatLKR(record.total)}
          </span>
          <div className="flex items-center gap-1.5">
            <PaymentStatusBadge status={record.paymentStatus} />
          </div>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 130,
      render: (_, record) => <OrderStatusBadge status={record.status || "Processing"} />,
    },
    {
      title: "Actions",
      key: "actions",
      width: 140,
      align: "right",
      render: (_, order) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            type="primary"
            size="small"
            icon={<IconTruck size={14} />}
            onClick={() => {
              setSelectedOrderForAction(order);
              setIsProcessOrderOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg border-none shadow-2xs h-8 px-3 cursor-pointer"
          >
            Process
          </Button>
          <Dropdown menu={{ items: getMenuItems(order) }} trigger={["click"]} placement="bottomRight">
            <button
              type="button"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors border-none bg-transparent cursor-pointer"
            >
              <IconDotsVertical size={16} />
            </button>
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <PageContainer title="Process Orders | Fulfill & Dispatch Website Orders">
      <div className="w-full space-y-4 sm:space-y-5">
        {/* Queue Nav */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-text-main dark:text-text-main-dark tracking-tight leading-none font-mono m-0">
              Processing Orders
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 font-mono">
              {pagination.total} pending
            </span>
          </div>
          <OrderQueueNav active="processing" />
        </div>

        {/* Search & Info Bar */}
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 shrink-0">
              <IconTruck size={20} />
            </div>
            <p className="text-xs text-text-sub font-mono m-0">
              Website orders requiring courier fulfillment & tracking assignment
            </p>
          </div>

          <Input
            placeholder="Search Order ID, Phone, Customer..."
            prefix={<IconSearch size={16} className="text-slate-400" />}
            allowClear
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (!val) fetchProcessingOrders(1, pagination.pageSize, "");
            }}
            onPressEnter={() => fetchProcessingOrders(1)}
            className="w-full md:w-72 h-10 rounded-xl font-mono text-xs"
          />
        </div>

        {/* Bulk Action Floating Bar */}
        {selectedRowKeys.length > 0 && (
          <div className="bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 rounded-2xl p-3.5 sm:p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-emerald-500 text-white font-mono text-xs font-bold">
                {selectedRowKeys.length} Selected
              </span>
              <span className="text-xs font-semibold">
                Ready for bulk dispatch & fulfillment
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="primary"
                icon={<IconTruck size={16} />}
                onClick={() => setIsBulkProcessOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl h-9 px-4 border-none shadow-md cursor-pointer flex-1 sm:flex-initial"
              >
                Bulk Process ({selectedRowKeys.length})
              </Button>
              <Button
                onClick={() => setSelectedRowKeys([])}
                className="rounded-xl h-9 px-3 text-xs font-semibold text-slate-300 dark:text-slate-700 hover:text-white border-slate-700 dark:border-slate-300"
              >
                Clear
              </Button>
            </div>
          </div>
        )}

        {/* Dual-Mode: Desktop Table + Mobile Fulfillment Cards */}
        <Spinner spinning={isLoading}>
          <div className="hidden lg:block bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl shadow-xs overflow-hidden p-4">
            <Table
              rowSelection={{
                selectedRowKeys,
                onChange: (keys) => setSelectedRowKeys(keys),
              }}
              columns={columns}
              dataSource={orders}
              rowKey="orderId"
              pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50", "100"],
                showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} orders`,
              }}
              onChange={(newPagination) => {
                const nextSize = newPagination.pageSize || pagination.pageSize;
                const nextPage =
                  nextSize !== pagination.pageSize ? 1 : newPagination.current || 1;
                fetchProcessingOrders(nextPage, nextSize);
              }}
              scroll={{ x: 750 }}
            />
          </div>

          <div className="lg:hidden space-y-3">
            {orders.length === 0 ? (
              <div className="bg-card dark:bg-card-dark border border-card-border rounded-2xl p-8 text-center text-xs text-text-sub font-mono">
                No orders currently waiting for processing.
              </div>
            ) : (
              orders.map((order) => {
                const isSelected = selectedRowKeys.includes(order.orderId);
                return (
                  <div
                    key={order.orderId}
                    className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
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
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${order.orderId}/view`)}
                            className="font-mono font-extrabold text-sm text-blue-600 dark:text-blue-400 hover:underline text-left cursor-pointer border-none bg-transparent p-0"
                          >
                            #{order.orderId}
                          </button>
                          <span className="block text-[11px] text-text-sub font-mono">
                            {formatSLDateTime(order.createdAt)}
                          </span>
                        </div>
                      </div>
                      <Dropdown
                        menu={{ items: getMenuItems(order) }}
                        trigger={["click"]}
                        placement="bottomRight"
                      >
                        <button
                          type="button"
                          aria-label="Order actions"
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 border border-card-border bg-transparent cursor-pointer shrink-0"
                        >
                          <IconDotsVertical size={16} />
                        </button>
                      </Dropdown>
                    </div>

                    <div className="flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-text-main dark:text-white block truncate">
                          {order.customer?.name || "Anonymous Customer"}
                        </span>
                        <span className="text-[11px] text-text-sub font-mono block truncate">
                          {order.customer?.phone || "No Phone"}
                          {order.customer?.city ? ` • ${order.customer.city}` : ""}
                        </span>
                        <span className="text-[11px] text-text-sub font-mono block">
                          {order.courier || "Domex"} • {order.trackingNumber || "No Waybill"}
                        </span>
                      </div>
                      <span className="font-mono font-extrabold text-sm text-text-main dark:text-white shrink-0">
                        {formatLKR(order.total)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <OrderStatusBadge status={order.status || "Processing"} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>

                    <div className="pt-2 border-t border-card-border flex items-center gap-2">
                      <Button
                        type="primary"
                        size="small"
                        icon={<IconTruck size={14} />}
                        onClick={() => {
                          setSelectedOrderForAction(order);
                          setIsProcessOrderOpen(true);
                        }}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl border-none h-9"
                      >
                        Process / Dispatch
                      </Button>
                      <Button
                        size="small"
                        icon={<IconEye size={14} />}
                        onClick={() => navigate(`/orders/${order.orderId}/view`)}
                        className="rounded-xl h-9 px-3 text-xs font-bold"
                      >
                        View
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
                  onChange={(page, pageSize) => fetchProcessingOrders(page, pageSize)}
                />
              </div>
            )}
          </div>
        </Spinner>
      </div>

      <InvoicePreviewModal
        open={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        order={previewOrderForInvoice}
      />

      <BulkProcessOrdersModal
        open={isBulkProcessOpen}
        selectedOrders={orders.filter((o) => selectedRowKeys.includes(o.orderId))}
        onClose={() => setIsBulkProcessOpen(false)}
        onSuccess={() => {
          setSelectedRowKeys([]);
          fetchProcessingOrders(pagination.current);
        }}
      />

      <ProcessOrderModal
        open={isProcessOrderOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessOrderOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => fetchProcessingOrders(pagination.current)}
      />

      <ProcessReturnModal
        open={isProcessReturnOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessReturnOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => fetchProcessingOrders(pagination.current)}
      />

      <ProcessCancelModal
        open={isProcessCancelOpen}
        order={selectedOrderForAction}
        onClose={() => {
          setIsProcessCancelOpen(false);
          setSelectedOrderForAction(null);
        }}
        onSuccess={() => fetchProcessingOrders(pagination.current)}
      />
    </PageContainer>
  );
};

export default ProcessOrdersPage;
