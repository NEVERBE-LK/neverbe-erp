import React, { useState, useEffect, useMemo } from "react";
import { Modal, Form, Input, Select, Checkbox, Row, Col, Alert, InputNumber, Button, Spin, Segmented } from "antd";
import { IconArrowsExchange, IconPlus, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
import { REFUND_METHOD_OPTIONS } from "@/constant";
import { getOrderReturnableAction, processOrderExchangeAction } from "@/actions/ordersActions";

interface ProcessExchangeModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReturnItemRow {
  key: string;
  itemId: string;
  variantId: string;
  name: string;
  variantName: string;
  size: string;
  remainingQuantity: number;
  price: number;
  discount: number;
  returnQty: number;
  condition: "RESTOCKABLE" | "DAMAGED";
}

interface ReplacementRow {
  key: string;
  itemId: string;
  variantId: string;
  name: string;
  variantName: string;
  size: string;
  quantity: number;
  price: number;
  discount: number;
}

export const ProcessExchangeModal: React.FC<ProcessExchangeModalProps> = ({
  open,
  order,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [returnRows, setReturnRows] = useState<ReturnItemRow[]>([]);
  const [replacements, setReplacements] = useState<ReplacementRow[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [bankAccounts, setBankAccounts] = useState<Array<{ id: string; accountName: string }>>([]);

  // Add replacement picker state
  const [selProdId, setSelProdId] = useState("");
  const [selVarId, setSelVarId] = useState("");
  const [selSize, setSelSize] = useState("");
  const [addQty, setAddQty] = useState(1);

  useEffect(() => {
    if (!order || !open) return;
    setLoading(true);
    setReplacements([]);
    setSelProdId("");
    setSelVarId("");
    setSelSize("");
    setAddQty(1);

    Promise.all([
      getOrderReturnableAction(order.orderId),
      api.get("/api/v1/erp/master/products/dropdown").then((r) =>
        Array.isArray(r.data) ? r.data : r.data?.products || r.data?.dataList || []
      ),
      api
        .get("/api/v1/erp/finance/bank-accounts")
        .then((r) => (Array.isArray(r.data) ? r.data : r.data?.dataList || []))
        .catch(() => []),
    ])
      .then(([summary, prods, banks]) => {
        setProducts(Array.isArray(prods) ? prods : []);
        setBankAccounts(banks);
        const mapped: ReturnItemRow[] = (summary?.items || []).map((it: any) => ({
          key: `${it.itemId}::${it.variantId}::${it.size}`,
          itemId: it.itemId,
          variantId: it.variantId || "",
          name: it.name,
          variantName: it.variantName || "",
          size: it.size || "",
          remainingQuantity: Number(it.remainingQuantity || 0),
          price: Number(it.price || 0),
          discount: Number(it.discount || 0),
          returnQty: 0,
          condition: "RESTOCKABLE",
        }));
        setReturnRows(mapped);
        form.setFieldsValue({
          paymentMethod: "Cash",
          refundMethod: "STORE_CREDIT",
          bankAccountId: undefined,
          referenceNo: "",
          notes: "",
          overrideWindow: false,
          overrideReason: "",
          sendNotification: (order.from || "").toLowerCase() !== "store",
        });
      })
      .catch((err) => toast.error(err?.message || "Failed to load exchange data"))
      .finally(() => setLoading(false));
  }, [order, open, form]);

  const selProduct = useMemo(() => products.find((p) => p.id === selProdId) || null, [products, selProdId]);
  const selVariant = useMemo(
    () => (selProduct?.variants || []).find((v: any) => (v.variantId || v.id) === selVarId) || null,
    [selProduct, selVarId]
  );
  const availSizes: string[] = useMemo(() => {
    const s = selVariant?.availableSizes || selVariant?.sizes || selProduct?.availableSizes || [];
    return Array.isArray(s) && s.length > 0 ? s : ["STD"];
  }, [selProduct, selVariant]);

  const returnTotal = useMemo(
    () =>
      returnRows.reduce((s, r) => s + Math.max(0, r.price - r.discount) * (r.returnQty || 0), 0),
    [returnRows]
  );
  const replacementTotal = useMemo(
    () =>
      replacements.reduce((s, r) => s + Math.max(0, r.price - r.discount) * (r.quantity || 0), 0),
    [replacements]
  );
  const priceDiff = Math.round((replacementTotal - returnTotal) * 100) / 100;

  if (!order) return null;

  const handleAddReplacement = () => {
    if (!selProduct) {
      toast.error("Select a replacement product");
      return;
    }
    const sizeVal = selSize || availSizes[0] || "STD";
    const varName = selVariant?.variantName || selVariant?.name || selVariant?.label || "";
    setReplacements((prev) => [
      ...prev,
      {
        key: `${selProduct.id}_${selVarId}_${sizeVal}_${Date.now()}`,
        itemId: selProduct.id,
        variantId: selVarId,
        name: selProduct.label || selProduct.name,
        variantName: varName,
        size: sizeVal,
        quantity: addQty || 1,
        price: Number(selProduct.sellingPrice || 0),
        discount: 0,
      },
    ]);
  };

  const handleSubmit = async () => {
    const returnedItems = returnRows.filter((r) => r.returnQty > 0);
    if (returnedItems.length === 0) {
      toast.error("Select at least one returned item quantity");
      return;
    }
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const res = await processOrderExchangeAction(order.orderId, {
        stockId: order.stockId,
        returnedItems: returnedItems.map((r) => ({
          itemId: r.itemId,
          variantId: r.variantId,
          name: r.name,
          variantName: r.variantName,
          size: r.size,
          quantity: r.returnQty,
          price: r.price,
          discount: r.discount,
          condition: r.condition,
        })),
        replacementItems: replacements.map((rep) => ({
          itemId: rep.itemId,
          variantId: rep.variantId,
          name: rep.name,
          variantName: rep.variantName,
          size: rep.size,
          quantity: rep.quantity,
          price: rep.price,
          discount: rep.discount,
        })),
        paymentMethod: priceDiff > 0 ? values.paymentMethod : undefined,
        paymentReceived: priceDiff > 0 ? priceDiff : 0,
        refundMethod: priceDiff < 0 ? values.refundMethod : undefined,
        bankAccountId: priceDiff !== 0 ? values.bankAccountId : undefined,
        referenceNo: priceDiff !== 0 ? values.referenceNo?.trim() : undefined,
        notes: values.notes?.trim() || undefined,
        overrideWindow: !!values.overrideWindow,
        overrideReason: values.overrideReason?.trim() || undefined,
        sendNotification: values.sendNotification,
      });

      const exId = res?.exchange?.id;
      const cnId = res?.creditNote?.id;
      toast.success(
        cnId
          ? `Immutable Exchange ${exId} & Credit Note ${cnId} processed!`
          : `Immutable Exchange ${exId || ""} processed!`
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to process exchange");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText="Complete Immutable Exchange"
      cancelText="Cancel"
      width={820}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      title={
        <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <IconArrowsExchange size={20} />
          </div>
          <div>
            <div className="leading-tight">Process Immutable Exchange • Order #{order.orderId}</div>
            <div className="text-xs font-mono text-slate-400 font-normal">
              Source: {order.from} • Original invoice items & total stay legally unchanged
            </div>
          </div>
        </div>
      }
      okButtonProps={{
        className:
          "bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-slate-200 dark:border-slate-700",
      }}
      destroyOnClose
    >
      <Spin spinning={loading}>
        <div className="py-1 space-y-4">
          <Alert
            type="info"
            showIcon
            message="Immutable Exchange Ledger"
            description="Original order items remain locked for audit compliance. Stock is restored only for RESTOCKABLE items and deducted for replacements."
            className="rounded-xl text-xs"
          />

          {/* 1. Returned Items */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
              <span>1. Select Returned Items</span>
              <span>Return Value: Rs. {returnTotal.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto">
              {returnRows.map((r, idx) => (
                <div key={r.key} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-800 dark:text-slate-200">{r.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {r.variantName} • Size {r.size || "—"} • Avail: {r.remainingQuantity} • Rs.{" "}
                      {(r.price - r.discount).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <InputNumber
                      min={0}
                      max={r.remainingQuantity}
                      value={r.returnQty}
                      disabled={r.remainingQuantity === 0}
                      onChange={(val) => {
                        const next = [...returnRows];
                        next[idx] = { ...next[idx], returnQty: Number(val || 0) };
                        setReturnRows(next);
                      }}
                      className="w-20 h-8 rounded-lg font-mono"
                    />
                    <Segmented
                      size="small"
                      value={r.condition}
                      options={[
                        { label: "Restock", value: "RESTOCKABLE" },
                        { label: "Damaged", value: "DAMAGED" },
                      ]}
                      onChange={(val) => {
                        const next = [...returnRows];
                        next[idx] = { ...next[idx], condition: val as "RESTOCKABLE" | "DAMAGED" };
                        setReturnRows(next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Replacement Items */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
              <span>2. Add Replacement Items</span>
              <span>Replacement Value: Rs. {replacementTotal.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="p-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select Product"
                  className="sm:col-span-5 h-9"
                  value={selProdId || undefined}
                  onChange={(v) => {
                    setSelProdId(v);
                    setSelVarId("");
                    setSelSize("");
                  }}
                  options={products.map((p) => ({
                    value: p.id,
                    label: `${p.label || p.name} (Rs. ${Number(p.sellingPrice || 0).toLocaleString()})`,
                  }))}
                />
                <Select
                  placeholder="Variant"
                  className="sm:col-span-3 h-9"
                  value={selVarId || undefined}
                  onChange={(v) => {
                    setSelVarId(v);
                    setSelSize("");
                  }}
                  options={(selProduct?.variants || []).map((v: any) => ({
                    value: v.variantId || v.id,
                    label: v.variantName || v.name || v.label,
                  }))}
                />
                <Select
                  placeholder="Size"
                  className="sm:col-span-2 h-9"
                  value={selSize || availSizes[0]}
                  onChange={setSelSize}
                  options={availSizes.map((s) => ({ value: s, label: s }))}
                />
                <Button
                  type="primary"
                  icon={<IconPlus size={14} />}
                  onClick={handleAddReplacement}
                  className="sm:col-span-2 h-9 bg-slate-900 text-white border-none rounded-lg text-xs font-bold"
                >
                  Add
                </Button>
              </div>

              {replacements.length > 0 && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
                  {replacements.map((rep, idx) => (
                    <div key={rep.key} className="py-1.5 flex items-center justify-between text-xs">
                      <span>
                        <strong>{rep.name}</strong> ({rep.variantName || "Std"} / {rep.size}) × {rep.quantity} — Rs.{" "}
                        {((rep.price - rep.discount) * rep.quantity).toLocaleString()}
                      </span>
                      <Button
                        type="text"
                        danger
                        size="small"
                        icon={<IconTrash size={14} />}
                        onClick={() => setReplacements((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 3. Financial Settlement */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-center font-mono text-xs font-bold mb-3">
              <span>Net Price Difference (Replacement - Returned):</span>
              <span
                className={
                  priceDiff > 0
                    ? "text-emerald-600 text-sm"
                    : priceDiff < 0
                    ? "text-amber-600 text-sm"
                    : "text-slate-600 text-sm"
                }
              >
                {priceDiff > 0
                  ? `+Rs. ${priceDiff.toLocaleString()} (Customer Pays Top-up)`
                  : priceDiff < 0
                  ? `-Rs. ${Math.abs(priceDiff).toLocaleString()} (Credit Note / Refund)`
                  : "Rs. 0.00 (Even Exchange)"}
              </span>
            </div>

            <Form form={form} layout="vertical" className="space-y-2">
              {priceDiff > 0 && (
                <Row gutter={12}>
                  <Col xs={24} sm={8}>
                    <Form.Item name="paymentMethod" className="!mb-2" label={<span className="text-xs font-bold">Top-up Method</span>}>
                      <Select className="h-9 text-xs">
                        <Select.Option value="Cash">Cash</Select.Option>
                        <Select.Option value="Bank Transfer">Bank Transfer</Select.Option>
                        <Select.Option value="Card">Card</Select.Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="bankAccountId" className="!mb-2" label={<span className="text-xs font-bold">Bank Account</span>}>
                      <Select allowClear placeholder="Optional" className="h-9 text-xs">
                        {bankAccounts.map((b) => (
                          <Select.Option key={b.id} value={b.id}>
                            {b.accountName}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="referenceNo" className="!mb-2" label={<span className="text-xs font-bold">Reference #</span>}>
                      <Input placeholder="Optional ref" className="h-9 text-xs font-mono rounded-lg" />
                    </Form.Item>
                  </Col>
                </Row>
              )}

              {priceDiff < 0 && (
                <Row gutter={12}>
                  <Col xs={24} sm={8}>
                    <Form.Item name="refundMethod" className="!mb-2" label={<span className="text-xs font-bold">Refund / Credit Method</span>}>
                      <Select className="h-9 text-xs" options={REFUND_METHOD_OPTIONS} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="bankAccountId" className="!mb-2" label={<span className="text-xs font-bold">Bank Account</span>}>
                      <Select allowClear placeholder="Optional" className="h-9 text-xs">
                        {bankAccounts.map((b) => (
                          <Select.Option key={b.id} value={b.id}>
                            {b.accountName}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Form.Item name="referenceNo" className="!mb-2" label={<span className="text-xs font-bold">Reference #</span>}>
                      <Input placeholder="Optional ref" className="h-9 text-xs font-mono rounded-lg" />
                    </Form.Item>
                  </Col>
                </Row>
              )}

              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item name="notes" className="!mb-2" label={<span className="text-xs font-bold">Notes</span>}>
                    <Input placeholder="Optional exchange notes" className="h-9 text-xs rounded-lg" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item name="overrideReason" className="!mb-2" label={<span className="text-xs font-bold">Manager Window Override Reason (if &gt;14d)</span>}>
                    <Input placeholder="Optional override reason" className="h-9 text-xs rounded-lg" />
                  </Form.Item>
                </Col>
              </Row>

              <div className="flex flex-wrap gap-4 pt-1">
                <Form.Item name="overrideWindow" valuePropName="checked" className="!mb-0">
                  <Checkbox className="text-xs font-semibold">Manager Override 14-Day Window</Checkbox>
                </Form.Item>
                <Form.Item name="sendNotification" valuePropName="checked" className="!mb-0">
                  <Checkbox className="text-xs font-semibold">Send Exchange SMS & Email to customer</Checkbox>
                </Form.Item>
              </div>
            </Form>
          </div>
        </div>
      </Spin>
    </Modal>
  );
};
