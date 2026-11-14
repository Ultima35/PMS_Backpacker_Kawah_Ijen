export function formatRupiah(amount) {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export default function CurrencyFormat({ amount, className = "" }) {
  return <span className={className}>{formatRupiah(amount)}</span>;
}
