import { Spin, Row, Col, Divider, Tag, Typography } from "antd";
import api from "@/lib/api";
import React, { useEffect, useState } from "react";
import { ExchangeRecord } from "@/model/ExchangeRecord";
import { IconRefresh, IconNotes } from "@tabler/icons-react";
import { formatSLDateTime } from "@/utils/dateUtils";

const { Text } = Typography;

interface OrderExchangeHistoryProps {
  orderId: string;
}

export const OrderExchangeHistory: React.FC<OrderExchangeHistoryProps> = ({
  orderId,
}) => {
  const [exchanges, setExchanges] = useState<ExchangeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExchanges = React.useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/v1/erp/orders/${orderId}/exchanges`);
      setExchanges(Array.isArray(response.data) ? response.data : []);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchExchanges();
  }, [fetchExchanges]);

  if (loading) {
    return (
      <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl p-6 flex justify-center">
        <Spin />
      </div>
    );
  }

  if (exchanges.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        <IconRefresh size={18} className="text-brand shrink-0" />
        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono m-0">
          Exchange History ({exchanges.length})
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {exchanges.map((exchange) => (
          <div
            key={exchange.id}
            className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl shadow-xs overflow-hidden"
          >
            {/* Header */}
            <div className="bg-slate-50/80 dark:bg-slate-900/40 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-card-border dark:border-card-border-dark">
              <div className="flex flex-wrap gap-4 sm:gap-6">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-sub block font-mono">
                    Exchange ID
                  </span>
                  <span className="font-mono font-bold text-xs sm:text-sm break-all">
                    {exchange.id}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-sub block font-mono">
                    Date
                  </span>
                  <span className="font-bold text-xs sm:text-sm font-mono">
                    {formatSLDateTime(exchange.createdAt)}
                  </span>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[10px] uppercase font-bold tracking-widest text-text-sub block font-mono">
                  Net Adjustment
                </span>
                <div
                  className={`text-base sm:text-lg font-extrabold font-mono ${
                    exchange.priceDifference > 0 ? "text-rose-600" : "text-text-main dark:text-text-main-dark"
                  }`}
                >
                  {exchange.priceDifference > 0
                    ? `+ Rs. ${exchange.priceDifference.toLocaleString()}`
                    : exchange.priceDifference < 0
                      ? `- Rs. ${Math.abs(exchange.priceDifference).toLocaleString()}`
                      : "Rs. 0.00"}
                </div>
                {exchange.paymentMethod && (
                  <Tag
                    color="green"
                    className="mt-1 mr-0 font-bold border-none uppercase text-[10px]"
                  >
                    Paid via {exchange.paymentMethod}
                  </Tag>
                )}
              </div>
            </div>

            {/* Content */}
            <Row>
              <Col
                xs={24}
                md={12}
                className="p-4 sm:p-6 border-b md:border-b-0 md:border-r border-card-border dark:border-card-border-dark"
              >
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-rose-500" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-sub font-mono">
                    Returned Items
                  </span>
                </div>

                <div className="space-y-3">
                  {exchange.returnedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-start gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <Text className="font-bold text-xs sm:text-sm block leading-tight break-words">
                          {item.name}
                        </Text>
                        <Text
                          type="secondary"
                          className="text-[11px] font-medium italic block"
                        >
                          {item.size} {item.variantName ? `• ${item.variantName}` : ""}
                        </Text>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <Text className="font-bold text-xs sm:text-sm block">
                          x{item.quantity}
                        </Text>
                        <Text type="secondary" className="text-[11px] block">
                          Rs. {item.price.toLocaleString()}
                        </Text>
                        {item.discount > 0 && (
                          <Text className="text-[10px] text-rose-500 font-bold block">
                            - Rs. {item.discount.toLocaleString()}
                          </Text>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <Divider className="my-3" />
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="uppercase tracking-widest text-text-sub">Total Credit</span>
                  <span className="text-sm text-rose-600">
                    Rs. {exchange.returnTotal.toLocaleString()}
                  </span>
                </div>
              </Col>

              <Col xs={24} md={12} className="p-4 sm:p-6 bg-emerald-50/10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-sub font-mono">
                    Replacements
                  </span>
                </div>

                <div className="space-y-3">
                  {exchange.replacementItems && exchange.replacementItems.length > 0 ? (
                    exchange.replacementItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-start gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <Text className="font-bold text-xs sm:text-sm block leading-tight break-words">
                            {item.name}
                          </Text>
                          <Text
                            type="secondary"
                            className="text-[11px] font-medium italic block"
                          >
                            {item.size} {item.variantName ? `• ${item.variantName}` : ""}
                          </Text>
                        </div>
                        <div className="text-right shrink-0 font-mono">
                          <Text className="font-bold text-xs sm:text-sm block">
                            x{item.quantity}
                          </Text>
                          <Text type="secondary" className="text-[11px] block">
                            Rs. {item.price.toLocaleString()}
                          </Text>
                          {item.discount > 0 && (
                            <Text className="text-[10px] text-emerald-600 font-bold block">
                              - Rs. {item.discount.toLocaleString()}
                            </Text>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-4 text-center border border-dashed border-card-border rounded-xl">
                      <Text type="secondary" className="text-xs font-medium italic">
                        No replacement items (Store Credit issued for balance)
                      </Text>
                    </div>
                  )}
                </div>

                <Divider className="my-3" />
                <div className="flex justify-between text-xs font-bold font-mono">
                  <span className="uppercase tracking-widest text-text-sub">Total Debit</span>
                  <span className="text-sm text-emerald-600">
                    Rs. {exchange.replacementTotal.toLocaleString()}
                  </span>
                </div>
              </Col>
            </Row>

            {exchange.notes && (
              <div className="px-4 sm:px-6 py-3 bg-amber-50/40 border-t border-card-border flex items-start gap-2">
                <IconNotes size={14} className="text-amber-600 mt-0.5 shrink-0" />
                <Text className="text-xs text-text-sub italic break-words">
                  <span className="font-bold not-italic uppercase tracking-widest mr-2">
                    Notes:
                  </span>
                  {exchange.notes}
                </Text>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
