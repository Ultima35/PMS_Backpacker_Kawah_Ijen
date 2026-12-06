"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck2,
  Users,
  Receipt,
  BarChart3,
  UserCog,
  SlidersHorizontal,
  X,
  Hotel
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Tape Chart", href: "/tape-chart", icon: CalendarDays },
  { name: "Reservasi", href: "/reservasi", icon: CalendarCheck2 },
  { name: "Tamu", href: "/tamu", icon: Users },
  { name: "Kasir & Transaksi", href: "/transaksi", icon: Receipt },
  { name: "Laporan Keuangan", href: "/laporan", icon: BarChart3 },
];

const adminNavigation = [
  { name: "Pengaturan Sistem", href: "/settings", icon: SlidersHorizontal, adminOnly: true },
  { name: "Manajemen User", href: "/users", icon: UserCog, adminOnly: true },
];

export default function Sidebar({ open, setOpen }) {
  const pathname = usePathname();
  const { user, isAdmin } = useAuth();

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between h-16 px-6 bg-slate-950 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <Hotel className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm tracking-wide text-white leading-tight">
                BKIHD PMS
              </p>
              <p className="text-[11px] text-slate-400">Backpacker Kawah Ijen</p>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={() => setOpen(false)}
            className="p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav aria-label="Menu utama" className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Operasional
          </div>
          {navigation.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          {isAdmin && (
            <>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-3 mt-6 mb-2">
                Administrator
              </div>
              {adminNavigation.map((item) => {
                const isActive = pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* User Card at bottom */}
        <div className="p-4 bg-slate-950 border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user?.name || "Staff"}
              </p>
              <span className="inline-block text-[10px] font-medium bg-indigo-900/60 text-indigo-300 px-2 py-0.5 rounded">
                {user?.role || "STAFF"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
