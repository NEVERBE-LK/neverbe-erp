import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlInt, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import {
  IconPlus,
  IconSearch,
  IconEdit,
  IconTrash,
  IconFilter,
  IconX,
  IconDotsVertical,
} from "@tabler/icons-react";
import api from "@/lib/api";
import PageContainer from "../../components/container/PageContainer";
import { useAppSelector } from "@/lib/hooks";
import { Category } from "@/model/Category";
import toast from "react-hot-toast";
import AIDescriptionTextarea from "@/components/AIDescriptionTextarea";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";
import {
  Table,
  Button,
  Input,
  Select,
  Modal,
  Form,
  Switch,
  Dropdown,
} from "antd";
import type { MenuProps } from "antd";
import Spinner from "@/pages/components/shared/Spinner";
import { ColumnsType } from "antd/es/table";

const { Option } = Select;

const CategoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState(() => getUrlString(searchParams, "search", ""));
  const [status, setStatus] = useState<"all" | "active" | "inactive">(
    () => (getUrlString(searchParams, "status", "all") as "all" | "active" | "inactive"),
  );
  const [pagination, setPagination] = useState({
    page: getUrlInt(searchParams, "page", 1),
    size: getUrlInt(searchParams, "size", 10),
    total: 0,
  });

  const { currentUser, loading: authLoading } = useAppSelector(
    (state) => state.authSlice,
  );

  const { showConfirmation } = useConfirmationDialog();

  const [open, setOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form] = Form.useForm();

  // Fetch categories
  const fetchCategories = async (override?: { search?: string; status?: string; page?: number; size?: number }) => {
    try {
      setLoading(true);
      const qSearch = override?.search !== undefined ? override.search : search;
      const qStatus = override?.status !== undefined ? override.status : status;
      const params: Record<string, unknown> = {
        page: override?.page ?? pagination.page,
        size: override?.size ?? pagination.size,
      };
      if (qSearch) params.search = qSearch;
      if (qStatus !== "all") params.status = qStatus;

      const { data } = await api.get("/api/v1/erp/master/categories", {
        params,
      });
      setCategories(data.dataList || []);
      setPagination((prev) => ({ ...prev, total: data.rowCount }));
    } catch (e) {
      console.error("Failed to fetch categories", e);
      toast.error("Failed to fetch categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser && !authLoading) fetchCategories();
  }, [pagination.page, pagination.size, currentUser]);

  // Open Add/Edit Dialog
  const handleOpenDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      form.setFieldsValue({
        name: category.name,
        description: category.description || "",
        status: category.status,
      });
    } else {
      setEditingCategory(null);
      form.resetFields();
      form.setFieldsValue({ status: true });
    }
    setOpen(true);
  };

  // Save (Add/Edit)
  const handleSave = async (values: Record<string, unknown>) => {
    try {
      setSaving(true);
      const payload = {
        name: values.name,
        description: values.description,
        status: values.status,
      };

      const formData = new FormData();
      formData.append("data", JSON.stringify(payload));

      if (editingCategory) {
        const res = await api.put(
          `/api/v1/erp/master/categories/${editingCategory.id}`,
          formData,
        );
        const updated: Category = res.data || {
          ...editingCategory,
          ...payload,
        };
        setCategories((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c)),
        );
      } else {
        const res = await api.post("/api/v1/erp/master/categories", formData);
        const created: Category = res.data;
        if (created) {
          setCategories((prev) => [created, ...prev]);
          setPagination((prev) => ({ ...prev, total: prev.total + 1 }));
        } else {
          await fetchCategories();
        }
      }

      setOpen(false);
      toast.success(editingCategory ? "Category updated" : "Category added");
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      toast.error(err.response?.data?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  // Soft Delete
  const handleDelete = async (id: string) => {
    showConfirmation({
      title: "DELETE CATEGORY?",
      message: "This action cannot be undone.",
      variant: "danger",
      onSuccess: async () => {
        try {
          await api.delete(`/api/v1/erp/master/categories/${id}`);
          setCategories((prev) => prev.filter((c) => c.id !== id));
          setPagination((prev) => ({
            ...prev,
            total: Math.max(0, prev.total - 1),
          }));
          toast.success("Category deleted");
        } catch {
          toast.error("Failed to delete category");
        }
      },
    });
  };

  const persistCategoryFilters = (nextPage: number, nextSize: number, nextSearch: string, nextStatus: string) => {
    syncUrlParams(
      setSearchParams,
      { page: nextPage, size: nextSize, search: nextSearch.trim(), status: nextStatus },
      { size: 10, status: "all" },
    );
  };

  const handleFilterSearch = () => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    persistCategoryFilters(1, pagination.size, search, status);
    fetchCategories({ search, status, page: 1, size: pagination.size });
  };

  const handleClearFilters = () => {
    setSearch("");
    setStatus("all");
    setPagination((prev) => ({ ...prev, page: 1 }));
    persistCategoryFilters(1, pagination.size, "", "all");
    fetchCategories({ search: "", status: "all", page: 1, size: pagination.size });
  };

  const columns: ColumnsType<Category> = [
    {
      title: "Category Name",
      dataIndex: "name",
      key: "name",
      render: (text) => <span className="text-sm font-semibold text-text-main">{text}</span>,
    },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      ellipsis: true,
      render: (text) => <span className="text-xs text-text-sub">{text || "\u2014"}</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 120,
      align: "center",
      render: (status) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
          status
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
            : "bg-panel text-text-muted border-card-border"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status ? "bg-emerald-500 animate-pulse" : "bg-text-muted"}`} />
          {status ? "ACTIVE" : "INACTIVE"}
        </span>
      ),
    },
    {
      title: "",
      key: "actions",
      width: 50,
      align: "center",
      render: (_, record) => {
        const items: MenuProps["items"] = [
          {
            key: "edit",
            icon: <IconEdit size={14} />,
            label: "Edit",
            onClick: () => handleOpenDialog(record),
          },
          { type: "divider" },
          {
            key: "delete",
            icon: <IconTrash size={14} />,
            label: "Delete",
            danger: true,
            onClick: () => handleDelete(record.id!),
          },
        ];
        return (
          <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
            <button className="p-1.5 rounded-md hover:bg-panel text-text-muted hover:text-text-sub transition-colors cursor-pointer">
              <IconDotsVertical size={16} />
            </button>
          </Dropdown>
        );
      },
    },
  ];

  return (
    <PageContainer title="Categories" description="Category Management">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-7 bg-brand rounded-full" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-muted leading-none mb-1 font-mono">
                Master Data Configuration
              </span>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-bold font-display text-text-main tracking-tight leading-none">
                  Categories
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-panel text-text-sub border border-card-border/80">
                  {pagination.total} items
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => handleOpenDialog()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
          >
            <IconPlus size={16} />
            New Category
          </button>
        </div>

        {/* Filters Panel */}
        <div className="bg-white border border-card-border/80 rounded-2xl p-4 shadow-xs">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <Input
                prefix={<IconSearch size={16} className="text-text-muted" />}
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onPressEnter={handleFilterSearch}
                allowClear
                className="rounded-xl"
              />
            </div>
            <div className="w-full md:w-48">
              <Select
                value={status}
                onChange={setStatus}
                style={{ width: "100%" }}
                className="rounded-xl"
              >
                <Option value="all">All Status</Option>
                <Option value="active">Active</Option>
                <Option value="inactive">Inactive</Option>
              </Select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleFilterSearch}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-all cursor-pointer"
              >
                <IconFilter size={14} />
                Filter
              </button>
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-card-border hover:bg-surface text-text-sub text-xs font-medium transition-all cursor-pointer"
              >
                <IconX size={14} />
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white border border-card-border/80 rounded-2xl shadow-xs overflow-hidden">
          <Table
            scroll={{ x: 1000 }}
            columns={columns}
            dataSource={categories}
            loading={{ spinning: loading, indicator: <Spinner size="small" /> }}
            rowKey="id"
            pagination={{
              current: pagination.page,
              pageSize: pagination.size,
              total: pagination.total,
              onChange: (page, size) => {
                persistCategoryFilters(page, size, search, status);
                setPagination((prev) => ({ ...prev, page, size }));
              },
              showSizeChanger: true,
              position: ["bottomRight"],
            }}
            className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3.5"
          />
        </div>

        {/* Modal */}
        <Modal
          title={<span className="text-base font-bold text-text-main">{editingCategory ? "Edit Category" : "New Category"}</span>}
          open={open}
          onCancel={() => setOpen(false)}
          onOk={() => form.submit()}
          confirmLoading={saving}
          okText="Save Category"
          maskClosable={false}
          className="rounded-2xl"
        >
          <Form form={form} layout="vertical" onFinish={handleSave} className="pt-2">
            <Form.Item
              name="name"
              label={<span className="text-xs font-semibold text-text-sub">Category Name</span>}
              rules={[
                { required: true, message: "Please enter category name" },
              ]}
            >
              <Input placeholder="Enter Name..." className="rounded-xl" />
            </Form.Item>

            <Form.Item name="description" label={<span className="text-xs font-semibold text-text-sub">Description</span>}>
              <AIDescriptionTextarea
                rows={4}
                placeholder="Enter category description..."
                className="rounded-xl"
                contextTitle="Category Description"
                aiContext={{ name: Form.useWatch("name", form) || "" }}
              />
            </Form.Item>

            <Form.Item name="status" label={<span className="text-xs font-semibold text-text-sub">Status</span>} valuePropName="checked">
              <Switch checkedChildren="ACTIVE" unCheckedChildren="INACTIVE" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </PageContainer>
  );
};

export default CategoryPage;
