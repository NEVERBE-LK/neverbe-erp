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
              ? "bg-[#183d2b] text-white shadow-xs"
              : "bg-transparent text-text-sub hover:text-text-main hover:bg-[#eae7df]"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default Header;
