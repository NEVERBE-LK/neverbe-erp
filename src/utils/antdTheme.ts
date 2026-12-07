import type { ThemeConfig } from "antd";

/**
 * Ant Design Theme Configuration for neverbe. ERP
 * Tactile Urban Studio ledger palette (Warm Stone + Obsidian Ink + Botanical Pine)
 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: "#183d2b",
    colorPrimaryHover: "#112c1f",
    colorPrimaryActive: "#0d2217",
    colorSuccess: "#16a34a",
    colorWarning: "#d97706",
    colorError: "#dc2626",
    colorInfo: "#183d2b",

    colorTextBase: "#111210",
    colorBgLayout: "#f4f3ef",
    colorBgContainer: "#ffffff",
    colorBorder: "#e3dfd5",
    colorBorderSecondary: "#eae7df",
    controlOutline: "rgba(24, 61, 43, 0.12)",

    fontFamily:
      '"Instrument Sans", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: 14,

    borderRadius: 10,
    wireframe: false,
  },
  components: {
    Button: {
      controlHeight: 40,
      fontWeight: 600,
      primaryShadow: "0 1px 2px rgba(17, 18, 16, 0.08)",
      borderRadius: 10,
    },
    Input: {
      controlHeight: 40,
      activeBorderColor: "#183d2b",
      hoverBorderColor: "#757268",
      activeShadow: "0 0 0 2px rgba(24, 61, 43, 0.12)",
      borderRadius: 10,
    },
    InputNumber: {
      controlHeight: 40,
      activeBorderColor: "#183d2b",
      hoverBorderColor: "#757268",
      borderRadius: 10,
    },
    Select: {
      controlHeight: 40,
      activeBorderColor: "#183d2b",
      hoverBorderColor: "#757268",
      optionSelectedBg: "#efece4",
      optionSelectedColor: "#183d2b",
      borderRadius: 10,
    },
    DatePicker: {
      controlHeight: 40,
      activeBorderColor: "#183d2b",
      hoverBorderColor: "#757268",
      borderRadius: 10,
    },
    Table: {
      headerBg: "#f7f6f2",
      headerColor: "#525049",
      rowHoverBg: "#eae7df",
      borderColor: "#e3dfd5",
      borderRadius: 10,
    },
    Menu: {
      itemSelectedBg: "#eae7df",
      itemSelectedColor: "#183d2b",
      activeBarBorderWidth: 2,
    },
    Tabs: {
      inkBarColor: "#183d2b",
      itemSelectedColor: "#183d2b",
      itemHoverColor: "#111210",
    },
    Pagination: {
      itemActiveBg: "#183d2b",
      colorPrimary: "#ffffff",
    },
    Segmented: {
      itemSelectedBg: "#183d2b",
      itemSelectedColor: "#ffffff",
      trackBg: "#eae7df",
    },
  },
};

export default antdTheme;
