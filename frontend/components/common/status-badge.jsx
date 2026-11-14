import { Badge } from "@/components/ui/badge";

const statusConfig = {
  RESERVED: { label: "Reserved", variant: "default", className: "bg-blue-500 hover:bg-blue-600 text-white" },
  CHECKED_IN: { label: "Checked In", variant: "default", className: "bg-emerald-600 hover:bg-emerald-700 text-white" },
  CHECKED_OUT: { label: "Checked Out", variant: "secondary", className: "bg-slate-500 hover:bg-slate-600 text-white" },
  CANCELLED: { label: "Cancelled", variant: "destructive", className: "bg-rose-500 hover:bg-rose-600 text-white" },
  HOUSE_USE: { label: "House Use", variant: "outline", className: "border-purple-500 text-purple-700 bg-purple-50" },
  
  // Payment status
  UNPAID: { label: "Belum Bayar", className: "bg-amber-100 text-amber-800 border-amber-300" },
  PARTIAL_DP: { label: "DP Sebagian", className: "bg-blue-100 text-blue-800 border-blue-300" },
  PAID: { label: "Lunas", className: "bg-green-100 text-green-800 border-green-300" },
  REFUNDED: { label: "Refund", className: "bg-purple-100 text-purple-800 border-purple-300" },
};

export default function StatusBadge({ status, type = "reservation" }) {
  const config = statusConfig[status] || { label: status, className: "bg-gray-100 text-gray-700" };
  
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}
