import React, { useState } from "react";
import PageContainer from "@/pages/components/container/PageContainer";
import StorefrontMedia from "@/pages/website/media/page";
import Header from "./components/Header";
import Navigation from "@/pages/website/navigation/page";
import Shipping from "@/pages/settings/shipping/page";

const Page = () => {
  const [formType, setFormType] = useState("media");

  return (
    <PageContainer title="Storefront CMS" description="CMS & Content Control">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-slate-900 dark:bg-slate-100 rounded-full shrink-0" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-text-sub dark:text-slate-500 leading-none mb-1 font-mono block">
                Front-End Controller
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-text-main dark:text-text-main-dark tracking-tight leading-none m-0">
                Storefront CMS
              </h2>
            </div>
          </div>
        </div>

        {/* Content Control Panel */}
        <div className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl shadow-xs overflow-hidden">
          {/* Tab Navigation Area */}
          <div className="p-3 sm:p-4 border-b border-card-border dark:border-card-border-dark bg-slate-50/60 dark:bg-slate-900/40">
            <Header formType={formType} setFormType={setFormType} />
          </div>

          {/* Dynamic Content Area */}
          <div className="p-4 sm:p-6 min-h-[420px]">
            {formType === "media" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <StorefrontMedia />
              </div>
            )}
            {formType === "navigation" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <Navigation />
              </div>
            )}
            {formType === "shipping" && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <Shipping />
              </div>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
