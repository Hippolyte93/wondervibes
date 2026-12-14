import type { Metadata } from "next";
import { Suspense } from "react";
import "./admin.css";

// Pages privées, toujours rendues à la demande (session admin et données en direct).
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin WonderVibes" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="wv-admin min-h-screen bg-[#f6f3ea] pb-20">
      <Suspense fallback={<p className="mx-auto max-w-6xl px-5 py-16 text-ink/60">Chargement…</p>}>{children}</Suspense>
    </div>
  );
}
