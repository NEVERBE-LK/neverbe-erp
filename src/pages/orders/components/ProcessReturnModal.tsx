import React, { useState, useEffect, useMemo } from "react";
import { Modal, Form, Input, Select, Checkbox, Row, Col, Alert, InputNumber, Spin, Segmented } from "antd";
import { IconRotate, IconAlertTriangle } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
import { REFUND_METHOD_OPTIONS } from "@/constant";
import { getOrderReturnableAction, processOrderReturnAction } from "@/actions/ordersActions";

interface ProcessReturnModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReturnableItemRow {
  key: string;
  itemId: string;
  variantId: string;
  name: string;
  variantName: string;
  size: string;
  originalQuantity: number;
  remainingQuantity: number;
  price: number;
  discount: number;
  returnQty: number;
  condition: "RESTOCKABLE" | "DAMAGED";
}

export const ProcessReturnModal: React.FC<ProcessReturnModalProps> = ({
  open,
  order,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rows, setRows] = useState<ReturnableItemRow[]>([]);
  const [maxRefundable, setMaxRefundable] = useState(0);
  const [bankAccounts, setBankAccounts] = useState<Array<{ id: string; accountName: string }>>([]);

  const isShippedRTO = (order?.status || "").toLowerCase() === "shipped";

  useEffect(() => {
    if (!order || !open) return;
    setLoading(true);
    Promise.all([
      getOrderReturnableAction(order.orderId),
      api
        .get("/api/v1/erp/finance/bank-accounts")
        .then((r) => (Array.isArray(r.data) ? r.data : r.data?.dataList || []))
        .catch(() => []),
    ])
      .then(([summary, banks]) => {
        setBankAccounts(banks);
        const maxRef = Number(summary?.maxRefundable || 0);
        setMaxRefundable(maxRef);
        const mapped: ReturnableItemRow[] = (summary?.items || []).map((it: any) => {
          const rem = Number(it.remainingQuantity || 0);
          return {
            key: `${it.itemId}::${it.variantId}::${it.size}`,
            itemId: it.itemId,
            variantId: it.variantId || "",
            name: it.name,
            variantName: it.variantName || "",
            size: it.size || "",
            originalQuantity: Number(it.originalQuantity || 0),
            remainingQuantity: rem,
            price: Number(it.price || 0),
            discount: Number(it.discount || 0),
            returnQty: isShippedRTO ? rem : 0,
            condition: "RESTOCKABLE",
          };
        });
        setRows(mapped);
        form.setFieldsValue({
          returnType: isShippedRTO ? "RTO" : "CUSTOMER_RETURN",
          reason: isShippedRTO ? "CUSTOMER_REFUSED" : "WRONG_SIZE_FIT",
          refundMethod: (order.from || "").toLowerCase() === "store" ? "CASH" : "BANK_TRANSFER",
          bankAccountId: undefined,
          referenceNo: "",
          notes: "",
          sendNotification: (order.from || "").toLowerCase() !== "store",
        });
      })
      .catch((err) => {
        toast.error(err?.message || "Failed to load returnable items");
      })
      .finally(() => setLoading(false));
  }, [order, open, isShippedRTO, form]);

  const computedReturnTotal = useMemo(() => {
    return rows.reduce((sum, r) => {
      if (r.returnQty <= 0) return sum;
      const unitNet = Math.max(0, r.price - r.discount);
      return sum + unitNet * r.returnQty;
    }, 0);
  }, [rows]);

  useEffect(() => {
    if (!isShippedRTO && maxRefundable > 0) {
      const suggested = Math.min(computedReturnTotal, maxRefundable);
      form.setFieldValue("refundAmount", Math.round(suggested * 100) / 100);
    } else if (isShippedRTO) {
      form.setFieldValue("refundAmount", 0);
    }
  }, [computedReturnTotal, maxRefundable, isShippedRTO, form]);

  if (!order) return null;

  const handleSubmit = async () => {
    const selectedItems = rows.filter((r) => r.returnQty > 0);
    if (selectedItems.length === 0) {
      toast.error("Select at least one item quantity to return");
      return;
    }
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const res = await processOrderReturnAction(order.orderId, {
        returnType: isShippedRTO ? "RTO" : "CUSTOMER_RETURN",
        reason: values.reason,
        notes: values.notes?.trim() || undefined,
        stockId: order.stockId,
        items: selectedItems.map((r) => ({
          itemId: r.itemId,
          variantId: r.variantId,
          size: r.size,
          quantity: r.returnQty,
          condition: r.condition,
        })),
        refundAmount: maxRefundable > 0 && !isShippedRTO ? Number(values.refundAmount || 0) : 0,
        refundMethod: maxRefundable > 0 && !isShippedRTO ? values.refundMethod : undefined,
        bankAccountId: maxRefundable > 0 && !isShippedRTO ? values.bankAccountId : undefined,
        referenceNo: maxRefundable > 0 && !isShippedRTO ? values.referenceNo?.trim() : undefined,
        sendNotification: values.sendNotification,
      });

      const retId = res?.return?.id;
      const cnId = res?.creditNote?.id;
      toast.success(
        cnId
          ? `Return ${retId} & Credit Note ${cnId} processed!`
          : `Return ${retId || ""} processed successfully!`
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to process return");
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
      okText={isShippedRTO ? "Record Courier RTO" : "Confirm Return & Credit Note"}
      cancelText="Cancel"
      width={740}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      title={
        <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <IconRotate size={20} />
          </div>
          <div>
            <div className="leading-tight">
              {isShippedRTO ? `Record Courier RTO • #${order.orderId}` : `Process Return • #${order.orderId}`}
            </div>
            <div className="text-xs font-mono text-slate-400 font-normal">
              {order.customer?.name || "Customer"} • Paid: Rs. {(order.paidAmount ?? 0).toLocaleString("en-LK")} • Refundable: Rs.{" "}
              {maxRefundable.toLocaleString("en-LK")}
            </div>
          </div>
        </div>
      }
      okButtonProps={{
        className:
          "bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-slate-200 dark:border-slate-700",
      }}
      destroyOnClose
    >
      <Spin spinning={loading}>
        <div className="py-1 space-y-4">
          <Alert
            type="warning"
            showIcon
            icon={<IconAlertTriangle size={18} />}
            message={isShippedRTO ? "Courier Return-To-Origin (RTO) Inspection" : "Item-Level Return Inspection & Credit Note"}
            description="Only items marked RESTOCKABLE are added back to inventory. Damaged items stay written off in COGS."
            className="rounded-2xl text-xs font-medium border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/30"
          />

          {/* Item-level selector */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex justify-between">
              <span>Select Items & Inspection Condition</span>
              <span>Return Value: Rs. {computedReturnTotal.toLocaleString("en-LK", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {rows.map((r, idx) => (
                <div key={r.key} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{r.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {r.variantName || "Standard"} • Size {r.size || "—"} • Rem: {r.remainingQuantity}/{r.originalQuantity} • Rs.{" "}
                      {(r.price - r.discount).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <InputNumber
                      min={0}
                      max={r.remainingQuantity}
                      value={r.returnQty}
                      disabled={r.remainingQuantity === 0}
                      onChange={(val) => {
                        const next = [...rows];
                        next[idx] = { ...next[idx], returnQty: Number(val || 0) };
                        setRows(next);
                      }}
                      className="w-20 h-8 rounded-lg font-mono"
                    />
                    <Segmented
                      size="small"
                      value={r.condition}
                      options={[
                        { label: "Restockable", value: "RESTOCKABLE" },
                        { label: "Damaged", value: "DAMAGED" },
                      ]}
                      onChange={(val) => {
                        const next = [...rows];
                        next[idx] = { ...next[idx], condition: val as "RESTOCKABLE" | "DAMAGED" };
                        setRows(next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Form form={form} layout="vertical" className="space-y-3">
            <Row gutter={12}>
              <Col xs={24} sm={12}>
                <Form.Item
                  name="reason"
                  className="!mb-2"
                  label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Reason</span>}
                  rules={[{ required: true }]}
                >
                  <Select className="h-9 text-xs">
                    <Select.Option value="CUSTOMER_REFUSED">Refused COD Delivery at Door</Select.Option>
                    <Select.Option value="DEFECTIVE">Defective / Damaged Item</Select.Option>
                    <Select.Option value="WRONG_SIZE_FIT">Wrong Size / Fit Issue</Select.Option>
                    <Select.Option value="WRONG_ITEM">Wrong Item Sent</Select.Option>
                    <Select.Option value="CUSTOMER_CHANGED_MIND">Customer Changed Mind</Select.Option>
                    <Select.Option value="OTHER">Other Reason</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              {maxRefundable > 0 && !isShippedRTO && (
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="refundAmount"
                    className="!mb-2"
                    label={
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Refund Amount (Max Rs. {maxRefundable.toLocaleString()})
                      </span>
                    }
                  >
                    <InputNumber min={0} max={maxRefundable} className="w-full h-9 rounded-lg font-mono" />
                  </Form.Item>
                </Col>
              )}
            </Row>

            {maxRefundable > 0 && !isShippedRTO && (
              <Row gutter={12}>
                <Col xs={24} sm={8}>
                  <Form.Item
                    name="refundMethod"
                    className="!mb-2"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Refund Method</span>}
                  >
                    <Select className="h-9 text-xs" options={REFUND_METHOD_OPTIONS} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item
                    name="bankAccountId"
                    className="!mb-2"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Bank Account</span>}
                  >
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
                  <Form.Item
                    name="referenceNo"
                    className="!mb-2"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Refund Ref #</span>}
                  >
                    <Input placeholder="Optional ref" className="h-9 text-xs font-mono rounded-lg" />
                  </Form.Item>
                </Col>
              </Row>
            )}

            <Form.Item
              name="notes"
              className="!mb-2"
              label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Inspection Notes</span>}
            >
              <Input.TextArea rows={2} placeholder="Enter inspection details or notes..." className="rounded-xl text-xs" />
            </Form.Item>

            <Form.Item name="sendNotification" valuePropName="checked" className="!mb-0">
              <Checkbox className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Send return / credit note notification to customer
              </Checkbox>
            </Form.Item>
          </Form>
        </div>
      </Spin>
    </Modal>
  );
};
