import React from "react";
import { Link } from "react-router-dom";
import PageContainer from "../components/container/PageContainer";
import {
  IconChartBar,
  IconArrowRight,
  IconFileText,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconPrinter,
} from "@tabler/icons-react";

interface EssentialReport {
  title: string;
  link: string;
  category: string;
  description: string;
  highlights: string[];
  icon: React.ReactNode;
}

const essentialReports: EssentialReport[] = [
  {
    title: "Daily Sales Summary",
    link: "/reports/sales/daily-summary",
    category: "Sales Intelligence",
    description:
      "Day-by-day orders, gross revenue, net sales, COGS, gross profit, shipping, discounts, and units sold with revenue and volume charts.",
    highlights: ["Custom Date Range", "Status Filter", "Daily Breakdown Table"],
    icon: <IconChartBar size={20} />,
  },
  {
    title: "Profit & Loss Statement",
    link: "/reports/pnl",
    category: "Financial Statement",
    description:
      "Formal income statement consolidating sales revenue, COGS, gross profit margins, operating expenses by category, gateway fees, and net profit.",
    highlights: ["Monthly Range", "Expense Breakdown", "Net & Gross Margins"],
    icon: <IconFileText size={20} />,
  },
];

const Reports = () => {
  return (
    <PageContainer title="Reports">
      <div className="w-full space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-card-border">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-slate-900 rounded-full" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-text-sub leading-none mb-1 font-mono block">
                Financial & Sales Intelligence
              </span>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-text-main tracking-tight leading-none font-mono">
                  Reports
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-card-border font-mono">
                  {essentialReports.length} Essential Reports
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-text-sub">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
              <IconFileSpreadsheet size={13} /> Custom Excel
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold">
              <IconFileTypePdf size={13} /> PDF Preview & Export
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-card-border font-bold">
              <IconPrinter size={13} /> Native Print
            </span>
          </div>
        </div>

        {/* Essential Reports Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {essentialReports.map((report) => (
            <Link key={report.link} to={report.link} className="group block">
              <div className="bg-card border border-card-border p-5 rounded-2xl hover:border-slate-400 hover:shadow-xs transition-all duration-200 flex flex-col justify-between min-h-[210px]">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="p-2.5 rounded-xl bg-slate-100 text-slate-800">
                      {report.icon}
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-card-border">
                      {report.category}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-text-main group-hover:text-slate-900 transition-colors m-0">
                      {report.title}
                    </h3>
                    <p className="text-xs text-text-sub leading-relaxed mt-1.5 mb-0">
                      {report.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {report.highlights.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 font-mono">
                  <span className="text-xs font-bold text-slate-700 group-hover:text-slate-900 transition-colors">
                    Open Report
                  </span>
                  <IconArrowRight
                    size={15}
                    className="text-slate-500 group-hover:text-slate-900 group-hover:translate-x-1 transition-all"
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
