import React, { useState, useEffect } from "react";
import { Modal, Form, Input, Select, Checkbox, Row, Col, Alert } from "antd";
import { IconAlertOctagon } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { Order } from "@/model/Order";
import { REFUND_METHOD_OPTIONS } from "@/constant";
import { cancelOrderAction } from "@/actions/ordersActions";

interface ProcessCancelModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface BankAccountOption {
  id: string;
  accountName: string;
}

export const ProcessCancelModal: React.FC<ProcessCancelModalProps> = ({
  open,
  order,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([]);

  const isStore = (order?.from || "").toLowerCase() === "store";
  const refundablePaid = Math.max(0, (order?.paidAmount ?? 0) - (order?.refundedAmount ?? 0));

  useEffect(() => {
    if (open && refundablePaid > 0) {
      api
        .get("/api/v1/erp/finance/bank-accounts")
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : res.data?.dataList || [];
          setBankAccounts(list);
        })
        .catch(() => setBankAccounts([]));
    }
  }, [open, refundablePaid]);

  useEffect(() => {
    if (order && open) {
      form.setFieldsValue({
        reason: isStore ? "CASHIER_ERROR" : "CUSTOMER_REQUEST",
        refundMethod: isStore ? "CASH" : "BANK_TRANSFER",
        bankAccountId: undefined,
        referenceNo: "",
        restock: true,
        sendNotification: !isStore,
        notes: "",
      });
    }
  }, [order, open, form, isStore]);

  if (!order) return null;

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const res = await cancelOrderAction(order.orderId, {
        reason: values.reason,
        notes: values.notes?.trim() || undefined,
        restock: values.restock,
        refundMethod: refundablePaid > 0 ? values.refundMethod : undefined,
        bankAccountId: refundablePaid > 0 ? values.bankAccountId : undefined,
        referenceNo: refundablePaid > 0 ? values.referenceNo?.trim() : undefined,
        isVoid: isStore,
        sendNotification: values.sendNotification,
      });

      const cnRef = res?.creditNote?.id;
      toast.success(
        cnRef
          ? `Order #${order.orderId} ${isStore ? "voided" : "cancelled"} & Credit Note ${cnRef} issued.`
          : `Order #${order.orderId} ${isStore ? "voided" : "cancelled"} successfully.`
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to cancel order");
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
      okText={isStore ? "Confirm Same-Day Void" : "Confirm Cancellation"}
      cancelText="Close"
      width={620}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      title={
        <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
            <IconAlertOctagon size={20} />
          </div>
          <div>
            <div className="leading-tight">
              {isStore ? `Same-Day Void POS Invoice #${order.orderId}` : `Cancel Order #${order.orderId}`}
            </div>
            <div className="text-xs font-mono text-slate-400 font-normal">
              Customer: {order.customer?.name || "Walk-in"} • Total: Rs. {(order.total || 0).toLocaleString("en-LK")}
            </div>
          </div>
        </div>
      }
      okButtonProps={{
        className:
          "bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-slate-200 dark:border-slate-700",
      }}
      destroyOnClose
    >
      <div className="py-1">
        <Alert
          type="error"
          showIcon
          icon={<IconAlertOctagon size={18} />}
          message={isStore ? "Same-Day Manager Void" : "Pre-Dispatch Order Cancellation"}
          description={
            refundablePaid > 0
              ? `This order has Rs. ${refundablePaid.toLocaleString("en-LK", { minimumFractionDigits: 2 })} paid. Cancelling will automatically generate a sequential Credit Note and restock items if checked.`
              : "Cancelling will lock the order and restore reserved items back to inventory stock if checked."
          }
          className="rounded-2xl text-xs font-medium border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/30 mb-5"
        />

        <Form form={form} layout="vertical" className="space-y-3">
          <Form.Item
            name="reason"
            label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Reason</span>}
            rules={[{ required: true, message: "Please select reason" }]}
          >
            <Select className="h-10 text-xs">
              {isStore && <Select.Option value="CASHIER_ERROR">Cashier Entry Mistake (Same-Day Void)</Select.Option>}
              <Select.Option value="CUSTOMER_REQUEST">Customer Requested Cancellation</Select.Option>
              <Select.Option value="OUT_OF_STOCK">Item Out of Stock / Damaged</Select.Option>
              <Select.Option value="UNPAID_EXPIRED">Unpaid Order Timeout / Expired</Select.Option>
              <Select.Option value="SUSPECTED_FRAUD_SPAM">Blacklisted / Suspected Fraud Order</Select.Option>
              <Select.Option value="ADDRESS_UNREACHABLE">Address Unreachable / Invalid Contact</Select.Option>
              <Select.Option value="OTHER">Other Reason</Select.Option>
            </Select>
          </Form.Item>

          {refundablePaid > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-3">
              <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Automatic Credit Note Refund: Rs.{" "}
                {refundablePaid.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
              </div>
              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="refundMethod"
                    className="!mb-2"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Refund Method</span>}
                    rules={[{ required: true }]}
                  >
                    <Select className="h-9 text-xs" options={REFUND_METHOD_OPTIONS} />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="bankAccountId"
                    className="!mb-2"
                    label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Source Bank Account (Optional)</span>}
                  >
                    <Select allowClear placeholder="Select bank account" className="h-9 text-xs">
                      {bankAccounts.map((b) => (
                        <Select.Option key={b.id} value={b.id}>
                          {b.accountName}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item
                name="referenceNo"
                className="!mb-0"
                label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Refund Reference / Slip #</span>}
              >
                <Input placeholder="Optional bank transfer or IPG refund ref" className="h-9 text-xs font-mono rounded-xl" />
              </Form.Item>
            </div>
          )}

          <Form.Item
            name="notes"
            label={<span className="text-xs font-bold text-slate-700 dark:text-slate-300">Notes / Comments</span>}
          >
            <Input.TextArea rows={2} placeholder="Enter cancellation or void rationale..." className="rounded-xl text-xs" />
          </Form.Item>

          <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 space-y-2">
            <Form.Item name="restock" valuePropName="checked" className="!mb-0">
              <Checkbox className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Restock items back to inventory
              </Checkbox>
            </Form.Item>
            <Form.Item name="sendNotification" valuePropName="checked" className="!mb-0">
              <Checkbox className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Send cancellation & credit note notification to customer
              </Checkbox>
            </Form.Item>
          </div>
        </Form>
      </div>
    </Modal>
  );
};
