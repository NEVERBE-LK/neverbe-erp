import React, { useState, useEffect } from "react";
import { Modal, Form, Select, Checkbox, Row, Col, Input, InputNumber, Switch } from "antd";
import { IconCreditCard, IconCoin, IconCheck } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
import { getOrderFinancialSummary } from "./orderStatusUI";
import { recordOrderPaymentAction } from "@/actions/ordersActions";

interface ProcessPaymentModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface BankAccountOption {
  id: string;
  accountName: string;
  bankName?: string;
}

export const ProcessPaymentModal: React.FC<ProcessPaymentModalProps> = ({
  open,
  order,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [markFailed, setMarkFailed] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([]);

  useEffect(() => {
    if (open) {
      api
        .get("/api/v1/erp/finance/bank-accounts")
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : res.data?.dataList || [];
          setBankAccounts(list);
        })
        .catch(() => setBankAccounts([]));
    }
  }, [open]);

  useEffect(() => {
    if (order && open) {
      setMarkFailed(false);
      const { isCOD, balanceDue: defaultDue } = getOrderFinancialSummary(order);

      form.setFieldsValue({
        amount: defaultDue > 0 ? defaultDue : order.total || 0,
        paymentMethod: order.paymentMethod || (isCOD ? "COD" : "Bank Transfer"),
        paymentType: isCOD ? "COD_SETTLEMENT" : "SALE",
        bankAccountId: undefined,
        referenceId: "",
        notes: "",
        autoAdvanceStatus: true,
        sendNotification: true,
      });
    }
  }, [order, open, form]);

  if (!order) return null;

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      if (markFailed) {
        await recordOrderPaymentAction(order.orderId, {
          markPaymentFailed: true,
          notes: values.notes?.trim() || "Marked failed in ERP",
          sendNotification: values.sendNotification,
        });
        toast.success(`Payment for Order #${order.orderId} marked Failed.`);
      } else {
        await recordOrderPaymentAction(order.orderId, {
          amount: Number(values.amount),
          paymentMethod: values.paymentMethod,
          paymentType: values.paymentType,
          bankAccountId: values.bankAccountId || undefined,
          referenceId: values.referenceId?.trim() || undefined,
          notes: values.notes?.trim() || undefined,
          autoAdvanceStatus: values.autoAdvanceStatus,
          sendNotification: values.sendNotification,
        });
        toast.success(`Payment of Rs. ${Number(values.amount).toLocaleString()} recorded for #${order.orderId}!`);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  const { paidAmount: paidSoFar, balanceDue: remainingDue } = getOrderFinancialSummary(order);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText={markFailed ? "Mark Payment Failed" : "Record Payment"}
      cancelText="Cancel"
      width={620}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      title={
        <div className="flex items-center gap-2.5 text-base font-bold text-text-main pb-2 border-b border-card-border">
          <div className="p-2 rounded-xl bg-brand/10 text-brand">
            <IconCreditCard size={20} />
          </div>
          <div>
            <div className="leading-tight">Record Payment • Order #{order.orderId}</div>
            <div className="text-xs font-mono text-text-muted font-normal">
              {order.customer?.name || "Customer"} • {order.paymentMethod || "COD"} ({order.status})
            </div>
          </div>
        </div>
      }
      okButtonProps={{
        icon: <IconCheck size={16} />,
        danger: markFailed,
        className: markFailed
          ? "font-bold text-xs h-10 px-5 rounded-xl cursor-pointer"
          : "bg-brand hover:bg-brand-hover text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-card-border",
      }}
      destroyOnClose
    >
      <div className="py-2 space-y-4">
        <div className="bg-surface border border-card-border rounded-2xl p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-brand/10 text-brand">
                <IconCoin size={22} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-text-main uppercase tracking-wider block">
                  Balance Due ({order.paymentStatus || "Pending"})
                </span>
                <span className="text-xs text-brand font-mono">
                  Total: Rs. {(order.total || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })} • Paid: Rs.{" "}
                  {paidSoFar.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            <span className="text-xl font-bold font-mono text-brand">
              Rs. {remainingDue.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface border border-card-border/80">
          <span className="text-xs font-bold text-text-sub flex-1 min-w-0 leading-snug">
            Mark payment attempt as Failed instead of recording collection
          </span>
          <Switch checked={markFailed} onChange={setMarkFailed} className="shrink-0" />
        </div>

        <Form form={form} layout="vertical" className="space-y-3">
          {!markFailed && (
            <>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="amount"
                    label={<span className="text-xs font-bold text-text-sub">Amount Collected (Rs.)</span>}
                    rules={[{ required: true, message: "Enter amount collected" }]}
                  >
                    <InputNumber min={0.01} step={100} className="w-full h-10 rounded-xl font-mono" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="paymentType"
                    label={<span className="text-xs font-bold text-text-sub">Payment Type</span>}
                    rules={[{ required: true }]}
                  >
                    <Select className="h-10">
                      <Select.Option value="COD_SETTLEMENT">COD Courier Settlement</Select.Option>
                      <Select.Option value="DELIVERY_FEE">Prepaid Delivery Fee</Select.Option>
                      <Select.Option value="SALE">Bank / Card Settlement</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="paymentMethod"
                    label={<span className="text-xs font-bold text-text-sub">Payment Method</span>}
                    rules={[{ required: true }]}
                  >
                    <Select className="h-10">
                      <Select.Option value="COD">COD (Courier Cash)</Select.Option>
                      <Select.Option value="Bank Transfer">Bank Transfer</Select.Option>
                      <Select.Option value="PayHere">PayHere</Select.Option>
                      <Select.Option value="Koko">Koko</Select.Option>
                      <Select.Option value="Cash">Cash</Select.Option>
                      <Select.Option value="Card">Card</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="bankAccountId"
                    label={<span className="text-xs font-bold text-text-sub">Deposit Bank Account (Optional)</span>}
                  >
                    <Select allowClear placeholder="Select bank account" className="h-10">
                      {bankAccounts.map((b) => (
                        <Select.Option key={b.id} value={b.id}>
                          {b.accountName} {b.bankName ? `(${b.bankName})` : ""}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="referenceId"
                label={<span className="text-xs font-bold text-text-sub">Bank / Courier Settlement Ref</span>}
              >
                <Input placeholder="e.g. DMX-REM-8832 or Bank Slip #" className="h-10 font-mono text-xs rounded-xl" />
              </Form.Item>
            </>
          )}

          <Form.Item
            name="notes"
            label={<span className="text-xs font-bold text-text-sub">Notes</span>}
          >
            <Input.TextArea rows={2} placeholder="Optional settlement or failure details" className="rounded-xl text-xs" />
          </Form.Item>

          <div className="bg-surface p-3.5 rounded-xl border border-card-border/70 flex flex-col gap-3">
            {!markFailed && (
              <Form.Item name="autoAdvanceStatus" valuePropName="checked" className="!mb-0">
                <Checkbox className="text-xs font-semibold text-text-sub">
                  Auto-advance status when settled (Pending → Processing, Delivered → Completed)
                </Checkbox>
              </Form.Item>
            )}

            <Form.Item name="sendNotification" valuePropName="checked" className="!mb-0">
              <Checkbox className="text-xs font-semibold text-text-sub">
                Send notification to customer if status advances
              </Checkbox>
            </Form.Item>
          </div>
        </Form>
      </div>
    </Modal>
  );
};
