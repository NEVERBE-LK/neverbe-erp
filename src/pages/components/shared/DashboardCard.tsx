import React from "react";
import { Card } from "antd";

type Props = {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  headtitle?: React.ReactNode;
  headsubtitle?: React.ReactNode;
  children?: React.ReactNode;
  middlecontent?: React.ReactNode;
  className?: string;
};

const DashboardCard = ({
  title,
  subtitle,
  children,
  action,
  footer,
  headtitle,
  headsubtitle,
  middlecontent,
  className,
}: Props) => {
  const displayTitle = headtitle || title;
  const displaySubtitle = headsubtitle || subtitle;

  return (
    <Card
      variant="borderless"
      className={`h-full shadow-xs hover:shadow-sm rounded-2xl border border-card-border dark:border-card-border-dark transition-all duration-300 ${className?.includes('bg-') ? '' : 'bg-card dark:bg-card-dark'} ${className || ""}`}
      style={{ borderRadius: "16px" }}
      styles={{ body: { padding: 0, height: "100%" } }}
    >
      <div className="flex flex-col h-full p-4 sm:p-6 text-text-main dark:text-text-main-dark">
        {(displayTitle || action) && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 sm:mb-5">
            {displayTitle && (
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-text-main dark:text-text-main-dark tracking-tight leading-snug">
                  {displayTitle}
                </span>
                {displaySubtitle && (
                  <span className="text-xs text-text-sub dark:text-text-sub-dark font-normal mt-0.5 tracking-normal leading-normal">
                    {displaySubtitle}
                  </span>
                )}
              </div>
            )}
            {action && <div className="shrink-0">{action}</div>}
          </div>
        )}
        {middlecontent && <div className="mb-4">{middlecontent}</div>}
        <div className="flex-1 min-w-0">{children}</div>
        {footer && (
          <div className="mt-5 sm:mt-6 pt-4 border-t border-card-border dark:border-card-border-dark">{footer}</div>
        )}
      </div>
    </Card>
  );
};

export default DashboardCard;
