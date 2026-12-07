import { Suspense, type ReactNode } from "react";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import ErrorBoundary from "@/components/ErrorBoundary";
import { PageLoader } from "@/pages/components/shared/Spinner";
import AppLayout from "@/pages/components/layout/AppLayout";
import { lazyWithRetry as lazy } from "@/utils/chunkRetry";

// Auth & Public
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const ResetPassword = lazy(() => import("@/pages/auth/reset-password/page"));
const Unauthorized = lazy(() => import("@/pages/unauthorized/page"));

// Dashboard & Orders
const Dashboard = lazy(() => import("@/pages/dashboard/page"));
const Orders = lazy(() => import("@/pages/orders/page"));
const OrderView = lazy(() => import("@/pages/orders/[orderId]/view/page"));
const OrderInvoice = lazy(() => import("@/pages/orders/[orderId]/invoice/page"));

// Master Data
const Products = lazy(() => import("@/pages/master/products/page"));
const ProductView = lazy(() => import("@/pages/master/products/[productId]/view/page"));
const Categories = lazy(() => import("@/pages/master/categories/page"));
const Brands = lazy(() => import("@/pages/master/brands/page"));
const Sizes = lazy(() => import("@/pages/master/sizes/page"));
const Stocks = lazy(() => import("@/pages/master/stocks/page"));
const Spammers = lazy(() => import("@/pages/master/spammers/page"));

// Inventory
const Inventory = lazy(() => import("@/pages/inventory/page"));
const Suppliers = lazy(() => import("@/pages/inventory/suppliers/page"));
const PurchaseOrders = lazy(() => import("@/pages/inventory/purchase-orders/page"));
const PurchaseOrderDetail = lazy(() => import("@/pages/inventory/purchase-orders/[id]/page"));
const POCreate = lazy(() => import("@/pages/inventory/purchase-orders/create/page"));
const POApprovals = lazy(() => import("@/pages/inventory/purchase-orders/approvals/page"));
const GRNList = lazy(() => import("@/pages/inventory/grn/page"));
const GRNDetail = lazy(() => import("@/pages/inventory/grn/[id]/page"));
const GRNCreate = lazy(() => import("@/pages/inventory/grn/create/page"));
const GRNApprovals = lazy(() => import("@/pages/inventory/grn/approvals/page"));
const Adjustments = lazy(() => import("@/pages/inventory/adjustments/page"));
const AdjustmentDetail = lazy(() => import("@/pages/inventory/adjustments/[id]/page"));

// Finance
const Finance = lazy(() => import("@/pages/finance/page"));
const BankAccounts = lazy(() => import("@/pages/finance/bank-accounts/page"));
const ExpenseCategories = lazy(() => import("@/pages/finance/expense-categories/page"));
const PettyCash = lazy(() => import("@/pages/finance/petty-cash/page"));
const SupplierInvoices = lazy(() => import("@/pages/finance/supplier-invoices/page"));

// Campaign
const Combos = lazy(() => import("@/pages/campaign/combos/page"));
const Coupons = lazy(() => import("@/pages/campaign/coupons/page"));
const Promotions = lazy(() => import("@/pages/campaign/promotions/page"));
const PromotionCreate = lazy(() => import("@/pages/campaign/promotions/create/page"));
const PromotionEdit = lazy(() => import("@/pages/campaign/promotions/[id]/page"));

// Reports
const Reports = lazy(() => import("@/pages/reports/page"));
const DailySummary = lazy(() => import("@/pages/reports/sales/daily-summary/page"));
const PnL = lazy(() => import("@/pages/reports/pnl/page"));
const CashFlowReport = lazy(() => import("@/pages/reports/cashflow/page"));
const ItemMovementReport = lazy(() => import("@/pages/reports/item-movement/page"));
const ExpenseReport = lazy(() => import("@/pages/reports/expenses/page"));
const InventoryValuationReport = lazy(() => import("@/pages/reports/inventory-valuation/page"));

// Settings
const Settings = lazy(() => import("@/pages/settings/page"));
const PaymentMethods = lazy(() => import("@/pages/settings/payment-methods/page"));
const Shipping = lazy(() => import("@/pages/settings/shipping/page"));
const TaxSettings = lazy(() => import("@/pages/settings/tax/page"));

// Users & Roles
const Users = lazy(() => import("@/pages/users/page"));
const Roles = lazy(() => import("@/pages/roles/page"));
const RoleCreate = lazy(() => import("@/pages/roles/create/page"));
const RoleEdit = lazy(() => import("@/pages/roles/[id]/page"));

// Website
const Website = lazy(() => import("@/pages/website/page"));
const MediaManagement = lazy(() => import("@/pages/website/media/page"));
const Navigation = lazy(() => import("@/pages/website/navigation/page"));
const Collections = lazy(() => import("@/pages/website/collections/page"));

// Profile & Communications
const Profile = lazy(() => import("@/pages/profile/page"));
const Communications = lazy(() => import("@/pages/communications/page"));

const OrderViewRedirect = () => {
  const { orderId } = useParams();
  return <Navigate to={`/orders/${orderId}/view`} replace />;
};

const withPublicPage = (element: ReactNode) => (
  <Suspense fallback={<PageLoader fullScreen />}>{element}</Suspense>
);

const withPermission = (permission: string, element: ReactNode) => (
  <ProtectedRoute permission={permission}>
    <Suspense fallback={<PageLoader tip="Loading page..." />}>{element}</Suspense>
  </ProtectedRoute>
);

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public Auth Routes */}
        <Route path="/login" element={withPublicPage(<LoginPage />)} />
        <Route path="/reset-password" element={withPublicPage(<ResetPassword />)} />
        <Route path="/unauthorized" element={withPublicPage(<Unauthorized />)} />

        {/* Protected ERP Workspace */}
        <Route
          path="/"
          element={
            <ProtectedRoute fullScreen>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={withPermission("view_dashboard", <Dashboard />)} />

          {/* Orders */}
          <Route path="orders" element={<Navigate to="/orders/order-list" replace />} />
          <Route path="orders/all" element={<Navigate to="/orders/order-list" replace />} />
          <Route path="orders/order-list" element={withPermission("view_orders", <Orders />)} />
          <Route path="orders/processing" element={<Navigate to="/orders/order-list" replace />} />
          <Route path="orders/payment-pending" element={<Navigate to="/orders/order-list" replace />} />
          <Route path="orders/:orderId" element={withPermission("view_orders", <OrderViewRedirect />)} />
          <Route path="orders/:orderId/view" element={withPermission("view_orders", <OrderView />)} />
          <Route path="orders/:orderId/customer" element={withPermission("view_orders", <OrderViewRedirect />)} />
          <Route path="orders/:orderId/items" element={withPermission("view_orders", <OrderViewRedirect />)} />
          <Route path="orders/:orderId/tracking" element={withPermission("view_orders", <OrderViewRedirect />)} />
          <Route path="orders/:orderId/invoice" element={withPermission("view_orders", <OrderInvoice />)} />

          {/* Master Data */}
          <Route path="master/products" element={withPermission("view_master_data", <Products />)} />
          <Route path="master/products/:productId/view" element={withPermission("view_master_data", <ProductView />)} />
          <Route path="master/categories" element={withPermission("view_master_data", <Categories />)} />
          <Route path="master/brands" element={withPermission("view_master_data", <Brands />)} />
          <Route path="master/sizes" element={withPermission("view_master_data", <Sizes />)} />
          <Route path="master/stocks" element={withPermission("view_master_data", <Stocks />)} />
          <Route path="master/spammers" element={withPermission("manage_spammers", <Spammers />)} />

          {/* Inventory */}
          <Route path="inventory" element={withPermission("view_inventory", <Inventory />)} />
          <Route path="inventory/suppliers" element={withPermission("view_suppliers", <Suppliers />)} />
          <Route path="inventory/purchase-orders" element={withPermission("view_purchase_orders", <PurchaseOrders />)} />
          <Route path="inventory/purchase-orders/create" element={withPermission("create_purchase_orders", <POCreate />)} />
          <Route path="inventory/purchase-orders/:id" element={withPermission("view_purchase_orders", <PurchaseOrderDetail />)} />
          <Route path="inventory/purchase-orders/approvals" element={withPermission("approve_po", <POApprovals />)} />
          <Route path="inventory/grn" element={withPermission("view_grn", <GRNList />)} />
          <Route path="inventory/grn/create" element={withPermission("create_grn", <GRNCreate />)} />
          <Route path="inventory/grn/:id" element={withPermission("view_grn", <GRNDetail />)} />
          <Route path="inventory/grn/approvals" element={withPermission("approve_grn", <GRNApprovals />)} />
          <Route path="inventory/adjustments" element={withPermission("view_adjustments", <Adjustments />)} />
          <Route path="inventory/adjustments/:id" element={withPermission("view_adjustments", <AdjustmentDetail />)} />

          {/* Finance */}
          <Route path="finance" element={withPermission("view_finance", <Finance />)} />
          <Route path="finance/bank-accounts" element={withPermission("view_bank_accounts", <BankAccounts />)} />
          <Route path="finance/expense-categories" element={withPermission("view_expense_categories", <ExpenseCategories />)} />
          <Route path="finance/petty-cash" element={withPermission("view_petty_cash", <PettyCash />)} />
          <Route path="finance/supplier-invoices" element={withPermission("view_supplier_invoices", <SupplierInvoices />)} />

          {/* Campaign */}
          <Route path="campaign/combos" element={withPermission("view_combos", <Combos />)} />
          <Route path="campaign/coupons" element={withPermission("view_coupons", <Coupons />)} />
          <Route path="campaign/promotions" element={withPermission("view_promotions", <Promotions />)} />
          <Route path="campaign/promotions/create" element={withPermission("view_promotions", <PromotionCreate />)} />
          <Route path="campaign/promotions/:id" element={withPermission("view_promotions", <PromotionEdit />)} />

          {/* Reports */}
          <Route path="reports" element={withPermission("view_reports", <Reports />)} />
          <Route path="reports/sales/daily-summary" element={withPermission("view_reports", <DailySummary />)} />
          <Route path="reports/pnl" element={withPermission("view_reports", <PnL />)} />
          <Route path="reports/cashflow" element={withPermission("view_reports", <CashFlowReport />)} />
          <Route path="reports/item-movement" element={withPermission("view_reports", <ItemMovementReport />)} />
          <Route path="reports/expenses" element={withPermission("view_reports", <ExpenseReport />)} />
          <Route path="reports/inventory-valuation" element={withPermission("view_reports", <InventoryValuationReport />)} />

          {/* Settings */}
          <Route path="settings" element={withPermission("view_settings", <Settings />)} />
          <Route path="settings/payment-methods" element={withPermission("view_payment_methods", <PaymentMethods />)} />
          <Route path="settings/shipping" element={<Navigate to="/website/shipping" replace />} />
          <Route path="settings/tax" element={withPermission("view_tax_settings", <TaxSettings />)} />

          {/* Users & Roles */}
          <Route path="users" element={withPermission("view_users", <Users />)} />
          <Route path="roles" element={withPermission("manage_roles", <Roles />)} />
          <Route path="roles/create" element={withPermission("manage_roles", <RoleCreate />)} />
          <Route path="roles/:id" element={withPermission("manage_roles", <RoleEdit />)} />

          {/* Website */}
          <Route path="website" element={withPermission("view_website", <Website />)} />
          <Route path="website/media" element={withPermission("view_website", <div className="p-4 sm:p-6 max-w-[1440px] mx-auto"><MediaManagement /></div>)} />
          <Route path="website/banner" element={<Navigate to="/website/media" replace />} />
          <Route path="website/navigation" element={withPermission("view_website", <Navigation />)} />
          <Route path="website/collections" element={withPermission("view_website", <Collections />)} />
          <Route path="website/shipping" element={withPermission("view_shipping", <Shipping />)} />

          {/* Profile & Communications */}
          <Route path="profile" element={<Profile />} />
          <Route path="communications" element={withPermission("view_communications", <Communications />)} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}
