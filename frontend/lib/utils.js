import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount) {
  if (amount == null) return "Rp 0";
  return `Rp ${Number(amount).toLocaleString("id-ID")}`;
}

export function formatDate(date) {
  if (!date) return "-";
  const d = new Date(date);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agt", "Sep", "Okt", "Nov", "Des",
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateInput(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().split("T")[0];
}

export const STATUS_COLORS = {
  RESERVED: "bg-blue-100 text-blue-800 border-blue-200",
  CHECKED_IN: "bg-orange-100 text-orange-800 border-orange-200",
  CHECKED_OUT: "bg-green-100 text-green-800 border-green-200",
  CANCELLED: "bg-red-100 text-red-800 border-red-200",
  HOUSE_USE: "bg-purple-100 text-purple-800 border-purple-200",
};

export const PAYMENT_STATUS_COLORS = {
  UNPAID: "bg-red-100 text-red-800",
  PARTIAL_DP: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-800",
  REFUNDED: "bg-gray-100 text-gray-800",
};

export const TAPE_CHART_COLORS = {
  AVAILABLE: "bg-green-200 hover:bg-green-300 cursor-pointer",
  RESERVED: "bg-blue-400 hover:bg-blue-500 cursor-pointer text-white",
  CHECKED_IN: "bg-orange-400 hover:bg-orange-500 cursor-pointer text-white",
  CANCELLED: "bg-red-300",
  MAINTENANCE: "bg-gray-400 text-white",
  CLOSED: "bg-gray-500 text-white",
  HOUSE_USE: "bg-purple-400 hover:bg-purple-500 cursor-pointer text-white",
};
