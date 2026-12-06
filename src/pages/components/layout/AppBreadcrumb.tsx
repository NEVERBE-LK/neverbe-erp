import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Typography } from "antd";
import MenuItems from "./header/MenuItems";
import { useAppSelector } from "@/lib/hooks";
import { RootState } from "@/lib/store";

const { Text } = Typography;

// Parent route prefixes that don't have an explicit page component
const UNLINKABLE_PARENTS = new Set(["/master", "/campaign", "/reports/sales"]);

export default function AppBreadcrumb() {
  const location = useLocation();
  const rawPathnames = location.pathname.split("/").filter((x) => x);
  const { currentUser } = useAppSelector((state: RootState) => state.authSlice);

  // Don't show breadcrumbs on the dashboard or root
  if (rawPathnames.length === 0 || rawPathnames[0] === "dashboard") {
    return null;
  }

  const hasPermission = (permission?: string) => {
    if (!permission) return true;
    if (!currentUser) return false;
    const role = String(currentUser.role || "").toUpperCase();
    if (
      role === "ADMIN" ||
      role === "SUPERADMIN" ||
      role === "SUPER_ADMIN" ||
      role === "MANAGER" ||
      role === "OWNER"
    ) {
      return true;
    }
    if (Array.isArray(currentUser.permissions) && currentUser.permissions.length > 0) {
      return (
        currentUser.permissions.includes(permission) ||
        currentUser.permissions.includes("all") ||
        currentUser.permissions.includes("*")
      );
    }
    return true;
  };

  const getPermissionForPath = (toPath: string): string | undefined => {
    let bestMatchPermission: string | undefined = undefined;
    let longestHrefLength = 0;

    for (const item of MenuItems) {
      const anyItem = item as any;
      if (anyItem.children) {
        for (const child of anyItem.children) {
          const anyChild = child as any;
          if (
            anyChild.href &&
            (toPath === anyChild.href || toPath.startsWith(anyChild.href + "/"))
          ) {
            if (anyChild.href.length > longestHrefLength) {
              longestHrefLength = anyChild.href.length;
              bestMatchPermission = anyChild.permission;
            }
          }
        }
      } else if (
        anyItem.href &&
        (toPath === anyItem.href || toPath.startsWith(anyItem.href + "/"))
      ) {
        if (anyItem.href.length > longestHrefLength) {
          longestHrefLength = anyItem.href.length;
          bestMatchPermission = anyItem.permission;
        }
      }
    }

    if (!bestMatchPermission) {
      const parentMap: Record<string, string> = {
        "/master": "view_master_data",
        "/inventory": "view_inventory",
        "/finance": "view_finance",
        "/campaign": "view_promotions",
        "/settings": "view_settings",
        "/reports": "view_reports",
        "/orders": "view_orders",
        "/users": "view_users",
        "/roles": "manage_roles",
        "/website": "view_website",
      };

      for (const [prefix, perm] of Object.entries(parentMap)) {
        if (toPath === prefix || toPath.startsWith(prefix + "/")) {
          bestMatchPermission = perm;
          break;
        }
      }
    }

    return bestMatchPermission;
  };

  const KNOWN_ROUTE_SEGMENTS = new Set([
    "order-list",
    "purchase-orders",
    "petty-cash",
    "expense-categories",
    "supplier-invoices",
    "bank-accounts",
    "payment-methods",
    "daily-summary",
    "item-movement",
    "inventory-valuation",
    "pnl",
    "reset-password",
  ]);

  const getLabelForPath = (toPath: string, segment: string) => {
    if (toPath === "/inventory") return "Inventory";

    const pathLabelMap: Record<string, string> = {
      "/inventory/purchase-orders": "Purchase Orders",
      "/inventory/purchase-orders/create": "Create Purchase Order",
      "/inventory/purchase-orders/approvals": "PO Approvals",
      "/inventory/grn": "Goods Received Notes",
      "/inventory/grn/create": "Create Goods Received Note",
      "/inventory/grn/approvals": "GRN Approvals",
      "/inventory/adjustments": "Stock Adjustments",
      "/inventory/adjustments/create": "Create Stock Adjustment",
      "/website/shipping": "Shipping & Delivery",
      "/reports/cashflow": "Cash Flow Statement",
      "/reports/item-movement": "Item Movement",
      "/reports/expenses": "Expense Breakdown",
      "/reports/inventory-valuation": "Inventory Valuation",
    };

    if (pathLabelMap[toPath]) return pathLabelMap[toPath];

    // 1. Search through MenuItems for exact matching href
    for (const item of MenuItems) {
      const anyItem = item as any;
      if (anyItem.children) {
        for (const child of anyItem.children) {
          const anyChild = child as any;
          if (anyChild.href === toPath) {
            return anyChild.title;
          }
        }
      } else if (anyItem.href === toPath) {
        return anyItem.title;
      }
    }

    // 2. Mapping for common/parent segments
    const segmentMap: Record<string, string> = {
      master: "Master Data",
      inventory: "Inventory",
      finance: "Finance",
      campaign: "Campaign",
      settings: "Settings",
      reports: "Reports",
      orders: "Orders",
      users: "Users",
      roles: "Roles",
      website: "Storefront CMS",
      shipping: "Shipping & Delivery",
      products: "Products",
      categories: "Categories",
      brands: "Brands",
      sizes: "Sizes",
      stocks: "Stock Locations",
      suppliers: "Suppliers",
      adjustments: "Stock Adjustments",
      grn: "Goods Received Notes",
      "purchase-orders": "Purchase Orders",
      approvals: "Approvals",
      create: "Create",
    };

    if (segmentMap[segment]) return segmentMap[segment];

    // Capitalize segment
    return segment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Build clean breadcrumb items
  interface Crumb {
    to: string;
    label: string;
    isLinkable: boolean;
  }

  const items: Crumb[] = [];
  let currentPath = "";

  for (let i = 0; i < rawPathnames.length; i++) {
    const segment = rawPathnames[i];
    if (segment === "dashboard") {
      continue;
    }
    const isKnownRoute = KNOWN_ROUTE_SEGMENTS.has(segment);
    const isId =
      !isKnownRoute &&
      (segment.length > 15 ||
        /^\d{8,}$/.test(segment) ||
        !!segment.match(/^[a-z0-9]+-[a-zA-Z0-9_-]{3,}$/i));
    const isView = segment === "view";

    if (isId || isView) {
      let detailLabel = "View Details";
      if (rawPathnames.includes("purchase-orders")) {
        detailLabel = "PO Details";
      } else if (rawPathnames.includes("adjustments")) {
        detailLabel = "Adjustment Details";
      } else if (rawPathnames.includes("grn")) {
        detailLabel = "GRN Details";
      } else if (rawPathnames.includes("orders")) {
        detailLabel = isId ? `#${segment}` : "Order Details";
      }

      const nextSegment = rawPathnames[i + 1];
      currentPath += `/${segment}`;
      if (nextSegment === "view") {
        i++;
        currentPath += "/view";
        items.push({
          to: currentPath,
          label: detailLabel,
          isLinkable: false,
        });
        break;
      }

      if (nextSegment === "invoice") {
        items.push({
          to: `${currentPath}/view`,
          label: detailLabel,
          isLinkable: true,
        });
        items.push({
          to: `${currentPath}/invoice`,
          label: "Invoice",
          isLinkable: false,
        });
        break;
      }

      items.push({
        to: currentPath,
        label: detailLabel,
        isLinkable: false,
      });
      break;
    } else {
      currentPath += `/${segment}`;
      if (currentPath === "/orders/order-list") {
        continue;
      }
      const resolvedPath = currentPath === "/orders" ? "/orders/order-list" : currentPath;
      const label = getLabelForPath(currentPath, segment);
      const isUnlinkable = UNLINKABLE_PARENTS.has(currentPath);
      items.push({
        to: resolvedPath,
        label,
        isLinkable: !isUnlinkable,
      });
    }
  }

  return (
    <div
      key={location.pathname}
      className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] sm:text-xs mb-3 sm:mb-5 px-3 sm:px-4 xl:px-8 pt-3 sm:pt-4 text-zinc-500 font-mono uppercase tracking-wider print:hidden"
    >
      {hasPermission("view_dashboard") ? (
        <Link
          to="/dashboard"
          className="whitespace-nowrap !text-zinc-900 dark:!text-zinc-100 hover:!text-zinc-600 dark:hover:!text-zinc-300 font-bold transition-colors"
        >
          Dashboard
        </Link>
      ) : (
        <span className="whitespace-nowrap text-zinc-400 font-medium cursor-not-allowed">
          Dashboard
        </span>
      )}
      <span className="text-zinc-300 dark:text-zinc-700">/</span>

      {items.map((item, index) => {
        const last = index === items.length - 1;
        const itemKey = `${index}-${item.to}-${item.label}`;

        if (last || !item.isLinkable) {
          if (last) {
            return (
              <Text key={itemKey} strong className="whitespace-nowrap !text-zinc-900 dark:!text-zinc-100 font-bold">
                {item.label}
              </Text>
            );
          }
          return (
            <React.Fragment key={itemKey}>
              <span className="whitespace-nowrap text-zinc-500 dark:text-zinc-400 font-medium">
                {item.label}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
            </React.Fragment>
          );
        }

        const permission = getPermissionForPath(item.to);
        const permitted = hasPermission(permission);

        if (!permitted) {
          return (
            <React.Fragment key={itemKey}>
              <span
                className="whitespace-nowrap text-zinc-400 font-medium cursor-not-allowed"
                title="You do not have permission to access this page"
              >
                {item.label}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
            </React.Fragment>
          );
        }

        return (
          <React.Fragment key={itemKey}>
            <Link
              to={item.to}
              className="whitespace-nowrap !text-zinc-900 dark:!text-zinc-100 hover:!text-zinc-600 dark:hover:!text-zinc-300 font-bold transition-colors"
            >
              {item.label}
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
          </React.Fragment>
        );
      })}
    </div>
  );
}
