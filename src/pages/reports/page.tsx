import React from "react";
import { Link } from "react-router-dom";
import PageContainer from "../components/container/PageContainer";
import {
  IconChartBar,
  IconArrowRight,
  IconFileText,
  IconCash,
  IconArrowsSort,
  IconReceipt,
  IconPackages,
} from "@tabler/icons-react";

interface ReportItem {
  title: string;
  link: string;
  description: string;
  icon: React.ReactNode;
}

const reportList: ReportItem[] = [
  {
    title: "Daily Sales Summary",
    link: "/reports/sales/daily-summary",
    description:
      "Day-by-day orders, gross revenue, net sales, COGS, gross profit, and units sold.",
    icon: <IconChartBar size={18} />,
  },
  {
    title: "Profit & Loss Statement",
    link: "/reports/pnl",
    description:
      "Sales revenue, COGS, gross profit margins, operating expenses, and net profit.",
    icon: <IconFileText size={18} />,
  },
  {
    title: "Cash Flow Statement",
    link: "/reports/cashflow",
    description:
      "Cash inflows from sales & income vs outflows for expenses, suppliers, and refunds.",
    icon: <IconCash size={18} />,
  },
  {
    title: "Item Movement",
    link: "/reports/item-movement",
    description:
      "Units sold, received via GRN, returned, adjusted, and current stock on hand.",
    icon: <IconArrowsSort size={18} />,
  },
  {
    title: "Expense Breakdown",
    link: "/reports/expenses",
    description:
      "Approved operating expenses grouped by category with itemized ledger entries.",
    icon: <IconReceipt size={18} />,
  },
  {
    title: "Inventory Valuation",
    link: "/reports/inventory-valuation",
    description:
      "Current stock on hand valued at cost and retail across warehouse locations.",
    icon: <IconPackages size={18} />,
  },
];

const Reports = () => {
  return (
    <PageContainer title="Reports">
      <div className="w-full space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3 pb-3 border-b border-card-border">
          <div className="w-1 h-7 bg-brand rounded-full shrink-0" />
          <h2 className="text-xl sm:text-2xl font-bold text-text-main tracking-tight leading-none font-mono m-0">
            Reports
          </h2>
        </div>

        {/* Compact Report Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {reportList.map((report) => (
            <Link key={report.link} to={report.link} className="group block">
              <div className="bg-card border border-card-border p-4 rounded-2xl hover:border-border-strong hover:shadow-xs transition-all duration-200 flex flex-col justify-between gap-3 h-full">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-panel text-text-main shrink-0">
                      {report.icon}
                    </span>
                    <h3 className="font-bold text-sm text-text-main group-hover:text-text-main transition-colors m-0">
                      {report.title}
                    </h3>
                  </div>

                  <p className="text-xs text-text-sub leading-relaxed m-0">
                    {report.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-card-border font-mono">
                  <span className="text-[11px] font-bold text-text-sub group-hover:text-text-main transition-colors">
                    Open Report
                  </span>
                  <IconArrowRight
                    size={14}
                    className="text-text-muted group-hover:text-text-main group-hover:translate-x-1 transition-all"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PageContainer>
  );
};

export default Reports;
