import React from "react";

const Header = ({
  formType,
  setFormType,
}: {
  formType: string;
  setFormType: (tab: string) => void;
}) => {
  const tabs = [
    { id: "media", label: "Media Management" },
    { id: "navigation", label: "Navigation" },
    { id: "shipping", label: "Shipping & Delivery" },
  ];

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar w-full">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => setFormType(tab.id)}
          className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border-none ${
            formType === tab.id
              ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs"
              : "bg-transparent text-text-sub hover:text-text-main hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default Header;
