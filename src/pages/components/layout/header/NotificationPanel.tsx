import { useState } from "react";
import { Drawer, List, Badge, Button, Space, Typography, Tag, Empty, Tooltip, Popconfirm } from "antd";
import { IconBell, IconCheck, IconExternalLink, IconTrash, IconX } from "@tabler/icons-react";
import { Notification } from "@/hooks/useNotifications";
import { parseToDayjs } from "@/utils/dateUtils";
import { useNavigate } from "react-router-dom";

const { Text, Title } = Typography;

interface Props {
  open: boolean;
  onClose: () => void;
  notifications: Notification[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export default function NotificationPanel({
  open,
  onClose,
  notifications,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onClearAll,
}: Props) {
  const navigate = useNavigate();

  const handleNotificationClick = (n: Notification) => {
    if (!n.read) {
      onMarkAsRead(n.id);
    }
    onClose();
    
    if (n.metadata?.orderId) {
      navigate(`/orders/${n.metadata.orderId}`);
    } else if (n.type === "STOCK") {
      navigate("/inventory");
    }
  };

  const getTypeTag = (type: string, meta?: any) => {
    switch (type) {
      case "ORDER": {
        const isCod =
          (meta?.paymentMethod || "").toLowerCase().includes("cod") ||
          (meta?.paymentMethodId || "") === "PM-001" ||
          (meta?.paymentMethod || "").toLowerCase().includes("cash on delivery");
        return (
          <Space size={4}>
            <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-2 py-0.5 rounded-md bg-brand/10 text-brand font-mono">Order</Tag>
            {isCod ? (
              <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-amber-500/12 text-amber-700 font-mono">COD</Tag>
            ) : (
              <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 font-mono">Paid</Tag>
            )}
          </Space>
        );
      }
      case "STOCK": return <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-2 py-0.5 rounded-md bg-amber-500/12 text-amber-700 font-mono">Inventory</Tag>;
      case "SYSTEM": return <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-2 py-0.5 rounded-md bg-panel text-text-sub font-mono">System</Tag>;
      default: return <Tag bordered={false} className="m-0 text-[8px] font-bold uppercase px-2 py-0.5 rounded-md bg-panel text-text-sub font-mono">System</Tag>;
    }
  };

    const [expandedIds, setExpandedIds] = useState<string[]>([]);
    const [filter, setFilter] = useState<string>("ALL");
  
    const toggleExpand = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setExpandedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    };

    const filteredNotifications = notifications.filter((n) => {
      if (filter === "ALL") return true;
      return n.type === filter;
    });

    return (
      <Drawer
        className="erp-drawer"
        closable={false}
        title={
          <div className="flex flex-col gap-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center font-bold shrink-0">
                  <IconBell size={17} />
                </div>
                <div className="flex flex-col min-w-0">
                  <Title level={5} style={{ margin: 0 }} className="font-extrabold font-display tracking-tight uppercase text-xs text-text-main truncate">
                    Notifications
                  </Title>
                  <Text className="text-[9px] font-bold text-text-muted uppercase tracking-widest font-mono truncate">
                    {unreadCount} UNREAD UPDATES
                  </Text>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-text-sub hover:text-text-main hover:bg-panel transition-colors border-none bg-transparent cursor-pointer shrink-0"
              >
                <IconX size={18} />
              </button>
            </div>

            {(unreadCount > 0 || notifications.length > 0) && (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {unreadCount > 0 && (
                  <Button
                    type="text"
                    size="small"
                    icon={<IconCheck size={14} />}
                    onClick={onMarkAllAsRead}
                    className="text-text-main font-bold text-[9px] uppercase tracking-widest hover:bg-panel rounded-lg px-2.5 font-mono"
                  >
                    Mark all read
                  </Button>
                )}
                {notifications.length > 0 && (
                  <Popconfirm
                    title="Clear all notifications?"
                    description="This will permanently remove all notifications."
                    onConfirm={onClearAll}
                    okText="Clear"
                    okButtonProps={{ danger: true }}
                    placement="bottomRight"
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<IconTrash size={14} />}
                      className="text-red-600 hover:text-red-700 font-bold text-[9px] uppercase tracking-widest hover:bg-red-50 rounded-lg px-2.5 font-mono"
                    >
                      Clear all
                    </Button>
                  </Popconfirm>
                )}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1 bg-panel p-1 rounded-xl">
              {["ALL", "ORDER", "STOCK", "SYSTEM"].map((t) => (
                <Button
                  key={t}
                  type="text"
                  size="small"
                  onClick={() => setFilter(t)}
                  className={`w-full text-[9px] font-bold uppercase tracking-wider h-8 rounded-lg border-none transition-all font-mono px-1 ${filter === t ? "bg-brand text-white shadow-xs" : "text-text-sub hover:text-text-main"}`}
                >
                  {t}
                </Button>
              ))}
            </div>
          </div>
        }
        placement="right"
        onClose={onClose}
        open={open}
        width={460}
        styles={{ body: { padding: 0 } }}
      >
        {filteredNotifications.length === 0 ? (
          <Empty 
            description={<span className="text-[10px] font-black uppercase text-text-muted tracking-[0.2em]">No Notifications</span>} 
            className="mt-32 opacity-70"          />
        ) : (
          <List
            dataSource={filteredNotifications}
            className="p-4 space-y-4"
            renderItem={(item) => {
              const isExpanded = expandedIds.includes(item.id);
              const isLong = item.message.length > 90;

              return (
                <div 
                  key={item.id}
                  className={`p-4 sm:p-5 cursor-pointer transition-all hover:border-border-strong border border-card-border rounded-2xl relative overflow-hidden group mb-3 ${item.read ? 'bg-surface/80 opacity-75' : 'bg-card shadow-xs'}`}
                  onClick={() => handleNotificationClick(item)}
                >
                  {!item.read && <div className="absolute top-0 left-0 w-1 h-full bg-brand" />}
                  
                  <div className="flex flex-col gap-2.5 w-full">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        {getTypeTag(item.type, item.metadata)}
                        {!item.read && <Badge status="processing" color="#183d2b" />}
                      </div>
                      <Text type="secondary" className="text-[9px] font-bold uppercase tracking-widest text-text-muted font-mono">
                        {parseToDayjs(item.createdAt)?.fromNow() || "recently"}
                      </Text>
                    </div>
                    
                    <Title level={5} className="m-0 font-extrabold tracking-tight leading-tight text-text-main transition-colors">
                      {item.title}
                    </Title>
                    
                    <div className="relative">
                      <Text 
                        className={`text-xs text-text-sub block leading-relaxed transition-all duration-300 ${!isExpanded && isLong ? 'line-clamp-2 max-h-12' : 'max-h-none'}`}
                        style={{ wordBreak: 'break-word' }}
                      >
                        {item.message}
                      </Text>
                      
                      {isExpanded && item.metadata && (
                         <div className="mt-3 p-3.5 bg-surface rounded-xl border border-card-border">
                            <span className="text-[9px] font-bold text-text-muted uppercase tracking-widest mb-2.5 block font-mono">Technical Details</span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                               {item.metadata.orderId && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Order ID</span>
                                     <span className="text-[11px] font-bold text-text-main font-mono">#{item.metadata.orderId}</span>
                                  </div>
                               )}
                               {item.metadata.customerName && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Customer</span>
                                     <span className="text-[11px] font-bold text-text-main">{item.metadata.customerName}</span>
                                  </div>
                               )}
                               {item.metadata.paymentMethod && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Payment</span>
                                     <span className="text-[11px] font-bold text-text-main">{item.metadata.paymentMethod} {item.metadata.paymentStatus ? `(${item.metadata.paymentStatus})` : ""}</span>
                                  </div>
                               )}
                               {item.metadata.total !== undefined && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Total</span>
                                     <span className="text-[11px] font-bold text-text-main font-mono">Rs. {Number(item.metadata.total).toLocaleString()}</span>
                                  </div>
                               )}
                               {item.metadata.sku && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">SKU Trace</span>
                                     <span className="text-[11px] font-bold text-text-main font-mono">{item.metadata.sku}</span>
                                  </div>
                               )}
                               {item.metadata.daysRemaining !== undefined && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Est. Depletion</span>
                                     <span className="text-[11px] font-bold text-red-600 font-mono">{item.metadata.daysRemaining} Days</span>
                                  </div>
                               )}
                               {item.metadata.revenueRisk && (
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-bold text-text-muted uppercase tracking-widest font-mono">Value at Risk</span>
                                     <span className="text-[11px] font-bold text-text-main font-mono">Rs. {Number(item.metadata.revenueRisk).toLocaleString()}</span>
                                  </div>
                                )}
                            </div>
                         </div>
                      )}

                      {isLong && !isExpanded && (
                        <Button 
                          type="link"                          size="small"                          className="p-0 h-auto text-[10px] font-bold uppercase mt-2.5 text-brand hover:text-brand-hover tracking-widest flex items-center gap-1 font-mono"
                          onClick={(e) => toggleExpand(e, item.id)}
                        >
                          View Details
                        </Button>
                      )}

                      {isExpanded && (
                         <Button 
                           type="link"                           size="small"                           className="p-0 h-auto text-[10px] font-bold uppercase mt-2.5 text-text-muted hover:text-text-main tracking-widest flex items-center gap-1 font-mono"
                           onClick={(e) => toggleExpand(e, item.id)}
                         >
                           Show Less
                         </Button>
                      )}
                    </div>
                    
                    <div className="mt-1 pt-3 border-t border-card-border flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Button 
                            type="primary"                            size="small"                            icon={<IconExternalLink size={14} />}
                            onClick={(e) => { e.stopPropagation(); handleNotificationClick(item); }}
                            className="bg-brand hover:bg-brand-hover text-white border-none rounded-xl text-[9px] font-bold uppercase tracking-wider h-8 px-3.5"
                          >
                            View Details
                          </Button>
                          {item.type === 'STOCK' && (
                            <Button 
                              type="text"                              size="small"                              onClick={(e) => { e.stopPropagation(); navigate("/inventory/purchase-orders"); onClose(); }}
                              className="text-amber-700 font-bold text-[9px] uppercase tracking-wider font-mono"
                            >
                              New Reorder
                            </Button>
                          )}
                        </div>
                        <Tooltip title="Delete notification">
                          <Button
                            type="text"
                            size="small"
                            aria-label="Delete notification"
                            icon={<IconTrash size={14} />}
                            onClick={(e) => {
                              e.stopPropagation();
                              onDelete(item.id);
                            }}
                            className="text-text-muted hover:text-red-600 hover:bg-red-50 rounded-lg"
                          />
                        </Tooltip>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        )}
      </Drawer>
    );
}
