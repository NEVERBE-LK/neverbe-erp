import React, { useState, useEffect } from "react";
import { Modal, Form, Select, Checkbox, Row, Col, Input, InputNumber, Switch } from "antd";
import { IconCreditCard, IconCoin, IconCheck } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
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
      const isCOD =
        (order.paymentMethod || "").toLowerCase().includes("cod") ||
        (order.paymentMethod || "").toLowerCase().includes("cash on delivery");
      const paidSoFar = order.paidAmount ?? 0;
      const defaultDue = Math.max(0, Math.round(((order.total || 0) - paidSoFar) * 100) / 100);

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

  const paidSoFar = order.paidAmount ?? 0;
  const remainingDue = Math.max(0, (order.total || 0) - paidSoFar);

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
        <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <IconCreditCard size={20} />
          </div>
          <div>
            <div className="leading-tight">Record Payment • Order #{order.orderId}</div>
            <div className="text-xs font-mono text-slate-400 font-normal">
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
          : "bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-slate-200 dark:border-slate-700",
      }}
      destroyOnClose
    >
      <div className="py-2 space-y-4">
        <div className="bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 rounded-2xl p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                <IconCoin size={22} />
              </div>
              <div>
                <span className="text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wider block">
                  Balance Due ({order.paymentStatus || "Pending"})
                </span>
                <span className="text-xs text-blue-600 dark:text-blue-400 font-mono">
                  Total: Rs. {(order.total || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })} • Paid: Rs.{" "}
                  {paidSoFar.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            <span className="text-xl font-bold font-mono text-blue-700 dark:text-blue-300">
              Rs. {remainingDue.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Mark payment attempt as Failed instead of recording collection
          </span>
          <Switch checked={markFailed} onChange={setMarkFailed} />
        </div>

        <Form form={form} layout="vertical" className="space-y-3">
          {!markFailed && (
            <>
              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="amount"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Amount Collected (Rs.)</span>}
                    rules={[{ required: true, message: "Enter amount collected" }]}
                  >
                    <InputNumber min={0.01} step={100} className="w-full h-10 rounded-xl font-mono" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="paymentType"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Payment Type</span>}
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
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Payment Method</span>}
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
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Deposit Bank Account (Optional)</span>}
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
                label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Bank / Courier Settlement Ref</span>}
              >
                <Input placeholder="e.g. DMX-REM-8832 or Bank Slip #" className="h-10 font-mono text-xs rounded-xl" />
              </Form.Item>
            </>
          )}

          <Form.Item
            name="notes"
            label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Notes</span>}
          >
            <Input.TextArea rows={2} placeholder="Optional settlement or failure details" className="rounded-xl text-xs" />
          </Form.Item>

          {!markFailed && (
            <Form.Item name="autoAdvanceStatus" valuePropName="checked" className="!mb-1">
              <Checkbox className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Auto-advance status when settled (Pending → Processing, Delivered → Completed)
              </Checkbox>
            </Form.Item>
          )}

          <Form.Item name="sendNotification" valuePropName="checked" className="mb-0">
            <Checkbox className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Send notification to customer if status advances
            </Checkbox>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
