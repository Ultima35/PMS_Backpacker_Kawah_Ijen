"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import MainLayout from "@/components/layout/main-layout";

function AuthGuard({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div
        className="flex h-screen bg-slate-50 overflow-hidden"
        role="status"
        aria-busy="true"
        aria-label="Memuat ruang kerja PMS"
      >
        <aside className="hidden lg:flex w-64 bg-slate-900 flex-col border-r border-slate-800">
          <div className="h-16 px-6 bg-slate-950 border-b border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-600/80" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-20 rounded bg-slate-700" />
              <div className="h-2.5 w-28 rounded bg-slate-800" />
            </div>
          </div>
          <div className="flex-1 p-4 space-y-2">
            <div className="h-3 w-20 rounded bg-slate-800 mb-3" />
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-9 rounded-lg bg-slate-800/70" />
            ))}
          </div>
        </aside>

        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <header className="h-16 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between">
            <div className="h-4 w-48 rounded bg-slate-200" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-28 rounded-full bg-slate-100 border border-slate-200" />
              <div className="h-8 w-20 rounded-md bg-slate-100 border border-slate-200" />
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="space-y-2">
                  <div className="h-7 w-56 rounded bg-slate-200" />
                  <div className="h-4 w-80 max-w-full rounded bg-slate-200/80" />
                </div>
                <div className="flex gap-2">
                  <div className="h-9 w-24 rounded-md bg-slate-200" />
                  <div className="h-9 w-28 rounded-md bg-slate-200" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((card) => (
                  <div
                    key={card}
                    className="h-36 rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
                  >
                    <div className="h-3.5 w-28 rounded bg-slate-200" />
                    <div className="h-7 w-32 rounded bg-slate-200" />
                    <div className="h-3 w-24 rounded bg-slate-100" />
                  </div>
                ))}
              </div>

              <div className="h-72 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <div className="h-4 w-48 rounded bg-slate-200" />
                <div className="h-52 rounded-xl bg-slate-100" />
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <MainLayout>{children}</MainLayout>;
}

export default function DashboardLayout({ children }) {
  return (
    <AuthProvider>
      <AuthGuard>{children}</AuthGuard>
    </AuthProvider>
  );
}
