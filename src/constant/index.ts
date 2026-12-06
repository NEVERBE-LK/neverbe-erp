export const shoeSizesList = [
  // Toddler Sizes (Approx. Age 1-4)
  "16",
  "17",
  "18",
  "19",
  "20",
  "21",
  "22",
  "23",
  "24",
  "25",
  "26",

  // Kids Sizes (Approx. Age 4-12)
  "27",
  "28",
  "29",
  "30",
  "31",
  "32",
  "33",
  "34",
  "35",
  "36",

  // Adult Sizes
  "37",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
  "46",
  "47",
  "48",
  "49",
  "50",
];

export const types = [
  {
    id: 1,
    name: "Shoes",
    value: "shoes",
  },
  {
    id: 3,
    name: "Sandals",
    value: "sandals",
  },
  {
    id: 2,
    name: "Accessories",
    value: "accessories",
  },
];
export const accessoriesSizesList = [
  {
    id: 1,
    name: "200ml",
    value: "200ml",
  },
  {
    id: 5,
    name: "S",
    value: "s",
  },
  {
    id: 6,
    name: "M",
    value: "m",
  },
  {
    id: 7,
    name: "X",
    value: "x",
  },
  {
    id: 8,
    name: "XL",
    value: "xl",
  },
  {
    id: 9,
    name: "Free Size",
    value: "free size",
  },
];

export enum orderStatus {
  PENDING = "Pending",
  PROCESSING = "Processing",
  SHIPPED = "Shipped",
  DELIVERED = "Delivered",
  COMPLETED = "Completed",
  CANCELLED = "Cancelled",
  RETURNED = "Returned",
  REFUSED_RTO = "Refused (RTO)",
}

export const orderStatusList = [
  { id: 1, name: "Pending", value: orderStatus.PENDING },
  { id: 2, name: "Processing", value: orderStatus.PROCESSING },
  { id: 3, name: "Shipped", value: orderStatus.SHIPPED },
  { id: 4, name: "Delivered", value: orderStatus.DELIVERED },
  { id: 5, name: "Completed", value: orderStatus.COMPLETED },
  { id: 6, name: "Cancelled", value: orderStatus.CANCELLED },
  { id: 7, name: "Returned", value: orderStatus.RETURNED },
  { id: 8, name: "Refused (RTO)", value: orderStatus.REFUSED_RTO },
];

export enum paymentStatus {
  PENDING = "Pending",
  PARTIALLY_PAID = "Partially Paid",
  PAID = "Paid",
  PARTIALLY_REFUNDED = "Partially Refunded",
  REFUNDED = "Refunded",
  FAILED = "Failed",
  VOIDED = "Voided",
  CANCELLED = "Cancelled",
}

export enum paymentMethods {
  PAYHERE = "PAYHERE",
  COD = "COD",
}

export const paymentStatusList = [
  { id: 1, name: "Paid", value: paymentStatus.PAID },
  { id: 2, name: "Pending", value: paymentStatus.PENDING },
  { id: 3, name: "Partially Paid", value: paymentStatus.PARTIALLY_PAID },
  { id: 4, name: "Partially Refunded", value: paymentStatus.PARTIALLY_REFUNDED },
  { id: 5, name: "Refunded", value: paymentStatus.REFUNDED },
  { id: 6, name: "Failed", value: paymentStatus.FAILED },
  { id: 7, name: "Voided", value: paymentStatus.VOIDED },
  { id: 8, name: "Cancelled", value: paymentStatus.CANCELLED },
];

export const COURIER_OPTIONS = [
  { value: "Domex", label: "Domex Courier" },
  { value: "Pronto", label: "Pronto Lanka" },
  { value: "Prompt Express", label: "Prompt Express" },
  { value: "Certis", label: "Certis Lanka" },
  { value: "Koombiyo", label: "Koombiyo" },
  { value: "Grasshoppers", label: "Grasshoppers" },
  { value: "Fulfill", label: "Fulfill.lk" },
  { value: "Self Delivery", label: "Self Hand Delivery" },
  { value: "Other", label: "Other Courier Service" },
];

export const REFUND_METHOD_OPTIONS = [
  { value: "CASH", label: "Cash Refund" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CARD_IPG", label: "Card / IPG Reversal" },
  { value: "STORE_CREDIT", label: "Store Credit" },
];
export const genders = [
  {
    id: 1,
    name: "Men",
    value: "men",
  },
  {
    id: 2,
    name: "Women",
    value: "women",
  },
  {
    id: 3,
    name: "Kids",
    value: "kids",
  },
];
export const sortInventoryOptions = [
  {
    id: 1,
    name: "A-Z",
    value: "ab",
  },
  {
    id: 2,
    name: "Z-A",
    value: "za",
  },
  {
    id: 3,
    name: "Price: Low-High",
    value: "lh",
  },
  {
    id: 4,
    name: "Price: High-Low",
    value: "hl",
  },
  {
    id: 5,
    name: "None",
    value: "none",
  },
];
