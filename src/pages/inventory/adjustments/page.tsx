import type { ColumnsType } from "antd/es/table";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import dayjs from "dayjs";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getUrlInt, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import { Form, Input, Select, Table, Dropdown } from "antd";
import type { MenuProps } from "antd";
import {
  IconPlus,
  IconEye,
  IconSearch,
  IconFilter,
  IconX,
  IconTrendingUp,
  IconTrendingDown,
  IconAlertTriangle,
  IconRotateDot,
  IconArrowsExchange,
  IconFileText,
  IconUser,
  IconCalendar,
  IconDotsVertical,
  IconChecklist,
  IconTrash,
  IconAdjustments,
} from "@tabler/icons-react";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";
import PageContainer from "@/pages/components/container/PageContainer";
import Spinner from "@/pages/components/shared/Spinner";
import api from "@/lib/api";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { RootState } from "@/lib/store";
import {
  ADJUSTMENT_STATUS_LABELS,
  AdjustmentStatus,
} from "@/model/InventoryAdjustment";
import NewAdjustmentModal from "./components/NewAdjustmentModal";

type AdjustmentType = "add" | "remove" | "damage" | "return" | "transfer" | "mixed";

interface Adjustment {
  id: string;
  type: AdjustmentType;
  reason: string;
  items: { type?: AdjustmentType; productName: string; quantity: number }[];
  status: AdjustmentStatus;
  createdAt: string;
  adjustedByName?: string;
}

const TYPE_LABELS: Record<AdjustmentType, string> = {
  add: "Stock Addition",
  remove: "Stock Removal",
  damage: "Damaged Goods",
  return: "Customer Return",
  transfer: "Stock Transfer",
  mixed: "Mixed Types",
};

const TYPE_COLORS: Record<AdjustmentType, string> = {
  add: "bg-emerald-50 text-emerald-700 border border-emerald-200/60",
  remove: "bg-rose-50 text-rose-700 border border-rose-200/60",
  damage: "bg-amber-50 text-amber-700 border border-amber-200/60",
  return: "bg-blue-50 text-blue-700 border border-blue-200/60",
  transfer: "bg-purple-50 text-purple-700 border border-purple-200/60",
  mixed: "bg-panel text-text-main border border-border-strong",
};

const TYPE_ICONS: Record<AdjustmentType, React.ReactNode> = {
  add: <IconTrendingUp size={14} className="text-emerald-600" />,
  remove: <IconTrendingDown size={14} className="text-rose-600" />,
  damage: <IconAlertTriangle size={14} className="text-amber-600" />,
  return: <IconRotateDot size={14} className="text-blue-600" />,
  transfer: <IconArrowsExchange size={14} className="text-purple-600" />,
  mixed: <IconAdjustments size={14} className="text-text-sub" />,
};

const renderStatusPill = (status: any) => {
  const normStatus = (String(status || "").toUpperCase() as AdjustmentStatus) || "DRAFT";
  const config: Record<
    AdjustmentStatus,
    { bg: string; dot: string; pulseDot: string; label: string }
  > = {
    DRAFT: {
      bg: "bg-panel text-text-sub border-card-border/80",
      dot: "bg-text-muted",
      pulseDot: "",
      label: ADJUSTMENT_STATUS_LABELS.DRAFT || "Draft",
    },
    SUBMITTED: {
      bg: "bg-amber-50 text-amber-700 border-amber-200/60",
      dot: "bg-amber-500",
      pulseDot: "bg-amber-400",
      label: ADJUSTMENT_STATUS_LABELS.SUBMITTED || "Submitted",
    },
    APPROVED: {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
      dot: "bg-emerald-500",
      pulseDot: "bg-emerald-400",
      label: ADJUSTMENT_STATUS_LABELS.APPROVED || "Approved",
    },
    REJECTED: {
      bg: "bg-rose-50 text-rose-700 border-rose-200/60",
      dot: "bg-rose-500",
      pulseDot: "bg-rose-400",
      label: ADJUSTMENT_STATUS_LABELS.REJECTED || "Rejected",
    },
  };

  const c = config[normStatus] || config.DRAFT;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${c.bg}`}
    >
      <span className="relative flex h-2 w-2">
        {c.pulseDot && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${c.pulseDot}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${c.dot}`} />
      </span>
      <span>{c.label}</span>
    </span>
  );
};

const formatDate = (rawDate: any) => {
  if (!rawDate) {
    return "—";
  }
  try {
    let date = rawDate;
    if (typeof date === "object" && date !== null) {
      if (date.seconds !== undefined || date._seconds !== undefined) {
        const seconds = date.seconds !== undefined ? date.seconds : date._seconds;
        return dayjs(seconds * 1000).format("YYYY-MM-DD HH:mm");
      }
    }
    if (typeof date === "number") {
      const ms = date < 10000000000 ? date * 1000 : date;
      return dayjs(ms).format("YYYY-MM-DD HH:mm");
    }
    const d = dayjs(date);
    if (!d.isValid()) {
      return "—";
    }
    return d.format("YYYY-MM-DD HH:mm");
  } catch (e) {
    return "—";
  }
};

const canApproveAdjustment = (user: any): boolean => {
  if (!user) return false;
  const role = String(user.role || "").toUpperCase();
  if (
    role === "ADMIN" ||
    role === "SUPER_ADMIN" ||
    role === "MANAGER" ||
    role === "OWNER"
  ) {
    return true;
  }
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return (
      user.permissions.includes("approve_adjustments") ||
      user.permissions.includes("update_inventory") ||
      user.permissions.includes("all") ||
      user.permissions.includes("*")
    );
  }
  return true;
};

const AdjustmentsPage = () => {
  const [loading, setLoading] = useState(true);
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();
  const { showConfirmation } = useConfirmationDialog();
  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 15),
    total: 0,
  });

  const { currentUser } = useAppSelector((state: RootState) => state.authSlice);
  const canApprove = canApproveAdjustment(currentUser);

  const fetchAdjustments = useCallback(
    async (values?: any) => {
      setLoading(true);
      try {
        const filters = values || form.getFieldsValue();
        const params: Record<string, any> = {
          page: pagination.current,
          size: pagination.pageSize,
        };

        if (filters.search) params.search = filters.search;
        if (filters.type) params.type = filters.type;
        if (filters.status) params.status = filters.status;

        const res = await api.get<{ dataList: Adjustment[]; rowCount: number }>(
          "/api/v1/erp/inventory/adjustments",
          { params },
        );
        setAdjustments(res.data.dataList || []);
        setPagination((prev) => ({
          ...prev,
          total: res.data.rowCount || 0,
        }));
      } catch {
        toast.error("Failed to fetch adjustments");
      } finally {
        setLoading(false);
      }
    },
    [pagination.current, pagination.pageSize, form],
  );

  useEffect(() => {
    form.setFieldsValue({
      search: getUrlString(searchParams, "search", "") || undefined,
      type: getUrlString(searchParams, "type", "") || undefined,
      status: getUrlString(searchParams, "status", "") || undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentUser) fetchAdjustments();
  }, [currentUser, fetchAdjustments]);

  const persistAdjustmentFilters = (page: number, size: number, values: any) => {
    syncUrlParams(
      setSearchParams,
      {
        page,
        size,
        search: values?.search ? String(values.search).trim() : "",
        type: values?.type,
        status: values?.status,
      },
      { size: 15 },
    );
  };

  const handleTableChange = (newPagination: any) => {
    const nextPage = newPagination?.current || 1;
    const nextSize = newPagination?.pageSize || pagination.pageSize;
    persistAdjustmentFilters(nextPage, nextSize, form.getFieldsValue());
    setPagination(newPagination);
  };

  const handleFilterSubmit = (values: any) => {
    persistAdjustmentFilters(1, pagination.pageSize, values);
    if (pagination.current === 1) {
      fetchAdjustments(values);
    } else {
      setPagination((prev) => ({ ...prev, current: 1 }));
    }
  };

  const handleClearFilters = () => {
    form.resetFields();
    persistAdjustmentFilters(1, pagination.pageSize, {});
    handleFilterSubmit({});
  };

  const handleDelete = (id: string) => {
    showConfirmation({
      title: "Delete Draft Adjustment?",
      message: `Are you sure you want to delete draft adjustment ${id}? This action cannot be undone.`,
      variant: "danger",
      confirmText: "Delete",
      onSuccess: async () => {
        try {
          await api.delete(`/api/v1/erp/inventory/adjustments/${id}`);
          toast.success("Draft adjustment deleted");
          fetchAdjustments();
        } catch (error) {
          console.error(error);
          toast.error("Failed to delete draft adjustment");
        }
      },
    });
  };

  const columns: ColumnsType<Adjustment> = [
    {
      title: "Ref",
      key: "id",
      render: (_, adj) => (
        <div className="flex items-center gap-2">
          <IconFileText size={16} className="text-text-muted" />
          <span className="font-mono font-bold text-text-main text-xs">
            {adj.id}
          </span>
        </div>
      ),
    },
    {
      title: "Date",
      key: "date",
      render: (_, adj: any) => {
        const rawDate =
          adj.createdAt || adj.created_at || adj.date || adj.updatedAt || adj.updated_at;
        return (
          <div className="flex items-center gap-1.5 text-text-sub text-xs font-mono">
            <IconCalendar size={14} className="text-text-muted" />
            <span>{formatDate(rawDate)}</span>
          </div>
        );
      },
    },
    {
      title: "Type",
      key: "type",
      render: (_, adj) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ${
            TYPE_COLORS[adj.type] || "bg-panel text-text-sub"
          }`}
        >
          {TYPE_ICONS[adj.type]}
          <span>{TYPE_LABELS[adj.type] || adj.type}</span>
        </span>
      ),
    },
    {
      title: "Status",
      key: "status",
      render: (_, adj) => renderStatusPill(adj.status),
    },
    {
      title: "Reason",
      key: "reason",
      render: (_, adj) => (
        <span className="text-text-sub text-xs truncate max-w-[200px] block">
          {adj.reason}
        </span>
      ),
    },
    {
      title: "Adjusted By",
      key: "adjustedBy",
      render: (_, adj) => (
        <div className="flex items-center gap-1.5 text-text-sub text-xs">
          <IconUser size={14} className="text-text-muted" />
          <span>{adj.adjustedByName || "-"}</span>
        </div>
      ),
    },
    {
      title: "Items",
      key: "items",
      render: (_, adj) => (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200/60">
          {adj.items?.length || 0} items
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 140,
      align: "right",
      render: (_, adj) => {
        const normStatus = String(adj.status || "").toUpperCase();
        const isPending = normStatus === "SUBMITTED";
        const isDraft =
          !adj.status ||
          normStatus === "DRAFT" ||
          normStatus === "" ||
          normStatus === "UNDEFINED";

        const adjId = adj.id || (adj as any)._id;

        const items: MenuProps["items"] = [
          {
            key: "view",
            icon: <IconEye size={14} />,
            label: isPending ? "Review & Approve" : "View Details",
            onClick: () => navigate(`/inventory/adjustments/${adjId}`),
          },
        ];

        if (isDraft) {
          items.push({
            key: "delete",
            icon: <IconTrash size={14} className="text-rose-500" />,
            label: <span className="text-rose-600 font-semibold">Delete Draft</span>,
            onClick: () => handleDelete(adjId),
          });
        }

        return (
          <div className="flex items-center justify-end gap-2">
            {isPending && canApprove && (
              <button
                type="button"
                onClick={() => navigate(`/inventory/adjustments/${adjId}`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition-all cursor-pointer border-none"
              >
                <IconChecklist size={14} />
                Review
              </button>
            )}

            {isDraft && (
              <button
                type="button"
                onClick={() => handleDelete(adjId)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 text-rose-600 border border-rose-200/60 hover:bg-rose-100 text-xs font-semibold cursor-pointer transition-colors"
                title="Delete Draft"
              >
                <IconTrash size={14} />
                <span>Delete</span>
              </button>
            )}

            <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
              <button className="p-1.5 rounded-lg hover:bg-panel text-text-muted hover:text-text-sub transition-colors cursor-pointer border-none bg-transparent">
                <IconDotsVertical size={16} />
              </button>
            </Dropdown>
          </div>
        );
      },
    },
  ];

  return (
    <PageContainer title="Inventory Adjustments">
      <div className="w-full space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-brand rounded-full shrink-0" />
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight leading-none font-mono m-0">
                Inventory Adjustments
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-panel text-text-sub border border-card-border font-mono">
                {pagination.total} entries
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-xs transition-all cursor-pointer border-none"
          >
            <IconPlus size={16} />
            New Adjustment
          </button>
        </div>

        <NewAdjustmentModal
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            setIsModalOpen(false);
            fetchAdjustments();
          }}
        />

        {/* Filters */}
        <div className="bg-card border border-card-border rounded-2xl p-3 sm:p-4 shadow-xs">
          <Form
            form={form}
            layout="vertical"
            onFinish={handleFilterSubmit}
            initialValues={{ search: "", type: "" }}
            className="w-full"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <Form.Item name="search" label={<span className="text-xs font-semibold text-text-sub">Search</span>} className="!mb-0">
                <Input
                  prefix={<IconSearch size={15} className="text-text-muted" />}
                  placeholder="Search by Ref or reason..."
                  allowClear
                  className="rounded-xl h-10 w-full"
                />
              </Form.Item>
              <Form.Item name="type" label={<span className="text-xs font-semibold text-text-sub">Type</span>} className="!mb-0">
                <Select
                  className="h-10 rounded-xl w-full"
                  placeholder="Select Type"
                >
                  <Select.Option value="">All Types</Select.Option>
                  <Select.Option value="add">Stock Addition</Select.Option>
                  <Select.Option value="remove">Stock Removal</Select.Option>
                  <Select.Option value="damage">Damaged Goods</Select.Option>
                  <Select.Option value="return">Customer Return</Select.Option>
                  <Select.Option value="transfer">Stock Transfer</Select.Option>
                  <Select.Option value="mixed">Mixed Types</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item name="status" label={<span className="text-xs font-semibold text-text-sub">Status</span>} className="!mb-0">
                <Select
                  className="h-10 rounded-xl w-full"
                  placeholder="Select Status"
                >
                  <Select.Option value="">All Status</Select.Option>
                  {Object.entries(ADJUSTMENT_STATUS_LABELS).map(
                    ([value, label]) => (
                      <Select.Option key={value} value={value}>
                        {label}
                      </Select.Option>
                    ),
                  )}
                </Select>
              </Form.Item>
              <Form.Item className="!mb-0">
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-brand hover:bg-brand-hover text-white font-semibold text-xs rounded-xl px-4 shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all flex-1 h-10 border-none"
                  >
                    <IconFilter size={15} />
                    Filter
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="bg-transparent text-text-sub border border-card-border rounded-xl px-4 font-semibold text-xs cursor-pointer hover:bg-surface transition-colors flex items-center justify-center gap-1.5 flex-1 h-10"
                  >
                    <IconX size={15} />
                    Clear
                  </button>
                </div>
              </Form.Item>
            </div>
          </Form>
        </div>

        {/* Mobile Adjustment Cards */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="bg-card border border-card-border rounded-2xl p-8 flex justify-center">
              <Spinner size="small" />
            </div>
          ) : adjustments.length === 0 ? (
            <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-xs text-text-sub font-mono">
              No adjustments found
            </div>
          ) : (
            adjustments.map((adj) => {
              const adjId = adj.id || (adj as any)._id;
              const normStatus = String(adj.status || "").toUpperCase();
              const isPending = normStatus === "SUBMITTED";
              const isDraft = !adj.status || normStatus === "DRAFT";
              return (
                <div
                  key={adjId}
                  onClick={() => navigate(`/inventory/adjustments/${adjId}`)}
                  className="bg-card border border-card-border rounded-2xl p-4 shadow-xs space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-sm text-text-main">
                        {adjId}
                      </div>
                      <div className="text-[11px] text-text-sub font-mono mt-0.5">
                        {formatDate(adj.createdAt)} · {adj.items?.length || 0} items
                      </div>
                    </div>
                    {renderStatusPill(adj.status)}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                        TYPE_COLORS[adj.type] || "bg-panel text-text-sub"
                      }`}
                    >
                      {TYPE_ICONS[adj.type]}
                      <span>{TYPE_LABELS[adj.type] || adj.type}</span>
                    </span>
                  </div>

                  {adj.reason && (
                    <div className="text-xs text-text-sub truncate">
                      {adj.reason}
                    </div>
                  )}

                  <div
                    className="pt-2 border-t border-card-border flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] text-text-sub truncate">
                      By {adj.adjustedByName || "-"}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isPending && canApprove && (
                        <button
                          type="button"
                          onClick={() => navigate(`/inventory/adjustments/${adjId}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-bold border-none cursor-pointer"
                        >
                          <IconChecklist size={13} /> Review
                        </button>
                      )}
                      {isDraft && (
                        <button
                          type="button"
                          onClick={() => handleDelete(adjId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 text-[11px] font-semibold cursor-pointer"
                        >
                          <IconTrash size={13} /> Delete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(`/inventory/adjustments/${adjId}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-panel text-text-main border-none text-[11px] font-semibold cursor-pointer"
                      >
                        <IconEye size={13} /> View
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table Container */}
        <div className="hidden md:block bg-card border border-card-border rounded-2xl shadow-xs overflow-hidden">
          <Table
            scroll={{ x: "max-content" }}
            columns={columns}
            dataSource={adjustments}
            loading={{ spinning: loading, indicator: <Spinner size="medium" /> }}
            rowKey={(r: Adjustment) => r.id}
            pagination={{ ...pagination, position: ["bottomRight"] }}
            onChange={handleTableChange}
            size="middle"
            className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3.5"
          />
        </div>
      </div>
    </PageContainer>
  );
};

export default AdjustmentsPage;

