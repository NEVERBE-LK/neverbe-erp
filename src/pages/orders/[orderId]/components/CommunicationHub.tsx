import React, { useState, useEffect } from "react";
import {
  Tabs,
  Form,
  Input,
  Button,
  Empty,
  Spin,
} from "antd";
import {
  IconMessage2,
  IconMail,
  IconSend,
  IconHistory,
  IconTemplate,
  IconRefresh,
  IconCheck,
  IconAlertCircle,
  IconLoader,
} from "@tabler/icons-react";
import api from "@/lib/api";
import toast from "react-hot-toast";
import dayjs from "dayjs";

interface CommunicationLog {
  id: string;
  type: string;
  to: string;
  content: string;
  status?: string;
  createdAt: any;
}

interface CommunicationHubProps {
  orderId: string;
  customerName?: string;
}

const CommunicationHub: React.FC<CommunicationHubProps> = ({
  orderId,
  customerName = "Customer",
}) => {
  const [logs, setLogs] = useState<CommunicationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState("sms");
  const [messageText, setMessageText] = useState("");

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/v1/erp/orders/${orderId}/notifications`);
      const logsData = response.data?.data || response.data || [];
      setLogs(Array.isArray(logsData) ? logsData : []);
    } catch (error) {
      console.error("Failed to fetch notification logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) fetchLogs();
  }, [orderId]);

  const onFinish = async (values: any) => {
    try {
      setSending(true);
      await api.post(`/api/v1/erp/orders/${orderId}/notifications`, {
        type: activeTab,
        content: values.content,
        subject: values.subject,
      });
      toast.success("Notification sent successfully");
      form.resetFields();
      setMessageText("");
      fetchLogs();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send notification");
    } finally {
      setSending(false);
    }
  };

  const applyTemplate = (templateType: string) => {
    let content = "";
    const name = customerName.split(" ")[0];
    const upperId = orderId.toUpperCase();

    if (templateType === "delay") {
      content = `neverbe: Hi ${name}, unfortunately your order #${upperId} is slightly delayed due to a logistics issue. We expect to ship it within 48 hours. Sorry for the trouble!`;
    } else if (templateType === "quick_update") {
      content = `neverbe: Hi ${name}, just a quick update that we are working on your order #${upperId}. We will notify you as soon as it's out for delivery!`;
    }

    form.setFieldsValue({ content });
    setMessageText(content);
  };

  const formatDate = (dateValue: any) => {
    if (!dateValue) return "-";
    return dayjs(dateValue).format("DD MMM, hh:mm A");
  };

  const getSMSCount = (text: string) => {
    if (!text) return { chars: 0, parts: 0, limit: 160, isUnicode: false };
    const chars = text.length;
    const isUnicode = /[^\u0000-\u007F]/.test(text);
    const limit = isUnicode ? 70 : 160;
    const parts = Math.ceil(chars / limit) || 1;
    return { chars, parts, limit, isUnicode };
  };

  const smsMetrics = getSMSCount(messageText);

  return (
    <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl shadow-xs overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Left Side: Message Dispatch Form */}
        <div className="p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-card-border dark:border-card-border-dark bg-slate-50/30 dark:bg-slate-900/20 min-w-0">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
              <IconMessage2 size={20} />
            </div>
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-wider text-text-sub font-mono">
                Comms Center
              </span>
              <h4 className="text-sm sm:text-base font-extrabold text-text-main dark:text-text-main-dark leading-tight m-0">
                Send Notification
              </h4>
            </div>
          </div>

          <Tabs
            activeKey={activeTab}
            onChange={(key) => {
              setActiveTab(key);
              form.resetFields();
              setMessageText("");
            }}
            className="mb-4 custom-erp-tabs"
            items={[
              {
                key: "sms",
                label: (
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <IconMessage2 size={15} />
                    SMS
                  </span>
                ),
              },
              {
                key: "email",
                label: (
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    <IconMail size={15} />
                    Email
                  </span>
                ),
              },
            ]}
          />

          <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false}>
            {activeTab === "email" && (
              <Form.Item
                name="subject"
                label={<span className="text-[10px] font-bold text-text-sub uppercase">Subject</span>}
                rules={[{ required: true, message: "Please enter email subject" }]}
              >
                <Input
                  placeholder="Enter email subject..."
                  className="h-10 rounded-xl border-card-border"
                />
              </Form.Item>
            )}

            <Form.Item
              name="content"
              label={
                <div className="flex justify-between items-center w-full gap-2">
                  <span className="text-[10px] font-bold text-text-sub uppercase">Message Content</span>
                  {activeTab === "sms" && messageText.length > 0 && (
                    <span className={`text-[9px] font-bold ${smsMetrics.parts > 1 ? "text-amber-600" : "text-text-sub"}`}>
                      {smsMetrics.chars}/{smsMetrics.limit} ({smsMetrics.parts} part{smsMetrics.parts > 1 ? "s" : ""})
                    </span>
                  )}
                </div>
              }
              rules={[{ required: true, message: "Please enter message content" }]}
            >
              <Input.TextArea
                rows={5}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder={`Type your ${activeTab === "sms" ? "SMS body" : "email message"} here...`}
                className="rounded-xl border-card-border p-3"
              />
            </Form.Item>

            {activeTab === "sms" && (
              <div className="flex flex-wrap justify-between items-center gap-1 text-[10px] font-bold text-text-sub mb-4 px-1">
                <span>
                  {smsMetrics.isUnicode ? "Unicode mode" : "Standard GSM 7-bit"}
                </span>
                <span>Limit: {smsMetrics.limit} chars/part</span>
              </div>
            )}

            <div className="bg-card dark:bg-card-dark p-3 border border-card-border dark:border-card-border-dark rounded-xl mb-4">
              <span className="block text-[9px] font-black uppercase text-text-sub tracking-wider mb-2">
                Quick Templates
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyTemplate("quick_update")}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50/50 hover:bg-emerald-50 transition cursor-pointer"
                >
                  <IconTemplate size={12} />
                  QUICK UPDATE
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate("delay")}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold rounded-lg border border-amber-200 text-amber-700 bg-amber-50/50 hover:bg-amber-50 transition cursor-pointer"
                >
                  <IconTemplate size={12} />
                  DELAY NOTE
                </button>
              </div>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              block
              loading={sending}
              icon={<IconSend size={15} />}
              className="h-10 font-bold rounded-[10px] bg-[#183d2b] hover:bg-[#112c1f] border-none text-white flex items-center justify-center gap-1.5 shadow-none"
            >
              Send {activeTab.toUpperCase()}
            </Button>
          </Form>
        </div>

        {/* Right Side: Threads & Logs History */}
        <div className="p-4 sm:p-6 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl shrink-0">
                <IconHistory size={20} />
              </div>
              <div className="min-w-0">
                <span className="block text-[9px] font-black uppercase tracking-wider text-text-sub font-mono">
                  Dispatch Feed
                </span>
                <h4 className="text-sm sm:text-base font-extrabold text-text-main dark:text-text-main-dark leading-tight m-0">
                  Notification History
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchLogs}
              disabled={loading}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-bold border border-card-border rounded-xl hover:bg-slate-50 text-text-sub cursor-pointer disabled:opacity-50 transition shrink-0 bg-transparent"
            >
              {loading ? (
                <IconLoader size={12} className="animate-spin" />
              ) : (
                <IconRefresh size={12} />
              )}
              REFRESH
            </button>
          </div>

          <div className="flex-1 max-h-[420px] overflow-y-auto pr-1 flex flex-col gap-3">
            {loading && logs.length === 0 ? (
              <div className="flex items-center justify-center py-16 flex-col gap-3">
                <Spin />
                <span className="text-xs font-bold text-text-sub">Loading history thread...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="py-12">
                <Empty description="No notifications dispatched for this order." />
              </div>
            ) : (
              logs.map((log) => {
                const isSms = log.type.includes("sms");
                return (
                  <div
                    key={log.id}
                    className="border border-card-border dark:border-card-border-dark rounded-xl p-3.5 bg-slate-50/40 dark:bg-slate-900/30 flex flex-col gap-2 min-w-0"
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`p-1.5 rounded-lg text-xs shrink-0 ${isSms ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>
                          {isSms ? <IconMessage2 size={13} /> : <IconMail size={13} />}
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-wider text-text-main dark:text-text-main-dark truncate">
                          {isSms ? "SMS Text" : "Email Dispatch"}
                        </span>
                      </div>

                      {log.status === "COMPLETED" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <IconCheck size={10} />
                          SENT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          <IconAlertCircle size={10} />
                          {log.status || "PENDING"}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-text-main dark:text-text-main-dark leading-relaxed font-medium bg-card dark:bg-card-dark p-2.5 rounded-lg border border-card-border dark:border-card-border-dark break-words whitespace-pre-wrap">
                      {log.content?.trim() ? (
                        log.content
                      ) : (
                        <span className="text-text-sub italic font-normal">
                          No dispatch content captured.
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-1 text-[10px] font-bold text-text-sub font-mono">
                      <span className="break-all">To: {log.to}</span>
                      <span className="shrink-0">{formatDate(log.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunicationHub;
