import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { isAuthenticated } from "@/lib/auth";
import { getContent } from "@/lib/storage";
import { Dashboard } from "@/components/admin/dashboard";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Painel | Roger.FPV",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh items-center justify-center bg-canvas">
          <Loader2 className="size-6 animate-spin text-acid" />
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  if (!(await isAuthenticated())) return <LoginForm />;
  const content = await getContent();
  return <Dashboard initial={content} />;
}
