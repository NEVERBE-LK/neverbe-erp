import React from "react";
import { Link } from "react-router-dom";
import { IconLock, IconShieldLock } from "@tabler/icons-react";

const RestrictedPage = () => {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-[#f4f3ef] text-[#111210] relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #183d2b 0, #183d2b 1px, transparent 0, transparent 50%)",
          backgroundSize: "20px 20px",
        }}
      />

      <div className="z-10 flex flex-col items-center text-center max-w-lg px-6">
        <div className="mb-6 p-4 border-2 border-[#183d2b] rounded-2xl bg-white">
          <IconLock size={44} stroke={1.8} className="text-[#183d2b]" />
        </div>

        <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tight leading-[0.95] mb-6 text-[#111210]">
          Restricted
          <br />
          Access
        </h1>

        <div className="space-y-1 mb-10 border-l-2 border-[#183d2b] pl-4 text-left">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#111210]">
            Authorization Failed
          </p>
          <p className="text-[10px] font-mono text-[#525049] uppercase tracking-wide">
            Error Code: 403_FORBIDDEN // Insufficient permissions detected.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center px-8 py-3.5 bg-[#183d2b] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#112c1f] transition-colors rounded-[10px]"
        >
          <IconShieldLock size={16} className="mr-2" />
          Authenticate
        </Link>
      </div>

      <div className="absolute bottom-8 text-center opacity-50">
        <span className="text-xs font-bold tracking-tight block">
          neverbe.
        </span>
        <span className="text-[9px] font-mono text-[#525049] uppercase tracking-widest">
          Security Protocols Active
        </span>
      </div>
    </main>
  );
};

export default RestrictedPage;
