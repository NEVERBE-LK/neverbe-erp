import { useState, useEffect, Suspense } from "react";
import { Link, Outlet } from "react-router-dom";
import Sidebar from "./header/Sidebar";
import { Layout, Button, Drawer, Badge, Tooltip } from "antd";
import Spinner from "../shared/Spinner";
import ErrorBoundary from "@/components/ErrorBoundary";
import { IconMenu2, IconBell } from "@tabler/icons-react";
import AppBreadcrumb from "./AppBreadcrumb";
import NotificationPanel from "./header/NotificationPanel";
import { useNotifications } from "@/hooks/useNotifications";
import { useSettings } from "@/contexts/SettingsContext";
import { IconAlertTriangle } from "@tabler/icons-react";
import BrandLogo from "@/components/BrandLogo";

const { Content } = Layout;

export default function AppLayout() {
  const { settings } = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const {
    notifications,
    unreadCount,
    requestPermission,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useNotifications();

  // Browser Notification Permission Request
  useEffect(() => {
    const enrollNotifications = async () => {
      await requestPermission();
    };
    enrollNotifications();
  }, [requestPermission]);

  return (
    <Layout
      className="bg-[#f5f5f5] text-zinc-900 font-sans selection:bg-black selection:text-white flex flex-row overflow-x-hidden"
      style={{ minHeight: "100vh" }}
    >
      {/* Main Content Area */}
      <Layout
        hasSider={false}
        className="bg-[#f5f5f5] print:bg-white flex flex-col flex-1 w-full"
        style={{ minHeight: "100vh" }}
      >
        {/* Global Brand Accent */}
        <div className="w-full h-[2px] bg-black fixed top-0 z-[100] left-0 print:hidden"></div>

        {/* System Maintenance Alert Banner */}
        {settings?.maintenanceMode && (
          <div className="bg-amber-500 text-slate-950 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-bold font-mono flex flex-wrap items-center justify-center text-center gap-1.5 sm:gap-2 z-50 shadow-xs print:hidden">
            <IconAlertTriangle size={15} className="shrink-0" />
            <span>SYSTEM MAINTENANCE MODE IS ACTIVE — Storefront checkout is locked.</span>
          </div>
        )}

        <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-zinc-200/80 h-14 sm:h-16 flex items-center justify-between px-3 sm:px-6 z-40 print:hidden">
          <div className="flex items-center gap-3">
            <Button
              type="text"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              icon={<IconMenu2 size={22} className="text-zinc-700" />}
              onClick={() => setMenuOpen(true)}
            />
            <Link
              to="/dashboard"
              className="flex items-center text-black hover:opacity-80 transition-opacity"
              aria-label="NEVERBE ERP Dashboard"
            >
              <BrandLogo variant="short" className="h-5 w-auto text-black" />
            </Link>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {/* Notifications Button */}
            <Tooltip title="Notifications">
              <button 
                type="button"
                className="w-10 h-10 flex items-center justify-center hover:bg-zinc-100 rounded-full cursor-pointer transition-colors border-none bg-transparent p-0"
                onClick={() => setNotificationOpen(true)}
              >
                <Badge count={unreadCount} size="small" offset={[2, 0]} className="flex items-center justify-center">
                  <IconBell size={19} className="text-zinc-600" />
                </Badge>
              </button>
            </Tooltip>
          </div>
        </header>

        {/* Navigation Drawer Sidebar (Desktop & Mobile) */}
        <Drawer
          placement="left"
          onClose={() => setMenuOpen(false)}
          open={menuOpen}
          styles={{ body: { padding: 0 }, wrapper: { maxWidth: "85vw" } }}
          width={264}
          closable={false}
        >
          <div className="h-full">
            <Sidebar isMobile onClose={() => setMenuOpen(false)} />
          </div>
        </Drawer>

        <Content className="grow flex flex-col pt-2 sm:pt-6 lg:pt-8 print:pt-0">
          {/* Global Padding Container matched to old ERP */}
          <div className="w-full mx-auto pb-12 print:pb-0 flex-1 flex flex-col">
            <AppBreadcrumb />
            <div className="px-3 sm:px-4 xl:px-8 print:px-0 flex-1 flex flex-col">
              <ErrorBoundary>
                <Suspense 
                  fallback={
                    <div className="flex items-center justify-center min-h-[400px]">
                      <Spinner size="large" tip="Loading page..." />
                    </div>
                  }
                >
                  <Outlet />
                </Suspense>
              </ErrorBoundary>
            </div>
          </div>
        </Content>

        {/* Footer */}
        <footer className="w-full py-4 text-center border-t border-zinc-200/80 mt-auto bg-[#f5f5f5] print:hidden">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest m-0 font-mono">
            &copy; {new Date().getFullYear()} NEVERBE &middot; Enterprise Platform &middot; v{__APP_VERSION__}
          </p>
        </footer>
      </Layout>

      {/* Global Notification Panel */}
      <NotificationPanel
        open={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkAsRead={markAsRead}
        onMarkAllAsRead={markAllAsRead}
        onDelete={deleteNotification}
        onClearAll={clearAllNotifications}
      />
    </Layout>
  );
}
