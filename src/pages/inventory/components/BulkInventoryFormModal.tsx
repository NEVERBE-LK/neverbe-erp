import React, { useState, useEffect, useMemo } from "react";
import { DropdownOption } from "@/pages/master/products/page";
import { ProductDropdownOption } from "../page";
import api from "@/lib/api";
import toast from "react-hot-toast";
import {
  Modal,
  Select,
  Button,
  Card,
  Typography,
  Row,
  Col,
  InputNumber,
  Tag,
} from "antd";
import Spinner from "@/pages/components/shared/Spinner";
import { IconStack2, IconScale, IconPackage, IconAlertCircle } from "@tabler/icons-react";
import { formatVariantName } from "@/utils/format";

const { Title, Text } = Typography;
const { Option } = Select;

interface StockLocationOption extends DropdownOption {}

interface VariantDropdownOption {
  id: string;
  label: string;
  sizes: string[];
  images?: { url: string; file?: string; order?: number }[];
}

interface BulkInventoryFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  products: ProductDropdownOption[];
  stockLocations: StockLocationOption[];
}

const BulkInventoryFormModal: React.FC<BulkInventoryFormModalProps> = ({
  open,
  onClose,
  onSave,
  products,
  stockLocations,
}) => {
  const [variants, setVariants] = useState<VariantDropdownOption[]>([]);
  const [selectedVariant, setSelectedVariant] =
    useState<VariantDropdownOption | null>(null);

  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>(
    {},
  );
  const [currentStock, setCurrentStock] = useState<Record<string, number>>({});

  const [loadingVariants, setLoadingVariants] = useState(false);
  const [loadingStock, setLoadingStock] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form selections
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [stockId, setStockId] = useState("");

  useEffect(() => {
    if (open) {
      setProductId("");
      setVariantId("");
      setStockId("");
      setVariants([]);
      setSelectedVariant(null);
      setSizeQuantities({});
      setCurrentStock({});
      setSaving(false);
    }
  }, [open]);

  // Fetch variants when product changes
  const fetchVariants = async (pid: string) => {
    if (!pid) {
      setVariants([]);
      return;
    }
    setLoadingVariants(true);
    setVariantId("");
    setSelectedVariant(null);
    try {
      const response = await api.get(
        `/api/v1/erp/master/products/${pid}/variants/dropdown`,
      );
      setVariants(response.data || []);
    } catch {
      setVariants([]);
    } finally {
      setLoadingVariants(false);
    }
  };

  // Fetch current stock
  useEffect(() => {
    const fetchCurrentStock = async () => {
      if (!productId || !variantId || !stockId || !selectedVariant) {
        setCurrentStock({});
        return;
      }

      setLoadingStock(true);
      const stockData: Record<string, number> = {};
      try {
        const promises = selectedVariant.sizes.map(async (size) => {
          try {
            const response = await api.get(
              "/api/v1/erp/inventory/check-quantity",
              {
                params: { productId, variantId, size, stockId },
              },
            );
            stockData[size] = response.data?.quantity ?? 0;
          } catch {
            stockData[size] = 0;
          }
        });
        await Promise.all(promises);
        setCurrentStock(stockData);
        setSizeQuantities(stockData);
      } catch {
        // ignore
      } finally {
        setLoadingStock(false);
      }
    };

    fetchCurrentStock();
  }, [productId, variantId, stockId, selectedVariant]);

  const handleProductChange = (value: string) => {
    setProductId(value);
    fetchVariants(value);
  };

  const handleVariantChange = (value: string) => {
    setVariantId(value);
    const v = variants.find((i) => i.id === value) || null;
    setSelectedVariant(v);
    if (v) {
      const initial: Record<string, number> = {};
      v.sizes.forEach((s) => (initial[s] = 0));
      setSizeQuantities(initial);
    } else {
      setSizeQuantities({});
    }
    setCurrentStock({});
  };

  const handleQuantityChange = (size: string, value: number | null) => {
    setSizeQuantities((prev) => ({
      ...prev,
      [size]: value || 0,
    }));
  };

  const selectedProduct = useMemo(() => {
    if (!productId) return null;
    return products.find((p) => p.id === productId) || null;
  }, [productId, products]);

  const changedCount = useMemo(() => {
    return Object.entries(sizeQuantities).filter(
      ([size, qty]) => qty !== (currentStock[size] ?? 0),
    ).length;
  }, [sizeQuantities, currentStock]);

  const handleSubmit = async () => {
    if (!productId || !variantId || !stockId) {
      toast("Missing Required Selections");
      return;
    }

    if (changedCount === 0) {
      toast("No changes detected");
      return;
    }

    setSaving(true);
    try {
      const data = {
        bulk: true,
        productId,
        variantId,
        stockId,
        sizeQuantities: Object.entries(sizeQuantities)
          .filter(([size, qty]) => qty !== (currentStock[size] ?? 0))
          .map(([size, quantity]) => ({ size, quantity })),
      };

      const formData = new FormData();
      formData.append("data", JSON.stringify(data));

      const response = await api.post("/api/v1/erp/inventory", formData);
      toast.success(`Bulk entry success: ${response.data.success} updated`);
      onSave();
      onClose();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={
        <div className="flex items-center gap-2.5 pb-3 border-b border-card-border/80">
          <div className="w-8 h-8 rounded-xl bg-panel flex items-center justify-center text-text-main border border-card-border/80">
            <IconStack2 size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-text-main leading-tight">
              Bulk Stock Entry
            </div>
            <div className="text-[9px] text-text-muted font-bold uppercase tracking-wider font-mono">
              Inventory Distribution Form
            </div>
          </div>
        </div>
      }
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={saving}
      okText={`Save Updates (${changedCount})`}
      okButtonProps={{
        disabled: changedCount === 0,
        className: "bg-brand hover:bg-brand-hover text-white border-none h-10 px-5 rounded-xl text-xs font-semibold shadow-xs",
      }}
      cancelButtonProps={{ className: "h-10 rounded-xl text-xs font-semibold border-card-border" }}
      width={800}
      maskClosable={false}
      centered
      styles={{ body: { padding: "16px 0 8px 0" } }}
    >
      <div className="space-y-4">
        {selectedProduct && (
          <div className="mb-4 bg-surface/50 border border-card-border/80 rounded-2xl p-4 flex gap-4 items-center relative overflow-hidden transition-all duration-300">
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-card-border bg-white flex-shrink-0 flex items-center justify-center relative group">
              {selectedVariant?.images?.[0]?.url || selectedProduct?.thumbnail?.url ? (
                <img
                  src={selectedVariant?.images?.[0]?.url || selectedProduct?.thumbnail?.url}
                  alt={selectedProduct.label}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <IconPackage className="text-text-muted" size={28} />
              )}
              {selectedVariant?.images?.[0]?.url && (
                <span className="absolute bottom-1 right-1 bg-brand/90 text-[8px] font-bold text-white px-1 py-0.5 rounded uppercase tracking-wider">
                  Variant
                </span>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-1.5 items-center mb-1">
                {selectedProduct.brand && (
                  <span className="bg-panel text-[9px] font-bold uppercase text-text-sub px-2 py-0.5 rounded-full border border-card-border/80 font-mono">
                    {selectedProduct.brand}
                  </span>
                )}
                {selectedProduct.category && (
                  <span className="bg-emerald-50 text-[9px] font-bold uppercase text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200/60 font-mono">
                    {selectedProduct.category}
                  </span>
                )}
              </div>
              
              <h3 className="text-sm font-bold text-text-main leading-snug truncate">
                {selectedProduct.label}
              </h3>
              
              <div className="flex items-baseline gap-4 mt-2">
                <div>
                  <span className="block text-[8px] font-bold text-text-muted uppercase tracking-wider font-mono">Buying Price</span>
                  <span className="text-xs font-semibold text-text-muted font-mono">LKR {selectedProduct.buyingPrice?.toLocaleString() || "0"}</span>
                </div>
                <div className="h-5 w-px bg-panel self-center" />
                <div>
                  <span className="block text-[8px] font-bold text-text-muted uppercase tracking-wider font-mono">Selling Price</span>
                  <span className="text-xs font-bold text-text-main font-mono">LKR {selectedProduct.sellingPrice?.toLocaleString() || "0"}</span>
                </div>
                {selectedVariant && (
                  <>
                    <div className="h-5 w-px bg-panel self-center" />
                    <div>
                      <span className="block text-[8px] font-bold text-text-muted uppercase tracking-wider font-mono">Active Variant</span>
                      <span className="text-xs font-bold text-brand truncate max-w-[120px] block font-mono uppercase">
                        {formatVariantName(selectedVariant.label)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <span className="block text-xs font-semibold text-text-sub mb-1.5">Product</span>
            <Select
              className="w-full rounded-xl"
              placeholder="Select Product..."
              value={productId || undefined}
              onChange={handleProductChange}
              showSearch
              optionFilterProp="children"
              disabled={saving}
            >
              {products.map((p) => (
                <Option key={p.id} value={p.id}>
                  {p.label}
                </Option>
              ))}
            </Select>
          </Col>

          <Col xs={24} sm={12}>
            <span className="block text-xs font-semibold text-text-sub mb-1.5">Variant</span>
            <Select
              className="w-full rounded-xl"
              placeholder="Select Variant..."
              value={variantId || undefined}
              onChange={handleVariantChange}
              loading={loadingVariants}
              disabled={saving || !productId}
            >
              {variants.map((v) => (
                <Option key={v.id} value={v.id}>
                  {formatVariantName(v.label)}
                </Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={12}>
            <span className="block text-xs font-semibold text-text-sub mb-1.5">Stock Location</span>
            <Select
              className="w-full rounded-xl"
              placeholder="Select Stock Location..."
              value={stockId || undefined}
              onChange={setStockId}
              disabled={saving}
            >
              {stockLocations.map((s) => (
                <Option key={s.id} value={s.id}>
                  {s.label}
                </Option>
              ))}
            </Select>
          </Col>
        </Row>

        <div className="pt-4 border-t border-card-border">
          {loadingStock ? (
            <div className="text-center py-10">
              <Spinner />
            </div>
          ) : selectedVariant && stockId ? (
            <div>
              <div className="mb-4 flex justify-between items-center">
                <Text className="text-xs font-bold text-text-muted uppercase tracking-wider">
                  Size Distribution Grid
                </Text>
                <Tag color="cyan" className="rounded-full px-2.5 font-bold">
                  {changedCount} sizes changed
                </Tag>
              </div>

              {selectedVariant.sizes.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {selectedVariant.sizes.map((size) => {
                    const current = currentStock[size] ?? 0;
                    const newVal = sizeQuantities[size] ?? 0;
                    const isChanged = newVal !== current;

                    return (
                      <Card
                        key={size}
                        size="small"
                        className={`rounded-2xl border ${
                          isChanged
                            ? "border-green-200 bg-green-50/50 shadow-sm"
                            : "border-card-border bg-surface/50"
                        } transition-all duration-200`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <Text className="text-xs font-bold text-text-sub">{size}</Text>
                          <Text type="secondary" className="text-[10px] font-bold">
                            Current: {current}
                          </Text>
                        </div>
                        <InputNumber
                          min={0}
                          className="w-full rounded-lg"
                          value={sizeQuantities[size]}
                          onChange={(val) => handleQuantityChange(size, val)}
                        />
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-text-muted font-semibold text-xs bg-surface rounded-2xl border border-card-border">
                  No sizes defined for this variant.
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-text-muted font-bold text-xs border border-dashed border-card-border rounded-2xl bg-surface/50 flex flex-col items-center justify-center gap-2">
              <IconAlertCircle size={24} className="text-text-muted" />
              <span>SELECT PRODUCT, VARIANT AND STOCK LOCATION TO CONFIGURE SIZES</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default BulkInventoryFormModal;
