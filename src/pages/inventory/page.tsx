import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getUrlInt, getUrlString, syncUrlParams } from "@/lib/urlFilters";
import PageContainer from "../components/container/PageContainer";
import {
  IconSearch,
  IconX,
  IconStack2,
  IconFilter,
  IconMapPin,
  IconDotsVertical,
  IconEye,
} from "@tabler/icons-react";
import { useAppSelector } from "@/lib/hooks";
import api from "@/lib/api";
import { DropdownOption } from "../master/products/page";
import { InventoryItem } from "@/model/InventoryItem";
import toast from "react-hot-toast";
import {
  Table,
  Select,
  Form,
  Space,
  Typography,
  Tag,
  Image,
  Input,
  Dropdown,
  Modal,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps } from "antd";
import Spinner from "@/pages/components/shared/Spinner";

export interface ProductDropdownOption extends DropdownOption {
  buyingPrice?: number;
  sellingPrice?: number;
  variants?: any[];
  availableSizes?: string[];
  thumbnail?: { url: string; file: string; order: number };
  brand?: string;
  category?: string;
}

interface StockLocationOption extends DropdownOption {}

const { Option } = Select;

const InventoryPage = () => {
  const [form] = Form.useForm();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAppSelector((state) => state.authSlice);

  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<ProductDropdownOption[]>([]);
  const [variants, setVariants] = useState<DropdownOption[]>([]);
  const [sizes, setSizes] = useState<DropdownOption[]>([]);
  const [stockLocations, setStockLocations] = useState<StockLocationOption[]>(
    [],
  );

  const [loading, setLoading] = useState(false);
  const [variantLoading, setVariantLoading] = useState(false);

  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const [pagination, setPagination] = useState({
    current: getUrlInt(searchParams, "page", 1),
    pageSize: getUrlInt(searchParams, "size", 10),
    total: 0,
  });

  // --- Data Fetching ---
  useEffect(() => {
    if (currentUser) {
      const initialFilters = {
        search: getUrlString(searchParams, "search", "") || undefined,
        productId: getUrlString(searchParams, "productId", "") || undefined,
        variantId: getUrlString(searchParams, "variantId", "all"),
        size: getUrlString(searchParams, "sizeFilter", "all"),
        stockId: getUrlString(searchParams, "stockId", "all"),
      };
      form.setFieldsValue(initialFilters);
      if (initialFilters.productId) {
        fetchVariantsDropdown(initialFilters.productId);
      }
      fetchInventory(initialFilters);
      fetchDropdown("/api/v1/erp/master/products/dropdown", setProducts);
      fetchDropdown("/api/v1/erp/master/sizes/dropdown", setSizes);
      fetchDropdown("/api/v1/erp/master/stocks/dropdown", setStockLocations);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  const isFirstPagRender = React.useRef(true);
  useEffect(() => {
    if (isFirstPagRender.current) {
      isFirstPagRender.current = false;
      return;
    }
    if (currentUser) {
      fetchInventory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.current, pagination.pageSize]);

  const fetchInventory = async (values?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const filters = values || form.getFieldsValue();
      const params: Record<string, unknown> = {
        page: pagination.current,
        size: pagination.pageSize,
      };
      if (filters.search) params.search = filters.search;
      if (filters.productId) params.productId = filters.productId;
      if (filters.variantId && filters.variantId !== "all")
        params.variantId = filters.variantId;
      if (filters.size && filters.size !== "all")
        params.variantSize = filters.size;
      if (filters.stockId && filters.stockId !== "all")
        params.stockId = filters.stockId;

      const response = await api.get("/api/v1/erp/inventory", { params });
      setInventoryItems(response.data.dataList || []);
      setPagination((prev) => ({
        ...prev,
        total: response.data.rowCount || 0,
      }));
    } catch {
      toast.error("Failed to fetch inventory");
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdown = async (
    url: string,
    setData: (data: DropdownOption[]) => void,
  ) => {
    try {
      const response = await api.get(url);
      setData(response.data || []);
    } catch {
      console.error(`Failed to fetch dropdown data from ${url}`);
    }
  };

  const fetchVariantsDropdown = async (productId: string) => {
    setVariantLoading(true);
    setVariants([]);
    try {
      const response = await api.get(
        `/api/v1/erp/master/products/${productId}/variants/dropdown`,
      );
      setVariants(response.data || []);
    } catch {
      console.error(`Failed to fetch variants for product ${productId}`);
    } finally {
      setVariantLoading(false);
    }
  };

  const persistInventoryFilters = (page: number, size: number, values: any) => {
    syncUrlParams(
      setSearchParams,
      {
        page,
        size,
        search: values.search ? String(values.search).trim() : "",
        productId: values.productId,
        variantId: values.variantId,
        sizeFilter: values.size,
        stockId: values.stockId,
      },
      { size: 10, variantId: "all", sizeFilter: "all", stockId: "all" },
    );
  };

  // --- Handlers ---
  const handleFilterSubmit = (values: any) => {
    persistInventoryFilters(1, pagination.pageSize, values);
    if (pagination.current === 1) {
      fetchInventory(values);
    } else {
      setPagination((prev) => ({ ...prev, current: 1 }));
    }
  };

  const handleClearFilters = () => {
    form.resetFields();
    setVariants([]);
    persistInventoryFilters(1, pagination.pageSize, {});
    handleFilterSubmit({});
  };

  const handleProductChange = (productId: string) => {
    if (productId) {
      fetchVariantsDropdown(productId);
    } else {
      setVariants([]);
    }
    form.setFieldsValue({ variantId: "all" });
  };

  const handleTableChange = (newPagination: {
    current?: number;
    pageSize?: number;
    total?: number;
  }) => {
    const nextPage = newPagination.current || 1;
    const nextSize = newPagination.pageSize || pagination.pageSize;
    persistInventoryFilters(nextPage, nextSize, form.getFieldsValue());
    setPagination(newPagination as typeof pagination);
  };

  const columns: ColumnsType<InventoryItem> = [
    {
      title: "Product",
      key: "product",
      render: (_, record) => {
        const imageUrl = (record as any).thumbnail;
        const productName = (record as any).productName;
        const variantName = (record as any).variantName || "";
        const formattedVariant = variantName.replace(/\b\w/g, (char: string) => char.toUpperCase());

        return (
          <Space size="middle">
            {imageUrl ? (
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-card-border shadow-xs shrink-0 flex items-center justify-center bg-surface cursor-pointer">
                <Image
                  src={imageUrl}
                  alt={productName}
                  width={48}
                  height={48}
                  className="object-cover rounded-lg"
                  preview={{
                    mask: <span className="text-[9px] font-bold">Preview</span>
                  }}
                />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-lg bg-panel flex items-center justify-center text-text-muted shrink-0 border border-card-border">
                <IconStack2 size={20} className="text-text-muted" />
              </div>
            )}
            <div>
              <Typography.Text strong className="block text-text-main text-sm">
                {productName}
              </Typography.Text>
              {formattedVariant ? (
                <Typography.Text type="secondary" className="text-xs">
                  {formattedVariant}
                </Typography.Text>
              ) : (
                <span className="text-text-muted font-semibold text-xs">-</span>
              )}
            </div>
          </Space>
        );
      },
    },
    {
      title: "Size",
      dataIndex: "size",
      key: "size",
      width: 100,
      render: (size) => (
        <Tag className="rounded-full px-3 py-0.5 font-bold bg-surface border-card-border text-text-sub">
          {size}
        </Tag>
      ),
    },
    {
      title: "Location",
      dataIndex: "stockName",
      key: "location",
      render: (locName) => (
        <Space className="text-text-sub">
          <IconMapPin size={16} className="text-text-muted" />
          <span>{locName}</span>
        </Space>
      ),
    },
    {
      title: "Quantity",
      dataIndex: "quantity",
      key: "quantity",
      align: "right",
      render: (qty) => {
        if (qty === 0) {
          return (
            <Tag color="red" className="rounded-lg px-2.5 py-0.5 border-none font-bold">
              Out of Stock
            </Tag>
          );
        }
        if (qty <= 5) {
          return (
            <Tag color="orange" className="rounded-lg px-2.5 py-0.5 border-none font-bold">
              Low Stock: {qty}
            </Tag>
          );
        }
        return (
          <Tag
            color="emerald"
            className="rounded-lg px-2.5 py-0.5 border-none font-bold bg-emerald-50 text-emerald-700"
          >
            {qty} Units
          </Tag>
        );
      },
    },
    {
      title: "Action",
      key: "action",
      align: "right",
      width: 80,
      render: (_, record) => {
        const items: MenuProps["items"] = [
          {
            key: "view",
            label: (
              <span className="flex items-center gap-2 text-xs font-semibold text-text-sub">
                <IconEye size={15} className="text-text-muted" />
                View Details
              </span>
            ),
            onClick: () => {
              setSelectedItem(record);
              setIsViewModalOpen(true);
            },
          },
        ];

        return (
          <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
            <button
              type="button"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-sub hover:bg-panel transition-colors cursor-pointer"
            >
              <IconDotsVertical size={16} />
            </button>
          </Dropdown>
        );
      },
    },
  ];

  const visibleUnits = inventoryItems.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  const lowStockCount = inventoryItems.filter((i) => i.quantity > 0 && i.quantity <= 5).length;
  const outOfStockCount = inventoryItems.filter((i) => i.quantity === 0).length;

  return (
    <PageContainer title="Stock Overview" description="Physical Stock & Inventory Overview">
      <div className="w-full space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-7 bg-brand rounded-full shrink-0" />
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight leading-none font-mono m-0">
                Stock Overview
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-panel text-text-sub border border-card-border font-mono">
                {pagination.total} items
              </span>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-card border border-card-border rounded-2xl p-3.5 sm:p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub font-mono block">
              Total SKUs
            </span>
            <span className="text-lg sm:text-xl font-bold text-text-main font-mono mt-1 block">
              {pagination.total.toLocaleString()}
            </span>
          </div>
          <div className="bg-card border border-card-border rounded-2xl p-3.5 sm:p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub font-mono block">
              Units (This Page)
            </span>
            <span className="text-lg sm:text-xl font-bold text-emerald-700 font-mono mt-1 block">
              {visibleUnits.toLocaleString()}
            </span>
          </div>
          <div className="bg-card border border-card-border rounded-2xl p-3.5 sm:p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub font-mono block">
              Low Stock (≤5)
            </span>
            <span className="text-lg sm:text-xl font-bold text-amber-600 font-mono mt-1 block">
              {lowStockCount}
            </span>
          </div>
          <div className="bg-card border border-card-border rounded-2xl p-3.5 sm:p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-sub font-mono block">
              Out of Stock
            </span>
            <span className="text-lg sm:text-xl font-bold text-rose-600 font-mono mt-1 block">
              {outOfStockCount}
            </span>
          </div>
        </div>

        {/* Filters Card */}
        <div className="bg-card border border-card-border rounded-2xl p-3 sm:p-4 shadow-xs">
          <Form
            form={form}
            layout="vertical"
            onFinish={handleFilterSubmit}
            initialValues={{ search: "", productId: undefined, variantId: undefined, size: undefined, stockId: undefined }}
            className="w-full"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
              <Form.Item name="search" label={<span className="text-xs font-semibold text-text-sub">Search</span>} className="!mb-0">
                <Input
                  prefix={<IconSearch size={15} className="text-text-muted" />}
                  placeholder="Search item name..."
                  allowClear
                  className="rounded-xl w-full h-10"
                />
              </Form.Item>
              <Form.Item name="productId" label={<span className="text-xs font-semibold text-text-sub">Product</span>} className="!mb-0">
                <Select
                  showSearch
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    (option?.label ?? "")
                      .toString()
                      .toLowerCase()
                      .includes(input.toLowerCase())
                  }
                  className="rounded-xl w-full h-10"
                  placeholder="Select Product"
                  onChange={handleProductChange}
                  allowClear
                  options={products.map((p) => ({ value: p.id, label: p.label }))}
                />
              </Form.Item>
              <Form.Item name="variantId" label={<span className="text-xs font-semibold text-text-sub">Variant</span>} className="!mb-0">
                <Select
                  showSearch
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    (option?.label ?? "")
                      .toString()
                      .toLowerCase()
                      .includes(input.toLowerCase())
                  }
                  className="rounded-xl w-full h-10"
                  placeholder="Select Variant"
                  loading={variantLoading}
                  disabled={!variants.length}
                  allowClear
                  options={variants.map((v) => ({ value: v.id, label: v.label }))}
                />
              </Form.Item>
              <Form.Item name="size" label={<span className="text-xs font-semibold text-text-sub">Size</span>} className="!mb-0">
                <Select
                  showSearch
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    (option?.label ?? "")
                      .toString()
                      .toLowerCase()
                      .includes(input.toLowerCase())
                  }
                  className="rounded-xl w-full h-10"
                  placeholder="Select Size"
                  allowClear
                  options={sizes.map((s) => ({ value: s.id, label: s.label }))}
                />
              </Form.Item>
              <Form.Item name="stockId" label={<span className="text-xs font-semibold text-text-sub">Location</span>} className="!mb-0">
                <Select
                  showSearch
                  optionFilterProp="label"
                  filterOption={(input, option) =>
                    (option?.label ?? "")
                      .toString()
                      .toLowerCase()
                      .includes(input.toLowerCase())
                  }
                  className="rounded-xl w-full h-10"
                  placeholder="Select Location"
                  allowClear
                  options={stockLocations.map((s) => ({ value: s.id, label: s.label }))}
                />
              </Form.Item>
              <Form.Item className="!mb-0">
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-all cursor-pointer border-none"
                  >
                    <IconFilter size={14} />
                    Filter
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-card-border bg-transparent hover:bg-surface text-text-sub text-xs font-medium transition-all cursor-pointer"
                  >
                    <IconX size={14} />
                    Clear
                  </button>
                </div>
              </Form.Item>
            </div>
          </Form>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {loading ? (
            <div className="bg-card border border-card-border rounded-2xl p-8 flex justify-center">
              <Spinner size="small" />
            </div>
          ) : inventoryItems.length === 0 ? (
            <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-xs text-text-sub font-mono">
              No stock records found
            </div>
          ) : (
            inventoryItems.map((record) => {
              const imageUrl = (record as any).thumbnail;
              const productName = (record as any).productName;
              const variantName = (record as any).variantName || "";
              return (
                <div
                  key={record.id}
                  onClick={() => {
                    setSelectedItem(record);
                    setIsViewModalOpen(true);
                  }}
                  className="bg-card border border-card-border rounded-2xl p-3.5 shadow-xs space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-xl overflow-hidden border border-card-border bg-surface shrink-0 flex items-center justify-center">
                      {imageUrl ? (
                        <img src={imageUrl} alt={productName} className="w-full h-full object-cover" />
                      ) : (
                        <IconStack2 size={18} className="text-text-muted" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-text-main truncate">
                        {productName}
                      </div>
                      <div className="text-[11px] text-text-sub truncate">
                        {variantName || "Standard"} · Size {record.size}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold font-mono ${
                        record.quantity === 0
                          ? "bg-rose-50 text-rose-700"
                          : record.quantity <= 5
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {record.quantity === 0 ? "Out" : `${record.quantity} Units`}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-card-border flex items-center justify-between text-[11px] text-text-sub">
                    <span className="inline-flex items-center gap-1 truncate">
                      <IconMapPin size={13} className="shrink-0" />
                      {record.stockName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-text-main shrink-0">
                      <IconEye size={13} /> View
                    </span>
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
            dataSource={inventoryItems}
            rowKey="id"
            pagination={{ ...pagination, position: ["bottomRight"] }}
            loading={{ spinning: loading, indicator: <Spinner size="small" /> }}
            onChange={handleTableChange}
            size="small"
            className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3.5"
          />
        </div>
      </div>

      {/* View Item Details Modal */}
      <Modal
        title={null}
        open={isViewModalOpen}
        onCancel={() => setIsViewModalOpen(false)}
        footer={null}
        closable={false}
        width={560}
        centered
        className="[&_.ant-modal-content]:!rounded-2xl [&_.ant-modal-content]:!p-0 [&_.ant-modal-content]:!overflow-hidden [&_.ant-modal-content]:!bg-white [&_.ant-modal-content]:[&_.ant-modal-content]:!border [&_.ant-modal-content]:!border-card-border/80 [&_.ant-modal-content]:"
      >
        {selectedItem && (() => {
          const matchedProduct = products.find((p) => p.id === selectedItem.productId);
          const matchedVariant = matchedProduct?.variants?.find((v: any) => v.variantId === selectedItem.variantId || v.id === selectedItem.variantId);
          const imageUrl = matchedVariant?.images?.[0]?.url || matchedProduct?.thumbnail?.url || (selectedItem as any).thumbnail;

          return (
            <div>
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-card-border flex justify-between items-center bg-surface/50">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-brand rounded-full" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-muted font-mono">
                      Inventory Item Details
                    </span>
                    <h3 className="text-base font-bold text-text-main m-0 leading-tight">
                      {selectedItem.productName || "Product Overview"}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-sub hover:bg-panel transition-colors cursor-pointer"
                >
                  <IconX size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                {/* Product Header Box */}
                <div className="flex items-center gap-4 p-4 rounded-xl bg-surface border border-card-border/60">
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-card-border bg-white shrink-0 flex items-center justify-center">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={selectedItem.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <IconStack2 size={24} className="text-text-muted" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-text-main truncate m-0">
                        {selectedItem.productName || "Product"}
                      </h4>
                      {selectedItem.quantity === 0 ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                          Out of Stock
                        </span>
                      ) : selectedItem.quantity <= 5 ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
                          Low Stock
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
                          In Stock
                        </span>
                      )}
                    </div>
                    {selectedItem.variantName && (
                      <span className="text-xs text-text-muted block font-normal mt-0.5">
                        Variant: {selectedItem.variantName}
                      </span>
                    )}
                    <div className="mt-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-panel/80 text-text-sub">
                        SIZE: {selectedItem.size}
                      </span>
                      {matchedProduct?.brand && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-panel text-text-muted border border-card-border">
                          {matchedProduct.brand}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Stock Location
                    </span>
                    <span className="font-semibold text-text-main flex items-center gap-1 truncate">
                      <IconMapPin size={14} className="text-text-muted shrink-0" />
                      {selectedItem.stockName || selectedItem.stockId}
                    </span>
                  </div>

                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Available Units
                    </span>
                    <span className={`font-bold text-sm ${selectedItem.quantity === 0 ? 'text-rose-600' : selectedItem.quantity <= 5 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {selectedItem.quantity} Units
                    </span>
                  </div>

                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Unit Price
                    </span>
                    <span className="font-semibold text-text-main truncate block">
                      {matchedProduct?.sellingPrice ? `Rs. ${matchedProduct.sellingPrice.toLocaleString()}` : "N/A"}
                    </span>
                  </div>

                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Stock Valuation
                    </span>
                    <span className="font-semibold text-text-main truncate block">
                      {matchedProduct?.sellingPrice ? `Rs. ${(matchedProduct.sellingPrice * selectedItem.quantity).toLocaleString()}` : "N/A"}
                    </span>
                  </div>

                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Product ID
                    </span>
                    <span className="font-mono text-text-sub truncate block">
                      {selectedItem.productId}
                    </span>
                  </div>

                  <div className="p-3 bg-surface rounded-xl border border-card-border">
                    <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted mb-1">
                      Variant ID
                    </span>
                    <span className="font-mono text-text-sub truncate block">
                      {selectedItem.variantId || "Standard"}
                    </span>
                  </div>
                </div>

                {/* Additional Record Meta Box */}
                <div className="p-3.5 bg-surface/80 rounded-xl border border-card-border/60 text-[11px] flex justify-between items-center font-mono">
                  <span className="text-text-muted font-bold uppercase tracking-wider text-[9px]">
                    Inventory Record Key
                  </span>
                  <span className="text-text-sub font-bold">
                    {selectedItem.id || "N/A"}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-card-border bg-surface/50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </PageContainer>
  );
};

export default InventoryPage;
