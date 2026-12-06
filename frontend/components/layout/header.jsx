"use client";

import { useAuth } from "@/lib/auth-context";
import { Menu, LogOut, User, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Header({ setSidebarOpen }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-white border-b border-slate-200 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Buka menu navigasi"
          onClick={() => setSidebarOpen(true)}
          className="p-2 -ml-2 text-slate-600 rounded-md hover:bg-slate-100 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800 text-sm sm:text-base hidden sm:inline">
            Backpacker Kawah Ijen Homestay & Dormitory
          </span>
          <span className="font-semibold text-slate-800 text-sm sm:hidden">
            BKIHD PMS
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-medium text-slate-700">
            {user?.name || "Staff"}
          </span>
          <span className="text-[10px] font-semibold bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded">
            {user?.role || "STAFF"}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={logout}
          aria-label="Keluar"
          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Keluar</span>
        </Button>
      </div>
    </header>
  );
}
