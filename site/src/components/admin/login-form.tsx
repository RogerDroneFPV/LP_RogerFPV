"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole } from "lucide-react";
import { login, type LoginState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <main className="flex min-h-svh items-center justify-center bg-canvas px-4">
      <form action={action} className="relative w-full max-w-sm rounded-xl border border-line-strong bg-surface p-8">
        <div className="hud-corners pointer-events-none absolute -inset-px rounded-xl opacity-60 [--s:16px]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-white.png" alt="Roger FPV" className="mx-auto mb-8 h-10 w-auto" />
        <p className="hud mb-6 flex items-center justify-center gap-2 text-ink-muted">
          <LockKeyhole className="size-3.5" /> Painel administrador
        </p>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="user">Usuário</Label>
            <Input id="user" name="user" autoComplete="username" required defaultValue={state.user} key={state.user} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required autoFocus={!!state.user} className="h-11" />
          </div>
        </div>
        {state.error && <p className="mt-4 text-sm text-rec">{state.error}</p>}
        <Button type="submit" disabled={pending} className="mt-6 h-11 w-full text-base font-semibold">
          {pending && <Loader2 className="animate-spin" />}
          Entrar
        </Button>
      </form>
    </main>
  );
}
