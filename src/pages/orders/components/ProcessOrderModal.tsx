import React, { useState, useEffect } from "react";
import { Modal, Form, Input, Select, DatePicker, Checkbox, Row, Col } from "antd";
import { IconTruck, IconShieldCheck, IconShieldX } from "@tabler/icons-react";
import { CopyButton } from "@/components/CopyButton";
import toast from "react-hot-toast";
import dayjs from "dayjs";
import { Order } from "@/model/Order";
import { COURIER_OPTIONS } from "@/constant";
import { shipOrderAction } from "@/actions/ordersActions";
import { getOrderFinancialSummary } from "./orderStatusUI";

interface ProcessOrderModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProcessOrderModal: React.FC<ProcessOrderModalProps> = ({
  open,
  order,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (order && open) {
      form.setFieldsValue({
        courier: order.courier || "Domex",
        trackingNumber: order.trackingNumber || "",
        estimatedDelivery: order.estimatedDelivery
          ? dayjs(order.estimatedDelivery as string)
          : dayjs().add(3, "day"),
        notes: "",
        sendNotification: true,
      });
    }
  }, [order, open, form]);

  if (!order) return null;

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      await shipOrderAction(order.orderId, {
        courier: values.courier,
        trackingNumber: values.trackingNumber.trim(),
        estimatedDelivery: values.estimatedDelivery
          ? values.estimatedDelivery.format("YYYY-MM-DD")
          : undefined,
        notes: values.notes?.trim() || undefined,
        sendNotification: values.sendNotification,
      });

      toast.success(`Order #${order.orderId} dispatched & marked Shipped!`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Failed to ship order");
    } finally {
      setSubmitting(false);
    }
  };

  const {
    isCOD,
    isFeePrepaid,
    shippingFee,
    balanceDue: codBalance,
  } = getOrderFinancialSummary(order);
  const isHighRisk = (order.riskStatus === "HIGH_RISK" || order.ipqsRiskLevel === "CRITICAL") && isCOD;
  const recipientName = order.customer?.shippingName || order.customer?.name || "";
  const recipientPhone = order.customer?.shippingPhone || order.customer?.phone || "";
  const recipientEmail = order.customer?.email || "";
  const shippingFullAddress = [
    order.customer?.shippingAddress || order.customer?.address,
    order.customer?.shippingCity || order.customer?.city,
    order.customer?.shippingZip || order.customer?.zip,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Modal
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText="Dispatch & Mark Shipped"
      cancelText="Cancel"
      width={660}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      title={
        <div className="flex items-center gap-2.5 text-base font-bold text-text-main pb-2 border-b border-card-border">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <IconTruck size={20} />
          </div>
          <div className="min-w-0">
            <div className="leading-tight flex items-center gap-1.5 flex-wrap">
              <span>Ship Website Order #{order.orderId}</span>
              <CopyButton value={order.orderId} label="Order ID" />
            </div>
            <div className="text-xs font-mono text-text-muted font-normal">
              Source: {order.from || "Website"} • {order.customer?.name || "Customer"}
            </div>
          </div>
        </div>
      }
      okButtonProps={{
        className:
          "bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 px-5 rounded-xl border-none shadow-xs cursor-pointer",
      }}
      cancelButtonProps={{
        className: "h-10 text-xs font-semibold rounded-xl border-card-border",
      }}
      destroyOnClose
    >
      <div className="py-2">
        <div className="bg-surface border border-card-border/80 rounded-2xl p-4 mb-5">
          <Row gutter={[16, 12]}>
            <Col xs={24} sm={12}>
              <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                Customer Delivery Contact
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-bold text-text-main break-words">
                    {recipientName || "N/A"}
                  </span>
                  <CopyButton value={recipientName} label="Recipient name" />
                </div>
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs text-text-muted font-mono break-all">
                    {recipientPhone || "No Phone"}
                  </span>
                  <CopyButton value={recipientPhone} label="Phone number" />
                </div>
                {recipientEmail && (
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-xs text-text-muted break-all">
                      {recipientEmail}
                    </span>
                    <CopyButton value={recipientEmail} label="Email" />
                  </div>
                )}
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <span className="text-xs text-text-muted break-words">
                    {shippingFullAddress || "No Address"}
                  </span>
                  <CopyButton value={shippingFullAddress} label="Shipping address" />
                </div>
              </div>
            </Col>
            <Col xs={24} sm={12}>
              <div className="text-[10px] font-bold text-text-muted uppercase tracking-wider mb-1">
                Risk & COD Summary
              </div>
              <div className="flex items-center gap-2 mb-1">
                {isHighRisk ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                    <IconShieldX size={12} /> HIGH RISK{" "}
                    {isFeePrepaid ? "(Prepaid Fee Paid)" : "(Prepaid Fee Pending)"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <IconShieldCheck size={12} /> Verified Customer
                  </span>
                )}
              </div>
              <div className="text-xs font-mono font-bold text-text-main flex items-center justify-between gap-2">
                <span>
                  Total: Rs. {(order.total || 0).toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                </span>
                <CopyButton value={(order.total || 0).toFixed(2)} label="Order total" />
              </div>
              {isCOD && codBalance > 0 && (
                <div className="text-xs font-mono font-bold text-amber-700 flex items-center justify-between gap-2">
                  <span>
                    COD Collect: Rs. {codBalance.toLocaleString("en-LK", { minimumFractionDigits: 2 })}
                  </span>
                  <CopyButton value={codBalance.toFixed(2)} label="COD amount" />
                </div>
              )}
              <div className="text-[11px] text-text-muted">
                Payment:{" "}
                <span className="font-semibold text-text-sub">
                  {order.paymentMethod || "COD"} ({order.paymentStatus || "Pending"})
                </span>
              </div>
            </Col>
          </Row>
        </div>

        <Form form={form} layout="vertical" className="space-y-4">
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="courier"
                label={<span className="text-xs font-bold text-text-sub">Courier Partner</span>}
                rules={[{ required: true, message: "Please select courier" }]}
              >
                <Select className="h-10" options={COURIER_OPTIONS} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="trackingNumber"
                label={
                  <span className="text-xs font-bold text-text-sub">
                    Waybill / Tracking Number
                  </span>
                }
                rules={[{ required: true, message: "Tracking number is required to ship order" }]}
              >
                <Input placeholder="e.g. DMX-948201948" className="h-10 font-mono text-xs rounded-xl" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item
                name="estimatedDelivery"
                label={
                  <span className="text-xs font-bold text-text-sub">
                    Estimated Delivery Date
                  </span>
                }
              >
                <DatePicker className="w-full h-10 rounded-xl" format="YYYY-MM-DD" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item
                name="notes"
                label={<span className="text-xs font-bold text-text-sub">Dispatch Notes</span>}
              >
                <Input placeholder="Optional handover notes" className="h-10 text-xs rounded-xl" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="sendNotification" valuePropName="checked" className="mb-0">
            <Checkbox className="text-xs font-bold text-text-sub">
              Send shipment tracking SMS & email to customer
            </Checkbox>
          </Form.Item>
        </Form>
      </div>
    </Modal>
  );
};
