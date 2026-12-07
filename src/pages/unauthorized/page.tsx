import React from "react";
import { Link } from "react-router-dom";
import { IconLock, IconShieldLock } from "@tabler/icons-react";

const RestrictedPage = () => {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-canvas text-text-main relative overflow-hidden">
      {/* Background Hazard Pattern (Subtle) */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #183d2b 0, #183d2b 1px, transparent 0, transparent 50%)",
          backgroundSize: "20px 20px",
        }}
      />

      <div className="z-10 flex flex-col items-center text-center max-w-lg px-6">
        {/* Icon */}
        <div className="mb-6 p-4 border-4 border-brand rounded-full bg-card">
          <IconLock size={48} stroke={2} className="text-brand" />
        </div>

        {/* Main Heading */}
        <h1 className="text-5xl md:text-7xl font-black font-display italic uppercase tracking-tighter leading-[0.9] mb-6 text-text-main">
          Restricted
          <br />
          Access
        </h1>

        {/* Technical Subtext */}
        <div className="space-y-1 mb-10 border-l-2 border-brand pl-4 text-left">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-text-main">
            Authorization Failed
          </p>
          <p className="text-[10px] font-mono text-text-muted uppercase tracking-wide">
            Error Code: 403_FORBIDDEN // Insufficient permissions detected.
          </p>
        </div>

        {/* Studio Action Button */}
        <Link
          to="/"
          className="group relative inline-flex items-center justify-center px-10 py-4 bg-brand text-white text-xs font-black uppercase tracking-[0.2em] hover:bg-brand-hover transition-all duration-300 shadow-sm rounded-lg hover:shadow-md hover:-translate-y-0.5"
        >
          <IconShieldLock
            size={16}
            className="mr-2 text-white/80 group-hover:text-white transition-colors"
          />
          Authenticate
        </Link>
      </div>

      {/* Footer Brand Element */}
      <div className="absolute bottom-8 text-center opacity-60">
        <span className="text-[10px] font-black font-display italic tracking-tighter block text-text-main">
          neverbe.
        </span>
        <span className="text-[8px] font-mono text-text-muted uppercase tracking-widest">
          Security Protocols Active
        </span>
      </div>
    </main>
  );
};

export default RestrictedPage;
