import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Modal, Table, Select, Input, InputNumber } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  IconPlus,
  IconTrash,
  IconAdjustments,
  IconPackage,
  IconX,
  IconTrendingUp,
  IconTrendingDown,
  IconAlertTriangle,
  IconRotateDot,
  IconArrowsExchange,
} from "@tabler/icons-react";
import api from "@/lib/api";
import Spinner from "@/pages/components/shared/Spinner";
import toast from "react-hot-toast";
import { useAppSelector } from "@/lib/hooks";
import { RootState } from "@/lib/store";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";

// Fluid label style
const labelClass =
  "block text-[10px] font-mono font-bold text-text-muted uppercase tracking-widest mb-1.5 ml-0.5";

type ItemAdjustmentType = "add" | "remove" | "damage" | "return" | "transfer";
type AdjustmentDocType = ItemAdjustmentType | "mixed";

interface Product {
  id: string;
  label: string;
  variants: {
    variantId: string;
    variantName: string;
    sizes: string[];
    images?: { url: string; file?: string; order?: number }[];
  }[];
  availableSizes: string[];
  buyingPrice?: number;
  sellingPrice?: number;
  thumbnail?: { url: string; file: string; order: number };
  brand?: string;
  category?: string;
}

interface Stock {
  id: string;
  label: string;
}

interface AdjustmentItem {
  type: ItemAdjustmentType;
  productId: string;
  productName: string;
  variantId?: string;
  variantName?: string;
  size: string;
  quantity: number;
  stockId: string;
  stockName: string;
  destinationStockId?: string;
  destinationStockName?: string;
}

const TYPE_CONFIG: Record<
  AdjustmentDocType,
  { label: string; shortLabel: string; icon: React.ReactNode; badgeClass: string; activeClass: string }
> = {
  add: {
    label: "Stock Addition",
    shortLabel: "Add",
    icon: <IconTrendingUp size={15} />,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    activeClass: "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs",
  },
  remove: {
    label: "Stock Removal",
    shortLabel: "Remove",
    icon: <IconTrendingDown size={15} />,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    activeClass: "bg-rose-50 text-rose-700 border-rose-300 shadow-xs",
  },
  damage: {
    label: "Damaged Goods",
    shortLabel: "Damage",
    icon: <IconAlertTriangle size={15} />,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    activeClass: "bg-amber-50 text-amber-700 border-amber-300 shadow-xs",
  },
  return: {
    label: "Customer Return",
    shortLabel: "Return",
    icon: <IconRotateDot size={15} />,
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    activeClass: "bg-blue-50 text-blue-700 border-blue-300 shadow-xs",
  },
  transfer: {
    label: "Stock Transfer",
    shortLabel: "Transfer",
    icon: <IconArrowsExchange size={15} />,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    activeClass: "bg-purple-50 text-purple-700 border-purple-300 shadow-xs",
  },
  mixed: {
    label: "Mixed Types",
    shortLabel: "Mixed",
    icon: <IconAdjustments size={15} />,
    badgeClass: "bg-panel text-text-main border-border-strong",
    activeClass: "bg-panel text-text-main border-border-strong shadow-xs",
  },
};

const ITEM_TYPE_KEYS: ItemAdjustmentType[] = ["add", "remove", "damage", "return", "transfer"];

interface NewAdjustmentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const NewAdjustmentModal: React.FC<NewAdjustmentModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { showConfirmation } = useConfirmationDialog();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dropdown Data
  const [products, setProducts] = useState<Product[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);

  // Form State
  const [itemType, setItemType] = useState<ItemAdjustmentType>("add");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<AdjustmentItem[]>([]);

  // Item Form State
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedVariant, setSelectedVariant] = useState("");
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [stockId, setStockId] = useState("");
  const [destinationStockId, setDestinationStockId] = useState("");
  const [currentStockQty, setCurrentStockQty] = useState<number | null>(null);
  const [loadingStock, setLoadingStock] = useState(false);

  const { currentUser } = useAppSelector((state: RootState) => state.authSlice);

  useEffect(() => {
    const fetchQty = async () => {
      if (!selectedProduct || !size || !stockId) {
        setCurrentStockQty(null);
        return;
      }
      setLoadingStock(true);
      try {
        const response = await api.get("/api/v1/erp/inventory/check-quantity", {
          params: {
            productId: selectedProduct,
            variantId: selectedVariant || undefined,
            size,
            stockId,
          },
        });
        setCurrentStockQty(response.data?.quantity ?? 0);
      } catch {
        setCurrentStockQty(0);
      } finally {
        setLoadingStock(false);
      }
    };
    fetchQty();
  }, [selectedProduct, selectedVariant, size, stockId]);

  const fetchData = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    try {
      const [productsRes, stocksRes] = await Promise.all([
        api.get<Product[]>("/api/v1/erp/master/products/dropdown"),
        api.get<Stock[]>("/api/v1/erp/master/stocks/dropdown"),
      ]);
      setProducts(productsRes.data);
      setStocks(stocksRes.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [open]);

  useEffect(() => {
    if (open && currentUser) fetchData();
  }, [open, currentUser, fetchData]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setItemType("add");
      setReason("");
      setNotes("");
      setItems([]);
      setSelectedProduct("");
      setSelectedVariant("");
      setSize("");
      setQuantity(1);
      setStockId("");
      setDestinationStockId("");
      setCurrentStockQty(null);
      setLoadingStock(false);
    }
  }, [open]);

  const docType: AdjustmentDocType = useMemo(() => {
    if (items.length === 0) return itemType;
    const unique = new Set(items.map((i) => i.type));
    return unique.size > 1 ? "mixed" : items[0].type;
  }, [items, itemType]);

  const handleAddItem = () => {
    if (!selectedProduct || !size || quantity <= 0 || !stockId) {
      toast.error("Please fill all item fields");
      return;
    }

    if (itemType === "transfer" && !destinationStockId) {
      toast.error("Please select destination stock location for transfer");
      return;
    }

    const product = products.find((p) => p.id === selectedProduct);
    const stock = stocks.find((s) => s.id === stockId);
    const destStock = stocks.find((s) => s.id === destinationStockId);

    let variantName = "";
    if (selectedVariant && product) {
      const v = product.variants.find((v) => v.variantId === selectedVariant);
      if (v) variantName = v.variantName;
    }

    if (!product || !stock) return;

    const newItem: AdjustmentItem = {
      type: itemType,
      productId: product.id,
      productName: product.label,
      variantId: selectedVariant || undefined,
      variantName: variantName || undefined,
      size,
      quantity,
      stockId: stock.id,
      stockName: stock.label,
      ...(itemType === "transfer" && destStock
        ? {
            destinationStockId: destStock.id,
            destinationStockName: destStock.label,
          }
        : {}),
    };

    setItems([...items, newItem]);
    setSelectedProduct("");
    setSelectedVariant("");
    setSize("");
    setQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSave = async (status: "DRAFT" | "SUBMITTED") => {
    if (!reason.trim()) {
      toast.error("Please enter a reason");
      return;
    }
    if (items.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    const actionText = status === "DRAFT" ? "SAVE DRAFT" : "SUBMIT ADJUSTMENT";

    showConfirmation({
      title: `${actionText}?`,
      message: `Are you sure you want to ${status === "DRAFT" ? "save this as a draft" : "submit this adjustment"}? Total items: ${items.length}`,
      variant: "default",
      onSuccess: async () => {
        setSaving(true);
        try {
          const now = new Date().toISOString();
          const creatorName =
            currentUser?.username || currentUser?.email || "System User";
          const creatorId = currentUser?.userId || "system";

          const fd = new FormData();
          fd.append(
            "data",
            JSON.stringify({
              type: docType,
              reason,
              notes,
              items,
              status,
              adjustedBy: creatorId,
              adjustedByName: creatorName,
              createdAt: now,
              updatedAt: now,
            }),
          );
          await api.post("/api/v1/erp/inventory/adjustments", fd);
          toast.success(
            `Adjustment ${status === "DRAFT" ? "saved as draft" : "submitted"}`,
          );
          onSuccess();
        } catch (error) {
          console.error(error);
          toast.error("Failed to create adjustment");
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const getAvailableSizes = () => {
    const product = products.find((p) => p.id === selectedProduct);
    if (!product) return [];

    if (selectedVariant) {
      const v = product.variants.find((v) => v.variantId === selectedVariant);
      return v ? v.sizes : [];
    }

    if (product.variants && product.variants.length > 0) return [];
    return product.availableSizes || [];
  };

  const currentProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProduct) || null;
  }, [selectedProduct, products]);

  const currentVariant = useMemo(() => {
    if (!currentProduct || !selectedVariant) return null;
    return currentProduct.variants.find((v) => v.variantId === selectedVariant) || null;
  }, [selectedVariant, currentProduct]);

  const showVariantSelect =
    !!(currentProduct &&
    currentProduct.variants &&
    currentProduct.variants.length > 0);
  const availableSizes = getAvailableSizes();

  const columns: ColumnsType<AdjustmentItem> = [
    {
      title: "Product / Variant",
      key: "product",
      render: (_, i) => {
        const prod = products.find((p) => p.id === i.productId);
        const variant = prod?.variants.find((v) => v.variantId === i.variantId);
        const imageUrl = variant?.images?.[0]?.url || prod?.thumbnail?.url;

        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-card-border bg-white flex-shrink-0 flex items-center justify-center">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={i.productName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <IconPackage className="text-text-muted" size={18} />
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-text-main text-xs">{i.productName}</span>
              <span className="text-[10px] text-text-muted">
                {i.variantName ? `${i.variantName} / ` : ""}
                {i.size}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      title: "Type",
      key: "type",
      render: (_, item) => {
        const conf = TYPE_CONFIG[item.type] || TYPE_CONFIG.add;
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${conf.badgeClass}`}>
            {conf.shortLabel}
          </span>
        );
      },
    },
    {
      title: "Qty",
      key: "qty",
      render: (_, item) => {
        const isPositive = item.type === "add" || item.type === "return";
        const isTransfer = item.type === "transfer";
        return (
          <span
            className={`font-bold text-xs font-mono ${
              isTransfer
                ? "text-purple-600"
                : isPositive
                  ? "text-emerald-600"
                  : "text-rose-600"
            }`}
          >
            {isTransfer ? "⇄ " : isPositive ? "+" : "-"}
            {item.quantity}
          </span>
        );
      },
    },
    {
      title: "Location",
      key: "location",
      render: (_, item) => (
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-text-main">
            {item.stockName}
          </span>
          {item.type === "transfer" && (
            <span className="text-[10px] text-purple-600">
              → {item.destinationStockName}
            </span>
          )}
        </div>
      ),
    },
    {
      title: "",
      key: "action",
      align: "right",
      render: (_, __, idx) => (
        <button
          type="button"
          onClick={() => handleRemoveItem(idx as number)}
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors border-none bg-transparent cursor-pointer"
        >
          <IconTrash size={15} />
        </button>
      ),
    },
  ];

  return (
    <Modal
      title={null}
      open={open}
      onCancel={onClose}
      width={1050}
      footer={null}
      closable={false}
      centered
      className="[&_.ant-modal-content]:!rounded-2xl [&_.ant-modal-content]:!p-0 [&_.ant-modal-content]:!overflow-hidden [&_.ant-modal-content]:!bg-white [&_.ant-modal-content]:[&_.ant-modal-content]:!border [&_.ant-modal-content]:!border-card-border/80 [&_.ant-modal-content]:"
    >
      {/* Modal Header */}
      <div className="px-6 py-4 border-b border-card-border flex justify-between items-center bg-surface/50">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-7 bg-brand rounded-full" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-text-muted leading-none mb-1 font-mono">
              Stock Adjustment
            </span>
            <h3 className="text-lg font-bold text-text-main tracking-tight leading-none m-0">
              New Inventory Adjustment
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-text-muted hover:text-text-sub hover:bg-panel transition-colors cursor-pointer"
        >
          <IconX size={18} />
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="large" />
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto no-scrollbar">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Panel: Item Builder & Item List */}
            <div className="lg:col-span-7 space-y-5">
              {/* Item Builder Box */}
              <div className="bg-surface/70 p-4 sm:p-5 border border-card-border/80 rounded-2xl space-y-4">
                <div className="flex items-center gap-2 border-b border-card-border/60 pb-2.5">
                  <span className="w-1.5 h-3.5 bg-brand rounded-full" />
                  <h4 className="text-xs font-bold text-text-main uppercase tracking-widest font-mono m-0">
                    Add Item
                  </h4>
                </div>

                {/* Per-Item Adjustment Type Pills */}
                <div>
                  <label className={labelClass}>Item Action Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {ITEM_TYPE_KEYS.map((tKey) => {
                      const conf = TYPE_CONFIG[tKey];
                      const isSelected = itemType === tKey;
                      return (
                        <button
                          key={tKey}
                          type="button"
                          onClick={() => {
                            setItemType(tKey);
                            if (tKey !== "transfer") setDestinationStockId("");
                          }}
                          className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                            isSelected
                              ? conf.activeClass
                              : "bg-white text-text-sub border-card-border/80 hover:bg-panel"
                          }`}
                        >
                          {conf.icon}
                          <span className="truncate">{conf.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Product Live Preview Header */}
                {currentProduct && (
                  <div className="bg-white border border-card-border/80 rounded-xl p-3.5 flex gap-3 items-center shadow-xs">
                    <div className="w-12 h-12 rounded-lg overflow-hidden border border-card-border bg-white shrink-0 flex items-center justify-center">
                      {currentVariant?.images?.[0]?.url || currentProduct?.thumbnail?.url ? (
                        <img
                          src={currentVariant?.images?.[0]?.url || currentProduct?.thumbnail?.url}
                          alt={currentProduct.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <IconPackage className="text-text-muted" size={20} />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h5 className="text-xs font-bold text-text-main truncate m-0 leading-tight">
                        {currentProduct.label}
                      </h5>
                      
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {currentVariant && (
                          <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                            {currentVariant.variantName}
                          </span>
                        )}
                        {size && (
                          <span className="text-[9px] font-bold text-text-sub bg-panel px-2 py-0.5 rounded-md">
                            Size: {size}
                          </span>
                        )}
                        {currentStockQty !== null && (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${currentStockQty > 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" : "bg-rose-50 text-rose-700 border border-rose-200/60"}`}>
                            Current Stock: {currentStockQty}
                          </span>
                        )}
                        {loadingStock && <Spinner size="small" />}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Product</label>
                    <Select
                      className="w-full rounded-xl"
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        (option?.label ?? "")
                          .toString()
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      placeholder="Select Product"
                      value={selectedProduct || undefined}
                      onChange={(val) => {
                        setSelectedProduct(val);
                        setSelectedVariant("");
                        setSize("");
                      }}
                      options={products.map((p) => ({
                        value: p.id,
                        label: p.label,
                      }))}
                    />
                  </div>
                  {showVariantSelect && (
                    <div>
                      <label className={labelClass}>Variant</label>
                      <Select
                        className="w-full rounded-xl"
                        showSearch
                        optionFilterProp="label"
                        filterOption={(input, option) =>
                          (option?.label ?? "")
                            .toString()
                            .toLowerCase()
                            .includes(input.toLowerCase())
                        }
                        placeholder="Select Variant"
                        value={selectedVariant || undefined}
                        onChange={(val) => {
                          setSelectedVariant(val);
                          setSize("");
                        }}
                        options={currentProduct?.variants.map((v) => ({
                          value: v.variantId,
                          label: v.variantName,
                        }))}
                      />
                    </div>
                  )}
                  <div>
                    <label className={labelClass}>Size</label>
                    <Select
                      className="w-full rounded-xl"
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        (option?.label ?? "")
                          .toString()
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      placeholder="Select Size"
                      value={size || undefined}
                      onChange={setSize}
                      disabled={
                        !selectedProduct ||
                        (showVariantSelect && !selectedVariant)
                      }
                      options={availableSizes.map((s) => ({
                        value: s,
                        label: s,
                      }))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Quantity</label>
                    <InputNumber
                      className="w-full rounded-xl"
                      min={1}
                      value={quantity}
                      onChange={(val) => setQuantity(Number(val))}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Source Stock Location</label>
                    <Select
                      className="w-full rounded-xl"
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        (option?.label ?? "")
                          .toString()
                          .toLowerCase()
                          .includes(input.toLowerCase())
                      }
                      placeholder="Select Location"
                      value={stockId || undefined}
                      onChange={setStockId}
                      options={stocks.map((s) => ({
                        value: s.id,
                        label: s.label,
                      }))}
                    />
                  </div>
                  {itemType === "transfer" && (
                    <div>
                      <label className={labelClass}>
                        Destination Location
                      </label>
                      <Select
                        className="w-full rounded-xl"
                        showSearch
                        optionFilterProp="label"
                        filterOption={(input, option) =>
                          (option?.label ?? "")
                            .toString()
                            .toLowerCase()
                            .includes(input.toLowerCase())
                        }
                        placeholder="Select Destination"
                        value={destinationStockId || undefined}
                        onChange={setDestinationStockId}
                        options={stocks
                          .filter((s) => s.id !== stockId)
                          .map((s) => ({ value: s.id, label: s.label }))}
                      />
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="w-full h-10 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all border-none"
                  >
                    <IconPlus size={16} />
                    Add Item to Adjustment
                  </button>
                </div>
              </div>

              {/* Items Table / Mobile List Box */}
              <div className="bg-white border border-card-border/80 rounded-2xl overflow-hidden shadow-xs">
                <div className="px-4 sm:px-5 py-3 border-b border-card-border bg-surface/50 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-muted font-mono">
                    Items List ({items.length})
                  </span>
                </div>

                {/* Mobile Items Cards */}
                <div className="md:hidden divide-y divide-card-border max-h-[260px] overflow-y-auto">
                  {items.length === 0 ? (
                    <div className="p-6 text-center text-xs text-text-sub font-mono">
                      No items added yet
                    </div>
                  ) : (
                    items.map((item, idx) => {
                      const conf = TYPE_CONFIG[item.type] || TYPE_CONFIG.add;
                      const isPositive = item.type === "add" || item.type === "return";
                      const isTransfer = item.type === "transfer";
                      return (
                        <div key={idx} className="p-3.5 flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${conf.badgeClass}`}>
                                {conf.shortLabel}
                              </span>
                              <span className="text-xs font-semibold text-text-main truncate">
                                {item.productName}
                              </span>
                            </div>
                            <div className="text-[11px] text-text-muted font-mono">
                              {item.variantName ? `${item.variantName} · ` : ""}{item.size} · {item.stockName}
                              {item.type === "transfer" && item.destinationStockName ? ` → ${item.destinationStockName}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs font-bold font-mono ${
                                isTransfer ? "text-purple-600" : isPositive ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {isTransfer ? "⇄" : isPositive ? "+" : "-"}
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-text-muted hover:text-rose-600 hover:bg-rose-50 border-none bg-transparent cursor-pointer"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block">
                  <Table
                    bordered={false}
                    scroll={{ y: 220, x: 520 }}
                    columns={columns}
                    dataSource={items}
                    size="small"
                    rowKey={(_, idx) => idx as number}
                    pagination={false}
                    className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3"
                  />
                </div>
              </div>
            </div>

            {/* Right Panel: Reason, Notes & Actions */}
            <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                {/* General Info Card */}
                <div className="bg-white p-5 border border-card-border/80 rounded-2xl shadow-xs space-y-4">
                  <div className="flex items-center gap-2 border-b border-card-border pb-2.5">
                    <span className="w-1.5 h-3.5 bg-brand rounded-full" />
                    <h4 className="text-xs font-bold text-text-main uppercase tracking-widest font-mono m-0">
                      Reason & Audit Notes
                    </h4>
                  </div>

                  <div>
                    <label className={labelClass}>Stated Reason *</label>
                    <Input
                      className="h-10 rounded-xl"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g., Physical count correction"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Auditor Notes</label>
                    <Input.TextArea
                      rows={3}
                      className="rounded-xl"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional additional notes..."
                    />
                  </div>
                </div>

                {/* Summary Card */}
                <div className="bg-white border border-card-border/80 p-4 rounded-2xl shadow-xs flex justify-between items-center gap-3">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest font-mono">
                      Adjustment Summary
                    </span>
                    <span className="text-xs font-bold text-text-main">
                      {TYPE_CONFIG[docType].label}
                    </span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest font-mono">
                      Items Count
                    </span>
                    <span className="text-lg font-black text-emerald-600">
                      {items.length} Lines
                    </span>
                  </div>
                </div>

                {/* Notice */}
                <div className="p-3.5 bg-amber-50/60 border border-amber-200/60 rounded-2xl text-[11px] text-amber-800 font-medium leading-relaxed flex gap-2">
                  <span className="text-sm leading-none shrink-0">⚠️</span>
                  <span>
                    Stock level updates require approval review before physical stock values change.
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="bg-white border border-card-border/80 p-5 rounded-2xl shadow-xs space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleSave("SUBMITTED")}
                  disabled={saving}
                  className="w-full h-11 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all border-none disabled:opacity-50"
                >
                  <IconAdjustments size={17} />
                  SUBMIT ADJUSTMENT
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSave("DRAFT")}
                    disabled={saving}
                    className="h-9 rounded-xl bg-panel text-text-sub border border-card-border/80 text-xs font-semibold cursor-pointer hover:bg-panel transition-colors disabled:opacity-50"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="h-9 rounded-xl border border-card-border text-text-muted hover:text-text-sub text-xs font-medium cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default NewAdjustmentModal;

