// ─── Shop Details ───────────────────────────────────────────

export const SHOP_DETAILS = {
  name: "New Rai Footwear (Sagar M.P)",
  mobile: "8770073186",
  footer: "Thank you for your business!",
} as const;

// ─── Navigation Items ───────────────────────────────────────

export const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
  { label: "New Sale", href: "/sales/new", icon: "Receipt" },
  { label: "Sales", href: "/sales", icon: "ShoppingCart" },
  { label: "Purchases", href: "/purchases", icon: "Package" },
  { label: "Products", href: "/products", icon: "Box" },
  { label: "Inventory", href: "/inventory", icon: "Warehouse" },
  { label: "Customers", href: "/customers", icon: "Users" },
  { label: "Suppliers", href: "/suppliers", icon: "Truck" },
  { label: "Payments", href: "/payments", icon: "IndianRupee" },
  { label: "Reports", href: "/reports", icon: "BarChart3" },
  { label: "Settings", href: "/settings", icon: "Settings" },
] as const;

// ─── Payment Methods ────────────────────────────────────────

export const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CARD", label: "Card" },
  { value: "CREDIT", label: "Credit / Udhari" },
] as const;

// ─── Gender Options ─────────────────────────────────────────

export const GENDER_OPTIONS = [
  { value: "Men", label: "Men / Gents" },
  { value: "Women", label: "Women / Ladies" },
  { value: "Kids", label: "Kids" },
  { value: "Unisex", label: "Unisex" },
] as const;

// ─── GST Rates ──────────────────────────────────────────────

export const GST_RATES = [
  { value: "0", label: "0%" },
  { value: "5", label: "5%" },
  { value: "12", label: "12%" },
  { value: "18", label: "18%" },
  { value: "28", label: "28%" },
] as const;

// ─── Indian States ──────────────────────────────────────────

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry",
  "Chandigarh", "Dadra and Nagar Haveli", "Daman and Diu",
  "Andaman and Nicobar Islands", "Lakshadweep",
] as const;

// ─── Default Size Templates ─────────────────────────────────

export const DEFAULT_SIZE_TEMPLATES = [
  { name: "Men (UK)", sizes: ["6", "7", "8", "9", "10", "11"] },
  { name: "Women (UK)", sizes: ["4", "5", "6", "7", "8"] },
  { name: "Kids", sizes: ["1", "2", "3", "4", "5"] },
  { name: "School (UK)", sizes: ["5", "6", "7", "8", "9", "10"] },
  { name: "EU Men", sizes: ["39", "40", "41", "42", "43", "44", "45"] },
  { name: "EU Women", sizes: ["35", "36", "37", "38", "39", "40"] },
] as const;

// ─── Inventory Statuses ─────────────────────────────────────

export const STOCK_STATUS = {
  IN_STOCK: { label: "In Stock", color: "bg-green-100 text-green-800" },
  LOW_STOCK: { label: "Low Stock", color: "bg-yellow-100 text-yellow-800" },
  OUT_OF_STOCK: { label: "Out of Stock", color: "bg-red-100 text-red-800" },
} as const;
