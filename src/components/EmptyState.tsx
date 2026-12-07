import React from "react";
import { Empty } from "antd";

const EmptyState = ({
  title = "No Data Found",
  subtitle = "The requested information is unavailable.",
}: {
  title?: string;
  subtitle?: string;
}) => {
  return (
    <div className="flex items-center justify-center py-12 w-full bg-surface rounded-xl border border-dashed border-border-strong">
      <Empty
        description={
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-text-main">{title}</span>
            <span className="text-xs text-text-muted">{subtitle}</span>
          </div>
        }
      />
    </div>
  );
};

export default EmptyState;
